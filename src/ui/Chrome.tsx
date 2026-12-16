import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../state/store'
import { profile } from '../data/profile'
import { audio } from '../audio/engine'
import { lightsOff, toggleTag } from './Catalog'
import { projects } from '../data/projects'
import { projectMatches } from '../data/tags'

function Gramophone({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 20h10M5 20v-3h6v3M8 17v-4l6-5" />
      <path d="M14 8l1.5-5.5c3 .3 5.6 2.6 6 5.6L16 9.5z" />
      {on ? <path d="M19 13c1 1 1 3 0 4M21 11.5c2 2 2 5.5 0 7.5" /> : <path d="M18 13l4 4M22 13l-4 4" />}
    </svg>
  )
}

/** Notes in the margins of the frame: who, where, and the few controls there are. */
export function Chrome() {
  const phase = useStore((s) => s.phase)
  const reel = useStore((s) => s.reel)
  const muted = useStore((s) => s.muted)
  const catalogOpen = useStore((s) => s.catalogOpen)
  const selected = useStore((s) => s.selected)
  const st = useStore.getState

  if (phase !== 'landed') return null
  const lit = projects.filter((p) => projectMatches(p.tech, selected)).length

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, delay: 0.6 }}>
      <div className="corner tl">
        <button
          className="name-plate"
          onClick={() => {
            audio.slideOpen()
            st().setOpen('about')
          }}
          onMouseEnter={() => audio.typeKey()}
        >
          <div className="name">{profile.name}</div>
          <div className="role">{profile.role}</div>
          <div className="who">▸ who is this?</div>
        </button>
      </div>

      <div className="corner tr">
        <button
          className={`btn ${catalogOpen ? 'on' : ''}`}
          onClick={() => {
            audio.slideOpen()
            st().setCatalogOpen(!catalogOpen)
          }}
          onMouseEnter={() => audio.tick()}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
            <rect x="3" y="4" width="18" height="16" />
            <path d="M3 12h18M10 8h4M10 16h4" />
          </svg>
          <span className="txt">Index</span>
        </button>
        <button
          className="btn"
          onClick={() => {
            const m = !muted
            audio.setMuted(m)
            st().setMuted(m)
            if (!m) audio.needle()
          }}
          aria-label={muted ? 'Sound off' : 'Sound on'}
          aria-pressed={!muted}
        >
          <Gramophone on={!muted} />
          <span className="txt">{muted ? 'Sound off' : 'Sound on'}</span>
        </button>
        <a className="btn" href="#/plain" onMouseEnter={() => audio.tick()}>
          <span className="txt">Plain text</span>
          <span aria-hidden>¶</span>
        </a>
      </div>

      <div className="corner bl contacts">
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
        <br />
        {profile.links.map((l, i) => (
          <span key={l.url}>
            {i > 0 && <span className="sep">·</span>}
            <a href={l.url} target="_blank" rel="noreferrer">
              {l.label}
            </a>
          </span>
        ))}
        <br />
        {profile.location}
      </div>

      <div className="corner bc reel" aria-live="polite">
        Reel
        <span className="dots">
          {Array.from({ length: reel.pages }, (_, i) => (
            <i key={i} className={i === reel.page ? 'on' : ''} />
          ))}
        </span>
        {reel.page + 1} / {reel.pages}
        <div className="hint">wheel · swipe · arrows · or spin the beetle</div>
      </div>

      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div className={`lit-bar${catalogOpen ? ' beside' : ''}`} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span className="label">In the light:</span>
            {selected.map((t) => (
              <button key={t} className="tag on" onClick={() => toggleTag(t)} title="Switch off">
                {t} ✕
              </button>
            ))}
            <span className="label">
              {lit} of {projects.length}
            </span>
            <button className="btn" onClick={lightsOff}>
              Lights off
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
