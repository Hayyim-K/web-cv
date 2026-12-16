import { useEffect, useRef, useState } from 'react'
import { scroll, useStore } from '../state/store'
import { jiggle } from '../state/input'

/**
 * A beetle lying on its back: the site's scrollbar.
 * It spins and kicks its legs as you scroll; you can also spin it by hand.
 */
const LEGS = [
  { x: -11, y: -12, base: -150, len: [17, 15] },
  { x: -13, y: -2, base: -180, len: [19, 17] },
  { x: -12, y: 9, base: 150, len: [20, 18] },
  { x: 11, y: -12, base: -30, len: [17, 15] },
  { x: 13, y: -2, base: 0, len: [19, 17] },
  { x: 12, y: 9, base: 30, len: [20, 18] },
]

export function Beetle() {
  const phase = useStore((s) => s.phase)
  const body = useRef<SVGGElement>(null)
  const legs = useRef<(SVGGElement | null)[]>([])
  const tibias = useRef<(SVGGElement | null)[]>([])
  const antennae = useRef<(SVGPathElement | null)[]>([])
  const box = useRef<HTMLDivElement>(null)
  const rot = useRef(0)
  const drag = useRef<{ angle: number; moved: number } | null>(null)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let twitch = 0
    const loop = () => {
      const now = performance.now()
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const v = scroll.velocity
      const energy = Math.min(1.5, Math.abs(v) * 1.6 + jiggle.value * 0.5)
      if (!drag.current) rot.current += v * dt * 260
      // now and then the beetle kicks on its own
      if (Math.random() < dt * 0.25) twitch = 1
      twitch *= Math.exp(-dt * 5)
      const e = Math.max(energy, twitch * 0.6)
      const shake = e > 0.05 ? (Math.random() - 0.5) * e * 2.2 : 0
      body.current?.setAttribute('transform', `translate(66 66) rotate(${rot.current.toFixed(1)}) translate(${shake.toFixed(2)} 0)`)
      LEGS.forEach((l, i) => {
        const freq = 14 + i * 3.1
        const a = l.base + Math.sin(now / 1000 * freq + i * 1.7) * (6 + 34 * e)
        legs.current[i]?.setAttribute('transform', `translate(${l.x} ${l.y}) rotate(${a.toFixed(1)})`)
        const b = 40 + Math.sin(now / 1000 * (freq * 1.3) + i) * (8 + 40 * e) * (i < 3 ? -1 : 1)
        tibias.current[i]?.setAttribute('transform', `translate(${l.len[0]} 0) rotate(${(i < 3 ? -b : b).toFixed(1)})`)
      })
      antennae.current.forEach((p, i) => {
        const w = Math.sin(now / 1000 * (7 + i * 2)) * (2 + 8 * e)
        p?.setAttribute('transform', `rotate(${w.toFixed(1)} 0 -24)`)
      })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  const center = () => {
    const r = box.current!.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  const onDown = (e: React.PointerEvent) => {
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
    const c = center()
    drag.current = { angle: Math.atan2(e.clientY - c.y, e.clientX - c.x), moved: 0 }
    setTouched(true)
  }
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return
    const c = center()
    const a = Math.atan2(e.clientY - c.y, e.clientX - c.x)
    let d = a - drag.current.angle
    if (d > Math.PI) d -= Math.PI * 2
    if (d < -Math.PI) d += Math.PI * 2
    drag.current.angle = a
    drag.current.moved += Math.abs(d)
    rot.current += (d * 180) / Math.PI
    jiggle.value = Math.min(3, jiggle.value + Math.abs(d) * 4)
    scroll.push((d / (Math.PI * 2)) * 1.4)
  }
  const onUp = () => {
    if (drag.current && drag.current.moved < 0.08) {
      // a tap: next reel
      jiggle.value = 2
      scroll.push(1)
    }
    drag.current = null
  }

  if (phase !== 'landed') return null
  return (
    <div
      ref={box}
      className="beetle"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      role="slider"
      aria-label="Spin the beetle to move between reels"
      aria-valuetext="reel"
      tabIndex={-1}
    >
      <span className="label" style={{ opacity: touched ? 0 : 1 }}>
        spin me, or scroll
      </span>
      <svg viewBox="0 0 132 132">
        <g ref={body}>
          {LEGS.map((l, i) => (
            <g key={i} ref={(el) => void (legs.current[i] = el)}>
              <path d={`M0 0 L${l.len[0]} 0`} stroke="#0b0b0b" strokeWidth="5.5" strokeLinecap="round" />
              <path d={`M0 0 L${l.len[0]} 0`} stroke="#d8d7d0" strokeWidth="2.6" strokeLinecap="round" />
              <g ref={(el) => void (tibias.current[i] = el)}>
                <path d={`M0 0 L${l.len[1]} 0 l3 -2.5 M${l.len[1] * 0.5} 0 l1.5 -3 M${l.len[1] * 0.75} 0 l1.5 -3`} stroke="#0b0b0b" strokeWidth="4" strokeLinecap="round" fill="none" />
                <path d={`M0 0 L${l.len[1]} 0`} stroke="#d8d7d0" strokeWidth="1.6" strokeLinecap="round" />
              </g>
            </g>
          ))}
          <path ref={(el) => void (antennae.current[0] = el)} d="M-4 -26 Q-14 -40 -22 -42 M-22 -42 l-2 -3" stroke="#d8d7d0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path ref={(el) => void (antennae.current[1] = el)} d="M4 -26 Q14 -40 22 -42 M22 -42 l2 -3" stroke="#d8d7d0" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          {/* abdomen: the underside, segmented */}
          <ellipse cx="0" cy="12" rx="21" ry="27" fill="#d8d7d0" stroke="#0b0b0b" strokeWidth="3" />
          {[0, 1, 2, 3, 4].map((k) => (
            <path key={k} d={`M${-18 + k * 1.5} ${4 + k * 7} Q0 ${8 + k * 7} ${18 - k * 1.5} ${4 + k * 7}`} stroke="#0b0b0b" strokeWidth="1.6" fill="none" />
          ))}
          <path d="M0 -10 V36" stroke="#0b0b0b" strokeWidth="1" opacity="0.6" />
          {/* thorax and head */}
          <ellipse cx="0" cy="-12" rx="15" ry="10" fill="#1a1a1a" stroke="#0b0b0b" strokeWidth="2.5" />
          <path d="M-8 -14 Q0 -8 8 -14" stroke="#d8d7d0" strokeWidth="1.2" fill="none" />
          <circle cx="0" cy="-25" r="8" fill="#1a1a1a" stroke="#0b0b0b" strokeWidth="2" />
          <path d="M-4 -31 q-3 -5 -1 -8 M4 -31 q3 -5 1 -8" stroke="#d8d7d0" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M-12 22 Q-6 30 -2 24 M6 16 Q12 22 14 16" stroke="#8a8a85" strokeWidth="1" fill="none" />
        </g>
      </svg>
    </div>
  )
}
