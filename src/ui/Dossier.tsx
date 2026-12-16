import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../state/store'
import { kindLabel, projectById, projects, type Project } from '../data/projects'
import { profile } from '../data/profile'
import { audio } from '../audio/engine'

function close() {
  audio.slideClose()
  useStore.getState().setOpen(null)
}

function go(step: number, id: string) {
  const i = projects.findIndex((p) => p.id === id)
  const next = projects[(i + step + projects.length) % projects.length]
  audio.slideOpen()
  useStore.getState().setOpen(next.id)
}

function Links({ links }: { links: { label: string; url: string }[] }) {
  if (!links.length) return null
  return (
    <div className="links">
      {links.map((l) => (
        <a key={l.url} className="btn" href={l.url} target="_blank" rel="noreferrer" onMouseEnter={() => audio.tick()}>
          ▸ {l.label}
        </a>
      ))}
    </div>
  )
}

function ProjectDossier({ p }: { p: Project }) {
  const [shot, setShot] = useState(p.cover ?? 0)
  useEffect(() => setShot(p.cover ?? 0), [p])
  const img = p.images[shot]
  const toTag = (t: string) => {
    audio.switchOn()
    const st = useStore.getState()
    st.selectOnly(t)
    st.setOpen(null)
  }
  return (
    <>
      <header>
        <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', minWidth: 0 }}>
          {p.appIcon && <img className="app-icon" src={p.appIcon} alt="" />}
          <div style={{ minWidth: 0 }}>
            <div className="kicker">{kindLabel(p.kind)}</div>
            <h2>{p.title}</h2>
            <div className="sub">{p.label}</div>
            <Links links={p.links} />
          </div>
        </div>
        <button className="btn close" onClick={close} aria-label="Close">
          ✕ <span className="txt">close</span>
        </button>
      </header>
      <hr className="rule" />
      <div className={`content ${p.images.length ? '' : 'solo'}`}>
        {p.images.length > 0 && (
          <div className="gallery">
            <div className="stage">
              {img && <img key={img.src} src={img.src} alt={`${p.title}, picture ${shot + 1}`} />}
            </div>
            {p.images.length > 1 && (
              <div className="filmstrip" data-scrollable>
                {p.images.map((im, i) => (
                  <button
                    key={im.src}
                    className={i === shot ? 'on' : ''}
                    onClick={() => {
                      audio.leaderTick()
                      setShot(i)
                    }}
                    aria-label={`Picture ${i + 1}`}
                  >
                    <img src={im.src} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="text" data-scrollable>
          <p className="lede">{p.tagline}</p>
          {p.body.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
          <h4>Made with — click to light up similar work</h4>
          <div className="chips">
            {p.tech.map((t) => (
              <button key={t} className="tag" onClick={() => toTag(t)} onMouseEnter={() => audio.rustle()}>
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
      <footer>
        <button className="btn" onClick={() => go(-1, p.id)}>
          ◂ previous reel
        </button>
        <button className="btn" onClick={() => go(1, p.id)}>
          next reel ▸
        </button>
      </footer>
    </>
  )
}

function AboutDossier() {
  return (
    <>
      <header>
        <div>
          <div className="kicker">Who is this</div>
          <h2>{profile.name}</h2>
          <div className="sub">
            {profile.role} · {profile.location}
          </div>
          <Links links={[{ label: profile.email, url: `mailto:${profile.email}` }, ...profile.links]} />
        </div>
        <button className="btn close" onClick={close} aria-label="Close">
          ✕ <span className="txt">close</span>
        </button>
      </header>
      <hr className="rule" />
      <div className="content solo">
        <div className="text" data-scrollable>
          <p className="lede">{profile.summary}</p>
          <h4>Now</h4>
          <ul>
            <li>{profile.employer}</li>
          </ul>
          <h4>Education</h4>
          <ul>
            {profile.education.map((e) => (
              <li key={e.text}>
                {e.url ? (
                  <a href={e.url} target="_blank" rel="noreferrer">
                    {e.text}
                  </a>
                ) : (
                  e.text
                )}
                <span className="note">{e.note}</span>
              </li>
            ))}
          </ul>
          <h4>Languages</h4>
          <ul>
            {profile.languages.map((l) => (
              <li key={l.text}>
                {l.url ? (
                  <a href={l.url} target="_blank" rel="noreferrer">
                    {l.text}
                  </a>
                ) : (
                  l.text
                )}
                {l.note && <span className="note">{l.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}

export function Dossier() {
  const open = useStore((s) => s.open)
  const p = open && open !== 'about' ? projectById[open] : null
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="backdrop"
          className="dossier-backdrop"
          onClick={(e) => e.target === e.currentTarget && close()}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            key={open}
            className="dossier intertitle"
            role="dialog"
            aria-modal="true"
            aria-label={p ? p.title : 'About'}
            initial={{ opacity: 0, scaleY: 0.02, filter: 'brightness(3)' }}
            animate={{ opacity: 1, scaleY: 1, filter: 'brightness(1)' }}
            exit={{ opacity: 0, scaleY: 0.02 }}
            transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}
          >
            {p ? <ProjectDossier p={p} /> : <AboutDossier />}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
