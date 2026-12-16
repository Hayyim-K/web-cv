import { useEffect, useMemo, useRef } from 'react'
import { useStore } from '../state/store'
import { prefersReducedMotion } from '../state/intro'

/** Pre-rendered grain frames, cycled at 24 fps. */
function grainFrames(n: number, dark: boolean) {
  const out: string[] = []
  const s = 220
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')!
  for (let f = 0; f < n; f++) {
    const img = ctx.createImageData(s, s)
    for (let i = 0; i < s * s; i++) {
      const v = Math.random()
      const g = dark ? (v < 0.5 ? 0 : 255) : Math.floor(v * 255)
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g
      img.data[i * 4 + 3] = dark ? (v < 0.12 ? 255 : 0) : Math.floor(Math.abs(v - 0.5) * 2 * 160)
    }
    ctx.putImageData(img, 0, 0)
    out.push(`url(${c.toDataURL('image/png')})`)
  }
  return out
}

const SPECKS = [
  'M2 2 q3 -2 5 1 q-1 4 -5 2 z',
  'M0 0 q8 3 14 -1 q6 -3 10 4',
  'M1 1 l3 1 l-1 3 z',
  'M0 6 q4 -8 9 -2 q4 5 10 -3 q3 -3 6 2',
]

/**
 * The projector: grain, flicker, scratches, dust, a little gate weave, a vignette,
 * and now and then a cue mark in the corner. Everything here ignores the pointer.
 */
export function FilmOverlay() {
  const light = useRef<HTMLDivElement>(null)
  const dark = useRef<HTMLDivElement>(null)
  const flicker = useRef<HTMLDivElement>(null)
  const scratches = useRef<(HTMLDivElement | null)[]>([])
  const specks = useRef<(SVGSVGElement | null)[]>([])
  const burn = useRef<HTMLDivElement>(null)
  const slip = useRef<HTMLDivElement>(null)
  const phase = useStore((s) => s.phase)
  const frames = useMemo(() => ({ light: grainFrames(6, false), dark: grainFrames(4, true) }), [])

  // A frame slips in the gate when you land.
  useEffect(() => {
    if (phase !== 'landed' || !slip.current) return
    const el = slip.current
    el.classList.remove('go')
    void el.offsetWidth
    el.classList.add('go')
  }, [phase])

  useEffect(() => {
    const reduced = prefersReducedMotion()
    let raf = 0
    let lastFrame = 0
    let f = 0
    const scratchLife = [0, 0, 0]
    const speckLife = [0, 0, 0, 0]
    let nextBurn = performance.now() + 30000 + Math.random() * 30000
    let burnUntil = 0

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - lastFrame < 1000 / 24) return
      lastFrame = now
      f++
      if (light.current) {
        light.current.style.backgroundImage = frames.light[f % frames.light.length]
        light.current.style.backgroundPosition = `${Math.floor(Math.random() * 220)}px ${Math.floor(Math.random() * 220)}px`
      }
      if (dark.current) {
        dark.current.style.backgroundImage = frames.dark[f % frames.dark.length]
        dark.current.style.backgroundPosition = `${Math.floor(Math.random() * 220)}px ${Math.floor(Math.random() * 220)}px`
      }
      if (reduced) return

      if (flicker.current) flicker.current.style.opacity = String(Math.random() < 0.08 ? 0.09 : Math.random() * 0.035)

      // gate weave: the picture breathes in the projector gate
      const canvas = document.querySelector<HTMLElement>('.limbo-canvas')
      if (canvas) canvas.style.transform = `translate(${((Math.random() - 0.5) * 0.9).toFixed(2)}px, ${((Math.random() - 0.5) * 1.2).toFixed(2)}px)`

      scratches.current.forEach((el, i) => {
        if (!el) return
        if (scratchLife[i] > 0) {
          scratchLife[i]--
          el.style.left = `${parseFloat(el.style.left || '50') + (Math.random() - 0.5) * 0.15}%`
          el.style.opacity = String(0.4 + Math.random() * 0.5)
        } else {
          el.style.opacity = '0'
          if (Math.random() < 0.012) {
            scratchLife[i] = 4 + Math.floor(Math.random() * 20)
            el.style.left = `${Math.random() * 100}%`
            el.classList.toggle('dark', Math.random() < 0.4)
          }
        }
      })
      specks.current.forEach((el, i) => {
        if (!el) return
        if (speckLife[i] > 0) {
          speckLife[i]--
        } else {
          el.style.opacity = '0'
          if (Math.random() < 0.025) {
            speckLife[i] = 1 + Math.floor(Math.random() * 2)
            el.style.opacity = '0.8'
            el.style.left = `${Math.random() * 100}%`
            el.style.top = `${Math.random() * 100}%`
            el.style.transform = `rotate(${Math.random() * 360}deg) scale(${0.6 + Math.random() * 1.6})`
          }
        }
      })
      if (burn.current) {
        if (now > nextBurn) {
          burnUntil = now + 380
          nextBurn = now + 40000 + Math.random() * 40000
        }
        burn.current.style.opacity = now < burnUntil ? String(0.75 + Math.random() * 0.25) : '0'
      }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [frames])

  return (
    <div className="film" aria-hidden>
      <div ref={light} className="grain" />
      <div ref={dark} className="grain dark" />
      <div ref={flicker} className="flicker" />
      {[0, 1, 2].map((i) => (
        <div key={i} ref={(el) => void (scratches.current[i] = el)} className="scratch" />
      ))}
      {SPECKS.map((d, i) => (
        <svg key={i} ref={(el) => void (specks.current[i] = el)} className="speck" width="30" height="14" viewBox="-2 -6 30 18">
          <path d={d} fill={i % 2 ? 'none' : '#000'} stroke="#000" strokeWidth="1.2" />
        </svg>
      ))}
      <div ref={burn} className="burn" />
      <div ref={slip} className="slip" />
      <div className="vignette" />
    </div>
  )
}
