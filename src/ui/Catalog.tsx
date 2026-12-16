import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../state/store'
import { tagCount, tagGroups, projectMatches } from '../data/tags'
import { projects } from '../data/projects'
import { hash } from '../scene/field'
import { audio } from '../audio/engine'

export function toggleTag(t: string) {
  const st = useStore.getState()
  const on = st.selected.includes(t)
  if (on) audio.switchOff()
  else audio.switchOn()
  st.toggleTag(t)
}

export function lightsOff() {
  const st = useStore.getState()
  if (!st.selected.length) return
  audio.switchOff()
  st.clearTags()
}

export function Catalog() {
  const open = useStore((s) => s.catalogOpen)
  const selected = useStore((s) => s.selected)
  const setOpen = useStore((s) => s.setCatalogOpen)
  const lit = projects.filter((p) => projectMatches(p.tech, selected)).length
  const max = Math.max(...Object.values(tagCount))

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          className="catalog"
          aria-label="Index of technologies"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        >
          <div className="catalog-head">
            <div>
              <div className="kicker">Card catalog</div>
              <h2>Index of technologies</h2>
              <p className="intro">Pick a tag: its projects step into the light. Pick several to light them all.</p>
            </div>
            <button
              className="btn"
              onClick={() => {
                audio.slideClose()
                setOpen(false)
              }}
              aria-label="Close the catalog"
            >
              ✕
            </button>
          </div>
          <div className="drawers" data-scrollable>
            {tagGroups.map((g) => (
              <section className="drawer" key={g.title}>
                <h3>
                  <span>{g.title}</span>
                  <span>{g.tags.length}</span>
                </h3>
                <div className="cloud">
                  {g.tags.map((t) => {
                    const n = tagCount[t]
                    const size = 11 + (n / max) * 9
                    const rot = (hash(t, 'rot') - 0.5) * 6
                    return (
                      <button
                        key={t}
                        className={`tag ${selected.includes(t) ? 'on' : ''}`}
                        style={{ fontSize: size, transform: `rotate(${rot}deg)` }}
                        onClick={() => toggleTag(t)}
                        onMouseEnter={() => audio.rustle()}
                        aria-pressed={selected.includes(t)}
                      >
                        {t} <span className="count">{n}</span>
                      </button>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
          <footer>
            <span>{selected.length ? `${lit} of ${projects.length} in the light` : `${projects.length} projects in the dark`}</span>
            <button className={`btn ${selected.length ? '' : 'off'}`} onClick={lightsOff} disabled={!selected.length}>
              Lights off
            </button>
          </footer>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
