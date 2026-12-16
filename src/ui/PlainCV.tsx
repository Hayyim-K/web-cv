import { useEffect, useMemo } from 'react'
import { profile } from '../data/profile'
import { projects, type Project } from '../data/projects'
import { iconSvg } from '../icons/icons'

const svgUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

function ProjectBlock({ p }: { p: Project }) {
  const icon = useMemo(() => svgUrl(iconSvg(p.icon)), [p.icon])
  return (
    <article className="project">
      <img className="icon" src={icon} alt="" />
      <div>
        <h3>{p.title}</h3>
        <div className="sub">{p.label}</div>
        <p>
          <em>{p.tagline}</em>
        </p>
        {p.body.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
        {p.images.length > 0 && (
          <div className="shots">
            {p.images.map((im) => (
              <img key={im.src} src={im.src} alt="" loading="lazy" width={im.width} height={im.height} style={{ width: 'auto' }} />
            ))}
          </div>
        )}
        <div className="chips">
          {p.tech.map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
        {p.links.length > 0 && (
          <div className="links">
            {p.links.map((l) => (
              <a key={l.url} className="btn" href={l.url} target="_blank" rel="noreferrer">
                ▸ {l.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}

/** The same CV as an ordinary page: for people in a hurry, phones without WebGL, and search engines. */
export function PlainCV({ reason }: { reason?: string }) {
  useEffect(() => {
    document.body.classList.remove('limbo')
    window.scrollTo(0, 0)
  }, [])
  const commercial = projects.filter((p) => p.kind === 'commercial')
  const practice = projects.filter((p) => p.kind === 'practice' || p.kind === 'open-source')
  const own = projects.filter((p) => !['commercial', 'practice', 'open-source'].includes(p.kind))
  return (
    <main className="plain">
      {reason && <div className="notice">{reason}</div>}
      <header>
        <a className="btn" href="#/">
          ◂ Enter the limbo
        </a>
        <h1>{profile.name}</h1>
        <div className="sub">
          {profile.role} · {profile.location}
        </div>
        <div className="links" style={{ marginTop: 14 }}>
          <a className="btn" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          {profile.links.map((l) => (
            <a key={l.url} className="btn" href={l.url} target="_blank" rel="noreferrer">
              {l.label}
            </a>
          ))}
        </div>
      </header>

      <h2>Profile summary</h2>
      <p>{profile.summary}</p>

      <h2>Commercial experience — {profile.employer}</h2>
      {commercial.map((p) => (
        <ProjectBlock key={p.id} p={p} />
      ))}

      <h2>AI-assisted development · Open source</h2>
      {practice.map((p) => (
        <ProjectBlock key={p.id} p={p} />
      ))}

      <h2>My projects</h2>
      {own.map((p) => (
        <ProjectBlock key={p.id} p={p} />
      ))}

      <h2>Education</h2>
      <ul>
        {profile.education.map((e) => (
          <li key={e.text}>
            {e.url ? (
              <a href={e.url} target="_blank" rel="noreferrer">
                {e.text}
              </a>
            ) : (
              e.text
            )}{' '}
            <span className="sub">({e.note})</span>
          </li>
        ))}
      </ul>

      <h2>Languages</h2>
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
            {l.note && <span className="sub"> ({l.note})</span>}
          </li>
        ))}
      </ul>
    </main>
  )
}
