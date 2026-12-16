import { scroll, useStore } from './store'
import { audio } from '../audio/engine'

/**
 * There is no scrollbar: the wheel, a swipe or the arrow keys turn the beetle,
 * and the beetle turns the reels. Inside an open dossier or the catalog the wheel scrolls
 * the text natively, and the beetle only twitches along.
 */
export const jiggle = { value: 0 }

const overlayOpen = () => {
  const s = useStore.getState()
  return s.open !== null || s.phase !== 'landed'
}

export function installInput() {
  const onWheel = (e: WheelEvent) => {
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1
    const dy = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit
    jiggle.value = Math.min(3, jiggle.value + Math.abs(dy) * 0.004)
    if (overlayOpen()) return
    const target = e.target as HTMLElement | null
    if (target?.closest('[data-scrollable]')) return
    e.preventDefault()
    scroll.push(Math.max(-0.35, Math.min(0.35, dy * 0.0024)))
  }

  let touchY: number | null = null
  let touchX: number | null = null
  const onTouchStart = (e: TouchEvent) => {
    if (e.touches.length !== 1) return
    touchY = e.touches[0].clientY
    touchX = e.touches[0].clientX
  }
  const onTouchMove = (e: TouchEvent) => {
    if (touchY === null || touchX === null || overlayOpen()) return
    if ((e.target as HTMLElement | null)?.closest('[data-scrollable]')) return
    const dy = touchY - e.touches[0].clientY
    const dx = touchX - e.touches[0].clientX
    touchY = e.touches[0].clientY
    touchX = e.touches[0].clientX
    const d = Math.abs(dy) > Math.abs(dx) ? dy : dx
    jiggle.value = Math.min(3, jiggle.value + Math.abs(d) * 0.01)
    scroll.push(d * 0.0045)
  }
  const onTouchEnd = () => {
    touchY = touchX = null
  }

  const onKey = (e: KeyboardEvent) => {
    const st = useStore.getState()
    if (e.key === 'Escape') {
      if (st.open) {
        audio.slideClose()
        st.setOpen(null)
      } else if (st.catalogOpen) st.setCatalogOpen(false)
      else st.setHover(null)
      return
    }
    if (overlayOpen() || st.catalogOpen) return
    const fwd = ['ArrowDown', 'ArrowRight', 'PageDown', ' ']
    const back = ['ArrowUp', 'ArrowLeft', 'PageUp']
    if (fwd.includes(e.key) || back.includes(e.key)) {
      e.preventDefault()
      jiggle.value = 2
      scroll.push(fwd.includes(e.key) ? 1 : -1)
    }
  }

  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: true })
  window.addEventListener('touchend', onTouchEnd)
  window.addEventListener('keydown', onKey)
  return () => {
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('touchstart', onTouchStart)
    window.removeEventListener('touchmove', onTouchMove)
    window.removeEventListener('touchend', onTouchEnd)
    window.removeEventListener('keydown', onKey)
  }
}

/** Called every frame: eases `current` toward `target`, snaps to whole reels when idle. */
export function stepScroll(dt: number) {
  const now = performance.now()
  if (!scroll.locked && now - scroll.lastInput > 160) {
    const base = Math.floor(scroll.target)
    const frac = scroll.target - base
    const goal = scroll.dir > 0 ? (frac > 0.1 ? base + 1 : base) : frac < 0.9 ? base : base + 1
    scroll.target += (goal - scroll.target) * Math.min(1, dt * 7)
    if (Math.abs(goal - scroll.target) < 0.0005) scroll.target = goal
  }
  // Never run more than ~1.3 reels ahead of what is on screen.
  scroll.target = Math.max(scroll.current - 1.3, Math.min(scroll.current + 1.3, scroll.target))
  const prev = scroll.current
  scroll.current += (scroll.target - scroll.current) * (1 - Math.exp(-dt * 5.5))
  scroll.velocity = dt > 0 ? (scroll.current - prev) / dt : 0
  jiggle.value *= Math.exp(-dt * 3)
  audio.beetle(Math.max(Math.abs(scroll.velocity) * 2.2, jiggle.value))
}
