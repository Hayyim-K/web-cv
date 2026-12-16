import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { projects, type Project } from '../data/projects'
import { projectMatches } from '../data/tags'
import { scroll, useStore } from '../state/store'
import { intro } from '../state/intro'
import { audio } from '../audio/engine'
import { buildReels, hash, layoutFor, localProgress, mod, MOTIONS, type Layout, type Pose, type Reel, type Slot } from './field'
import { beamTexture, FIG_H, FIG_W, figureTexture, matcapTexture, radialTexture } from './textures'

const W = 1.25
const H = (W * FIG_H) / FIG_W
const STAND = 0.09
const SWITCH_MS = 1500

type Mat = THREE.MeshBasicMaterial | THREE.MeshMatcapMaterial | THREE.LineBasicMaterial

interface Handle {
  p: Project
  root: THREE.Group
  pivot: THREE.Group
  fig: THREE.MeshBasicMaterial
  mats: Mat[]
  stand: THREE.Mesh
  strings: THREE.LineSegments
  shadow: THREE.Mesh
  beam: THREE.Mesh
  pool: THREE.Mesh
  wire: THREE.Group | null
  phase: number
  active: boolean
  hoverK: number
  dimK: number
  spotK: number
  prog: number
  popped: boolean
  slot: Slot | null
  /** The pointer is over this figure's hit area (even while it is moving and can't be hovered). */
  inside: boolean
}

const noRaycast = () => {}

// Shared geometry
const planeGeo = new THREE.PlaneGeometry(W, H).translate(0, H / 2, 0)
const unitPlane = new THREE.PlaneGeometry(1, 1)
const standGeo = new THREE.BoxGeometry(0.66, STAND, 0.28).translate(0, -STAND / 2, 0)
const beamGeo = new THREE.CylinderGeometry(0.28, 1.05, 8, 28, 1, true).translate(0, 4, 0)

function icosahedron(matcap: THREE.Texture, mats: Mat[]) {
  const g = new THREE.Group()
  const phi = (1 + Math.sqrt(5)) / 2
  const v: THREE.Vector3[] = []
  for (const a of [-1, 1]) for (const b of [-1, 1]) v.push(new THREE.Vector3(0, a, b * phi), new THREE.Vector3(a, b * phi, 0), new THREE.Vector3(b * phi, 0, a))
  const R = 0.4 / Math.hypot(1, phi)
  const ball = new THREE.SphereGeometry(0.06, 16, 12)
  const mat = new THREE.MeshMatcapMaterial({ matcap, transparent: true })
  const rodMat = new THREE.MeshMatcapMaterial({ matcap, transparent: true })
  rodMat.userData.base = 0.6
  mats.push(mat, rodMat)
  for (const p of v) {
    const m = new THREE.Mesh(ball, mat)
    m.position.copy(p).multiplyScalar(R)
    g.add(m)
  }
  for (let i = 0; i < v.length; i++)
    for (let j = i + 1; j < v.length; j++) {
      if (Math.abs(v[i].distanceTo(v[j]) - 2) > 0.01) continue
      const a = v[i].clone().multiplyScalar(R)
      const b = v[j].clone().multiplyScalar(R)
      const len = a.distanceTo(b)
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len, 6), rodMat)
      rod.position.copy(a).add(b).multiplyScalar(0.5)
      rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())
      g.add(rod)
    }
  g.position.y = H * 0.56
  g.traverse((o) => (o.raycast = noRaycast))
  return g
}

function makeHandle(p: Project, i: number, shared: { shadow: THREE.Texture; pool: THREE.Texture; beam: THREE.Texture; matcap: THREE.Texture }): Handle {
  const root = new THREE.Group()
  const pivot = new THREE.Group()
  root.add(pivot)
  const mats: Mat[] = []

  const fig = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.03, side: THREE.DoubleSide, visible: false })
  mats.push(fig)
  const figMesh = new THREE.Mesh(planeGeo, fig)
  figMesh.raycast = noRaycast
  pivot.add(figMesh)

  const standMat = new THREE.MeshBasicMaterial({ transparent: true })
  standMat.userData.base = 0.2
  mats.push(standMat)
  const stand = new THREE.Mesh(standGeo, standMat)
  stand.raycast = noRaycast
  pivot.add(stand)

  const stringMat = new THREE.LineBasicMaterial({ transparent: true })
  stringMat.userData.base = 0.45
  mats.push(stringMat)
  const sg = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.42, H * 0.92, 0), new THREE.Vector3(-0.3, H + 14, 0),
    new THREE.Vector3(0.42, H * 0.92, 0), new THREE.Vector3(0.3, H + 14, 0),
  ])
  const strings = new THREE.LineSegments(sg, stringMat)
  strings.raycast = noRaycast
  pivot.add(strings)

  const wire = p.icon === 'polyhedron' ? icosahedron(shared.matcap, mats) : null
  if (wire) pivot.add(wire)

  // Invisible hit area: the only thing that receives pointer events.
  const hit = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  hit.userData.hit = true
  pivot.add(hit)

  const shadow = new THREE.Mesh(unitPlane, new THREE.MeshBasicMaterial({ map: shared.shadow, transparent: true, depthWrite: false }))
  shadow.rotation.x = -Math.PI / 2
  shadow.raycast = noRaycast
  root.add(shadow)

  const pool = new THREE.Mesh(unitPlane, new THREE.MeshBasicMaterial({ map: shared.pool, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }))
  pool.rotation.x = -Math.PI / 2
  pool.raycast = noRaycast
  root.add(pool)

  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ map: shared.beam, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0, fog: false }))
  beam.raycast = noRaycast
  root.add(beam)

  root.visible = false
  return { p, root, pivot, fig, mats, stand, strings, shadow, beam, pool, wire, phase: i * 1.37, active: false, hoverK: 0, dimK: 1, spotK: 0, prog: 1, popped: false, slot: null, inside: false }
}

const easeOutBack = (t: number) => {
  const c1 = 1.9
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

let lastSound = 0
function motionSound(kind: 'whoosh' | 'creak' | 'flap', pan: number, up: boolean) {
  const now = performance.now()
  if (now - lastSound < 70) return
  lastSound = now
  if (kind === 'creak') audio.creak({ pan })
  else if (kind === 'flap') audio.paperFlap({ pan })
  else audio.whoosh({ pan, up })
}

interface Placement {
  reel: number
  slot: Slot
}

function index(reels: Reel[]) {
  const m = new Map<string, Placement>()
  reels.forEach((r, i) => r.forEach((pl) => m.set(pl.id, { reel: i, slot: pl.slot })))
  return m
}

export function Entities() {
  const size = useThree((s) => s.size)
  const camera = useThree((s) => s.camera)
  const events = useThree((s) => s.events)
  const aspect = size.width / Math.max(1, size.height)
  const layoutKey = aspect >= 1.3 ? 'wide' : aspect >= 0.85 ? 'mid' : 'narrow'
  const layout: Layout = useMemo(() => layoutFor(aspect), [layoutKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const shared = useMemo(
    () => ({
      shadow: radialTexture('rgba(0,0,0,0.9)', 'rgba(0,0,0,0)'),
      pool: radialTexture('rgba(255,255,255,0.85)', 'rgba(255,255,255,0)'),
      beam: beamTexture(),
      matcap: matcapTexture(),
    }),
    [],
  )
  const handles = useMemo(() => projects.map((p, i) => makeHandle(p, i, shared)), [shared])

  const reels = useRef<Reel[]>([])
  const placement = useRef(new Map<string, Placement>())
  const sw = useRef<{ start: number; from: Map<string, Placement>; fromReel: number; to: Reel[]; n: number } | null>(null)
  const arrangement = useRef(useStore.getState().arrangement)

  // Paint the paper figures once fonts are ready.
  useEffect(() => {
    let alive = true
    for (const h of handles) {
      void figureTexture(h.wire ? null : h.p.icon, h.p.title).then((tex) => {
        if (!alive) return
        h.fig.map = tex
        h.fig.visible = true
        h.fig.needsUpdate = true
      })
    }
    return () => {
      alive = false
    }
  }, [handles])

  // Rebuild reels when the screen shape changes.
  useEffect(() => {
    reels.current = buildReels(layout, useStore.getState().selected)
    placement.current = index(reels.current)
    scroll.reset(0)
  }, [layout])

  const anchor = (h: Handle) => {
    const v = new THREE.Vector3(0, H * (h.slot?.scale ?? 1), 0)
    h.root.localToWorld(v)
    v.project(camera)
    return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height }
  }

  const over = (h: Handle) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    h.inside = true
    if (!h.active) return
    const st = useStore.getState()
    if (st.open || st.phase !== 'landed') return
    st.setHover({ id: h.p.id, ...anchor(h) })
    audio.typeKey({ pan: (h.slot?.x ?? 0) / 5 })
    document.body.style.cursor = 'pointer'
  }
  const out = (h: Handle) => () => {
    h.inside = false
    const st = useStore.getState()
    if (st.hover?.id === h.p.id) {
      st.setHover(null)
      audio.tick({ pan: (h.slot?.x ?? 0) / 5 })
    }
    document.body.style.cursor = ''
  }
  const click = (h: Handle) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (!h.active) return
    const st = useStore.getState()
    if (st.phase !== 'landed') return
    const touch = (e.nativeEvent as PointerEvent).pointerType === 'touch'
    if (touch && st.hover?.id !== h.p.id) {
      st.setHover({ id: h.p.id, ...anchor(h) })
      audio.typeKey({ pan: (h.slot?.x ?? 0) / 5 })
      return
    }
    document.body.style.cursor = ''
    audio.slideOpen()
    st.setOpen(h.p.id)
  }

  const pose: Pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, a: 1 }
  const resetPose = () => Object.assign(pose, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, a: 1 })
  const applyMotion = (id: string, key: string, t: number, sign: number) => {
    const m = MOTIONS[Math.floor(hash(id, key, 'm') * MOTIONS.length)]
    Object.assign(pose, m.f(t, sign))
    pose.a = t < 0.82 ? 1 : Math.max(0, (1 - t) / 0.18)
    return m
  }

  useFrame((_, dt) => {
    const now = performance.now()
    const st = useStore.getState()
    const tq = Math.floor((now / 1000) * 12) / 12 // cut-out animation: 12 frames a second

    // A filter was applied: animate from the old arrangement to the new one.
    if (st.arrangement !== arrangement.current) {
      arrangement.current = st.arrangement
      const next = buildReels(layout, st.selected)
      sw.current = {
        start: now,
        from: placement.current,
        fromReel: mod(Math.round(scroll.current), Math.max(1, reels.current.length)),
        to: next,
        n: st.arrangement,
      }
      scroll.locked = true
    }
    let switching = sw.current
    if (switching && now - switching.start > SWITCH_MS) {
      reels.current = switching.to
      placement.current = index(reels.current)
      scroll.reset(0)
      scroll.locked = false
      sw.current = switching = null
    }

    const P = Math.max(1, reels.current.length)
    const s = scroll.current
    const base = Math.floor(s)
    const t = s - base
    const rA = mod(base, P)
    const rB = mod(base + 1, P)
    const landed = st.phase === 'landed'
    const sinceLand = now - intro.landedAt
    const toIndex = switching ? index(switching.to) : null

    for (const h of handles) {
      const id = h.p.id
      resetPose()
      let slot: Slot | null = null
      let prog = 1 // 0 = standing, 1 = gone
      let sound: { kind: 'whoosh' | 'creak' | 'flap'; up: boolean } | null = null

      if (switching) {
        const q = (now - switching.start) / SWITCH_MS
        const from = switching.from.get(id)
        const to = toIndex!.get(id)
        const exitP = from && from.reel === switching.fromReel ? localProgress(Math.min(1, q * 1.6), hash(id, 'so', switching.n)) : 1
        if (exitP < 1) {
          slot = from!.slot
          prog = exitP
          const m = applyMotion(id, `sw-out-${switching.n}`, exitP, hash(id, 's') > 0.5 ? 1 : -1)
          sound = { kind: m.sound, up: true }
        } else if (to && to.reel === 0) {
          const enterP = 1 - localProgress(Math.max(0, q * 1.6 - 0.6), hash(id, 'si', switching.n))
          slot = to.slot
          prog = enterP
          const m = applyMotion(id, `sw-in-${switching.n}`, enterP, hash(id, 's2') > 0.5 ? 1 : -1)
          sound = { kind: m.sound, up: false }
        }
      } else {
        const pl = placement.current.get(id)
        if (pl) {
          if (P === 1 || pl.reel === rA) {
            slot = pl.slot
            prog = P === 1 ? 0 : localProgress(t, hash(id, base, 'oo'))
            if (prog > 0) {
              const m = applyMotion(id, `b${base}`, prog, hash(id, base, 'sg') > 0.5 ? 1 : -1)
              sound = { kind: m.sound, up: true }
            }
          } else if (pl.reel === rB) {
            slot = pl.slot
            prog = 1 - localProgress(t, hash(id, base, 'io'))
            if (prog < 1) {
              const m = applyMotion(id, `b${base}i`, prog, hash(id, base, 'sh') > 0.5 ? 1 : -1)
              sound = { kind: m.sound, up: false }
            }
          }
        }
      }

      if (!slot || prog >= 1) {
        h.root.visible = false
        h.active = false
        h.prog = 1
        continue
      }

      // Motion sounds when a figure starts leaving, or appears.
      if (sound && landed && ((h.prog < 0.03 && prog >= 0.03) || (h.prog > 0.97 && prog <= 0.97))) motionSound(sound.kind, slot.x / 5, sound.up)
      h.prog = prog
      h.slot = slot

      // Before landing, the first reel lies flat on the floor; after, the figures pop up one by one.
      let rxIntro = 0
      if (!landed) {
        rxIntro = -Math.PI / 2
        h.popped = false
      } else if (!h.popped) {
        const order = reels.current[0]?.findIndex((pl) => pl.id === id) ?? 0
        const k = (sinceLand - 350 - Math.max(0, order) * 140) / 480
        if (k >= 1 || order < 0 || base !== 0) h.popped = true
        else {
          if (k > 0 && !h.root.userData.flapped) {
            h.root.userData.flapped = true
            audio.paperFlap({ pan: slot.x / 5 })
          }
          rxIntro = -Math.PI / 2 * (1 - easeOutBack(Math.max(0, k)))
        }
      }

      let hovered = st.hover?.id === id
      const wasActive = h.active
      h.active = landed && h.popped && prog < 0.12 && !switching
      if (hovered && !h.active) {
        st.setHover(null)
        hovered = false
      }
      // A figure came to rest under a still pointer: hover it now.
      if (h.active && !wasActive && h.inside && !st.hover && !st.open && !st.catalogOpen) {
        st.setHover({ id, ...anchor(h) })
        audio.typeKey({ pan: slot.x / 5 })
        hovered = true
      }
      h.hoverK += ((hovered ? 1 : 0) - h.hoverK) * Math.min(1, dt * 12)
      const matched = st.selected.length > 0 && projectMatches(h.p.tech, st.selected)
      const dimTarget = st.selected.length && !matched ? 0.3 : st.hover && !hovered ? 0.72 : 1
      h.dimK += (dimTarget - h.dimK) * Math.min(1, dt * 6)
      h.spotK += ((matched ? 1 : 0) - h.spotK) * Math.min(1, dt * 4)

      // Idle sway, quantised like cut-out animation.
      const swayZ = Math.sin(tq * 0.9 + h.phase) * 0.035
      const swayY = slot.hang ? Math.sin(tq * 0.55 + h.phase) * 0.25 : 0
      const bob = slot.hang ? Math.sin(tq * 0.7 + h.phase) * 0.07 : 0

      const sc = slot.scale * (1 + 0.07 * h.hoverK)
      h.root.visible = true
      h.root.position.set(slot.x + pose.x, slot.y + (slot.hang ? 0 : STAND) + pose.y + bob + h.hoverK * 0.06, slot.z + pose.z)
      h.pivot.rotation.set(pose.rx + rxIntro, pose.ry + swayY, pose.rz + swayZ)
      h.pivot.scale.set(sc * pose.sx, sc * pose.sy, sc)
      if (h.wire) h.wire.rotation.set(tq * 0.35, tq * 0.6, 0)

      h.stand.visible = !slot.hang
      h.strings.visible = slot.hang
      for (const m of h.mats) {
        m.opacity = pose.a
        m.color.setScalar(h.dimK * (m.userData.base ?? 1))
      }

      const height = h.root.position.y
      h.shadow.position.set(0, -height + 0.012, 0.05)
      const shS = W * 1.15 * sc * Math.max(0.2, pose.sx)
      h.shadow.scale.set(shS, shS * 0.45, 1)
      ;(h.shadow.material as THREE.MeshBasicMaterial).opacity = pose.a * (slot.hang ? 0.35 : 0.75) * Math.max(0, 1 - Math.max(0, height - 2.2) / 4)

      const spot = h.spotK * pose.a
      h.pool.visible = h.beam.visible = spot > 0.01
      h.pool.position.set(0, -height + 0.02, 0)
      h.pool.scale.setScalar(2.6 * slot.scale)
      ;(h.pool.material as THREE.MeshBasicMaterial).opacity = 0.55 * spot
      h.beam.position.set(0, -height, 0)
      ;(h.beam.material as THREE.MeshBasicMaterial).opacity = 0.42 * spot * (0.92 + 0.08 * Math.sin(now / 90))
    }

    st.setReel(switching ? 0 : mod(Math.round(s), P), switching ? switching.to.length : P)

    // Figures move under a still pointer: re-run the raycast so hover follows what is really there.
    if (Math.abs(scroll.velocity) > 0.005 || switching || (landed && sinceLand < 3500)) events.update?.()
  })

  return (
    <group>
      {handles.map((h) => (
        <primitive key={h.p.id} object={h.root} onPointerOver={over(h)} onPointerOut={out(h)} onClick={click(h)} />
      ))}
    </group>
  )
}

export const figureSize = { W, H }
