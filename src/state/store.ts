import { create } from 'zustand'

export type Phase = 'gate' | 'countdown' | 'falling' | 'landed'

export interface HoverInfo {
  id: string
  /** Screen position of the figure's top, in CSS pixels. */
  x: number
  y: number
}

interface State {
  phase: Phase
  hover: HoverInfo | null
  /** Project id, or 'about'. */
  open: string | null
  catalogOpen: boolean
  selected: string[]
  muted: boolean
  reel: { page: number; pages: number }
  /** Bumped when a filter re-arranges the field, so the scene can animate the change. */
  arrangement: number
  setPhase: (p: Phase) => void
  setHover: (h: HoverInfo | null) => void
  setOpen: (id: string | null) => void
  setCatalogOpen: (v: boolean) => void
  toggleTag: (t: string) => void
  selectOnly: (t: string) => void
  clearTags: () => void
  setMuted: (m: boolean) => void
  setReel: (page: number, pages: number) => void
}

export const useStore = create<State>((set) => ({
  phase: 'gate',
  hover: null,
  open: null,
  catalogOpen: false,
  selected: [],
  muted: typeof localStorage !== 'undefined' && localStorage.getItem('limbo:muted') === '1',
  reel: { page: 0, pages: 1 },
  arrangement: 0,
  setPhase: (phase) => set({ phase }),
  setHover: (hover) => set({ hover }),
  setOpen: (open) => set({ open, hover: null }),
  setCatalogOpen: (catalogOpen) => set({ catalogOpen }),
  toggleTag: (t) =>
    set((s) => ({
      selected: s.selected.includes(t) ? s.selected.filter((x) => x !== t) : [...s.selected, t],
      arrangement: s.arrangement + 1,
    })),
  selectOnly: (t) => set((s) => ({ selected: [t], arrangement: s.arrangement + 1 })),
  clearTags: () => set((s) => ({ selected: [], arrangement: s.selected.length ? s.arrangement + 1 : s.arrangement })),
  setMuted: (muted) => set({ muted }),
  setReel: (page, pages) => set((s) => (s.reel.page === page && s.reel.pages === pages ? s : { reel: { page, pages } })),
}))

/**
 * Scroll state lives outside React: it changes every frame.
 * `target` is where the wheel/beetle wants to be, `current` follows it smoothly.
 * One unit = one "reel" (page of figures).
 */
export const scroll = {
  target: 0,
  current: 0,
  velocity: 0,
  lastInput: 0,
  dir: 1,
  locked: false,
  /** Add a scroll impulse, in reels. */
  push(delta: number) {
    if (this.locked) return
    this.target += delta
    this.lastInput = performance.now()
    if (delta !== 0) this.dir = Math.sign(delta)
  },
  /** Jump without animation. */
  reset(v = 0) {
    this.target = v
    this.current = v
    this.velocity = 0
  },
}
