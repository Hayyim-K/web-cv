import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../state/store'
import { coverImage, kindLabel, projectById } from '../data/projects'

const CARD_W = 340

export function HoverCard() {
  const hover = useStore((s) => s.hover)
  const open = useStore((s) => s.open)
  const p = hover ? projectById[hover.id] : null
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800

  let left = 0
  let top = 0
  if (hover) {
    const w = Math.min(CARD_W, vw - 24)
    left = hover.x > vw / 2 ? hover.x - w - 40 : hover.x + 40
    left = Math.max(12, Math.min(vw - w - 12, left))
    top = Math.max(80, Math.min(vh - 430, hover.y - 40))
    if (vw < 760) {
      left = (vw - w) / 2
      top = 76
    }
  }
  const img = p ? coverImage(p) : undefined
  const wide = img ? img.width > img.height * 1.1 : false

  return (
    <AnimatePresence>
      {p && !open && (
        <motion.div
          key={p.id}
          className="hover-card intertitle"
          style={{ left, top }}
          initial={{ opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
        >
          <div className="kicker">{kindLabel(p.kind)}</div>
          <h3>{p.title}</h3>
          <div className={`row ${wide ? 'wide' : ''}`}>
            {img && <img className="shot" src={img.src} alt="" width={img.width} height={img.height} />}
            <p>{p.tagline}</p>
          </div>
          <div className="chips">
            {p.tech.slice(0, 6).map((t) => (
              <span key={t} className="tag">
                {t}
              </span>
            ))}
            {p.tech.length > 6 && <span className="tag">+{p.tech.length - 6}</span>}
          </div>
          <div className="cta">{matchMedia('(hover: none)').matches ? 'tap again' : 'click'} — open the dossier</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
