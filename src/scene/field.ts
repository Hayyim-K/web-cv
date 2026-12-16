/**
 * Where the figures stand, and how they leave.
 *
 * Projects are split into "reels" (pages). Scrolling from one reel to the next makes every
 * figure of the current reel leave by its own path — sinking, flying off, folding, shrinking —
 * while the figures of the next reel arrive by other paths. Paths are chosen by a hash of the
 * figure and the reel boundary, so they look random but reverse exactly when you scroll back.
 */
import { projects, type Project } from '../data/projects'
import { projectMatches } from '../data/tags'

export interface Slot {
  x: number
  y: number
  z: number
  scale: number
  hang: boolean
}

export interface Layout {
  front: Slot[]
  back: Slot[]
  fov: number
}

export function layoutFor(aspect: number): Layout {
  if (aspect >= 1.3)
    return {
      fov: 50,
      front: [
        { x: -4.3, y: 0, z: -7.4, scale: 1.12, hang: false },
        { x: -2.15, y: 0, z: -5.6, scale: 1, hang: false },
        { x: 0, y: 0, z: -6.9, scale: 1.08, hang: false },
        { x: 2.15, y: 0, z: -5.5, scale: 1, hang: false },
        { x: 4.3, y: 0, z: -7.2, scale: 1.12, hang: false },
      ],
      back: [
        { x: -2.9, y: 1.75, z: -11, scale: 1, hang: true },
        { x: 3.1, y: 2.05, z: -11.6, scale: 1, hang: true },
      ],
    }
  if (aspect >= 0.85)
    return {
      fov: 54,
      front: [
        { x: -2.55, y: 0, z: -6.6, scale: 1.05, hang: false },
        { x: -0.85, y: 0, z: -5.3, scale: 0.95, hang: false },
        { x: 0.9, y: 0, z: -6.7, scale: 1.05, hang: false },
        { x: 2.6, y: 0, z: -5.4, scale: 0.95, hang: false },
      ],
      back: [
        { x: -1.7, y: 1.8, z: -10.5, scale: 0.95, hang: true },
        { x: 1.9, y: 2.1, z: -11, scale: 0.95, hang: true },
      ],
    }
  return {
    fov: 68,
    front: [
      { x: -1.05, y: 0, z: -5.6, scale: 0.85, hang: false },
      { x: 0.05, y: 0, z: -4.3, scale: 0.75, hang: false },
      { x: 1.1, y: 0, z: -5.9, scale: 0.85, hang: false },
    ],
    back: [{ x: 0.2, y: 1.95, z: -9.2, scale: 0.85, hang: true }],
  }
}

export interface Placement {
  id: string
  slot: Slot
}
export type Reel = Placement[]

/** Pick k of n slot indices, spread out and centred. */
function spread(k: number, n: number): number[] {
  if (k <= 0) return []
  if (k === 1) return [Math.floor((n - 1) / 2)]
  const step = Math.min((n - 1) / (k - 1), 2)
  const start = (n - 1) / 2 - (step * (k - 1)) / 2
  return Array.from({ length: k }, (_, i) => Math.round(start + i * step))
}

function chunkEven<T>(items: T[], pages: number): T[][] {
  const out: T[][] = Array.from({ length: pages }, () => [])
  items.forEach((it, i) => out[Math.floor((i * pages) / items.length)].push(it))
  return out
}

function reelsFor(list: Project[], layout: Layout): Reel[] {
  const t1 = list.filter((p) => p.tier === 1)
  const t2 = list.filter((p) => p.tier === 2)
  const F = layout.front.length
  const B = layout.back.length
  // Background figures may also stand in the front row when a reel has room for them.
  const pages = Math.max(1, Math.ceil(t1.length / F), Math.ceil(t2.length / B), Math.ceil(list.length / (F + B)))
  const front = chunkEven(t1, pages)
  const back = chunkEven(t2, pages)
  return front.map((f, i) => {
    const b = [...back[i]]
    if (f.length === 0) while (b.length && f.length < F) f.push(b.shift()!)
    while (b.length > B && f.length < F) f.push(b.pop()!)
    const reel: Reel = []
    spread(f.length, F).forEach((s, j) => reel.push({ id: f[j].id, slot: layout.front[s] }))
    spread(b.length, B).forEach((s, j) => reel.push({ id: b[j].id, slot: layout.back[s] }))
    return reel
  })
}

/** With a filter on, the matching projects get their own reels first; the rest follow, dimmed. */
export function buildReels(layout: Layout, selected: string[]): Reel[] {
  if (!selected.length) return reelsFor(projects, layout)
  const hit = projects.filter((p) => projectMatches(p.tech, selected))
  const miss = projects.filter((p) => !projectMatches(p.tech, selected))
  return [...(hit.length ? reelsFor(hit, layout) : []), ...reelsFor(miss, layout)]
}

// ───────────────────────────── motion ─────────────────────────────

export interface Pose {
  x: number
  y: number
  z: number
  rx: number
  ry: number
  rz: number
  sx: number
  sy: number
  a: number
}

const easeIn = (t: number) => t * t
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/** Each motion maps progress t (0 = standing in its slot, 1 = gone) to an offset pose. */
export const MOTIONS: { name: string; sound: 'whoosh' | 'creak' | 'flap'; f: (t: number, s: number) => Partial<Pose> }[] = [
  { name: 'sink', sound: 'creak', f: (t, s) => ({ y: -2.2 * easeIn(t), rz: 0.2 * s * t }) },
  { name: 'fly-up', sound: 'whoosh', f: (t, s) => ({ y: 10 * easeIn(t), x: s * 1.6 * t, rz: s * 1.3 * easeIn(t), sx: 1 - 0.3 * t }) },
  { name: 'slide', sound: 'whoosh', f: (t, s) => ({ x: s * 13 * easeIn(t), rz: -s * 0.35 * t, ry: s * 0.7 * t }) },
  { name: 'fold', sound: 'flap', f: (t, s) => ({ ry: (s * Math.PI) / 2 * easeInOut(t), sx: 1 - 0.2 * t }) },
  { name: 'shrink', sound: 'whoosh', f: (t, s) => ({ sx: 1 - t, sy: 1 - t, rz: s * 5 * t }) },
  { name: 'recede', sound: 'creak', f: (t, s) => ({ z: -30 * easeIn(t), x: s * 2.5 * t }) },
  { name: 'topple', sound: 'flap', f: (t) => ({ rx: (-Math.PI / 2) * Math.min(1, easeIn(t * 1.35)), y: -1.4 * Math.max(0, t - 0.75) * 4 }) },
  { name: 'stretch', sound: 'whoosh', f: (t) => ({ sy: 1 + 5 * easeIn(t), sx: 1 - 0.92 * t, y: 3 * easeIn(t) }) },
  {
    name: 'yank',
    sound: 'creak',
    f: (t, s) => {
      const q = Math.floor(t * 5) / 5
      return { x: s * 11 * q * q, y: 0.5 * Math.sin(q * 9), rz: s * 0.6 * q }
    },
  },
  { name: 'weathervane', sound: 'whoosh', f: (t, s) => ({ ry: s * Math.PI * 4 * easeIn(t), sx: 1 - easeIn(t), sy: 1 - easeIn(t) }) },
  { name: 'drop', sound: 'creak', f: (t, s) => ({ rz: s * (Math.PI / 2) * easeIn(Math.min(1, t * 1.5)), x: s * 0.6 * t, y: -2 * Math.max(0, t - 0.66) * 3 }) },
]

const SEED = Math.floor(Math.random() * 1e9)

/** Deterministic hash in [0, 1). */
export function hash(...parts: (string | number)[]): number {
  let h = 2166136261 ^ SEED
  const str = parts.join('|')
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  h ^= h >>> 15
  return (h >>> 0) / 4294967296
}

/** Progress of one figure inside a reel change: each starts at its own moment. */
export function localProgress(t: number, offset: number) {
  const start = offset * 0.42
  return Math.max(0, Math.min(1, (t - start) / 0.58))
}

export const mod = (n: number, m: number) => ((n % m) + m) % m
