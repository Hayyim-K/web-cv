/** Timing shared between the DOM intro and the 3D camera (all in performance.now() ms). */
export const FALL_MS = 4300
export const FALL_TOP = 300

export const intro = {
  fallStart: 0,
  landedAt: 0,
  /** True when the visitor skipped the fall (or prefers reduced motion). */
  skipped: false,
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
