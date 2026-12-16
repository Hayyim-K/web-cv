import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useStore } from '../state/store'
import { FALL_MS, intro, prefersReducedMotion } from '../state/intro'
import { audio } from '../audio/engine'
import { profile } from '../data/profile'

const NUMBERS = [5, 4, 3, 2]
const touchScreen = () => window.matchMedia('(hover: none)').matches
const BEAT = 620

function Gate() {
  const setPhase = useStore((s) => s.setPhase)
  const start = () => {
    audio.init()
    audio.startAmbient()
    if (prefersReducedMotion()) {
      intro.skipped = true
      intro.landedAt = performance.now()
      audio.splice()
      setPhase('landed')
    } else {
      setPhase('countdown')
    }
  }
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => btn.current?.focus(), [])
  return (
    <motion.div className="gate" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <div className="gate-card intertitle">
        <div className="presents">the archive of</div>
        <h1>{profile.name}</h1>
        <div className="role">{profile.role}</div>
        <hr className="rule" />
        <button ref={btn} className="gate-button" onClick={start} onMouseEnter={() => audio.typeKey()}>
          Click to fall
        </button>
        <div className="gate-note">
          Best with sound. {touchScreen() ? 'Swipe' : 'Scroll'}, or spin the beetle, to move through the reels.
          <br />
          In a hurry? Read the <a href="#/plain">plain text version</a>.
        </div>
      </div>
    </motion.div>
  )
}

function Leader() {
  const setPhase = useStore((s) => s.setPhase)
  const [i, setI] = useState(0)
  const [angle, setAngle] = useState(0)
  useEffect(() => {
    audio.leaderTick()
    const t0 = performance.now()
    let raf = 0
    let last = 0
    const loop = () => {
      const el = performance.now() - t0
      const n = Math.floor(el / BEAT)
      if (n !== last) {
        last = n
        if (n < NUMBERS.length) {
          setI(n)
          if (NUMBERS[n] === 2) audio.twoPop()
          else audio.leaderTick()
        }
      }
      setAngle(((el % BEAT) / BEAT) * 360)
      if (el >= NUMBERS.length * BEAT + 120) {
        intro.fallStart = performance.now()
        audio.startWind(FALL_MS / 1000)
        setPhase('falling')
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [setPhase])
  const blank = i >= NUMBERS.length - 1 && angle > 200
  return (
    <motion.div className="leader" exit={{ opacity: 0 }} transition={{ duration: 0.08 }}>
      {!blank && (
        <>
          <div className="leader-cross" />
          <div className="leader-dial">
            <div className="sweep" style={{ ['--a' as string]: `${angle}deg` }} />
            <div className="ring a" />
            <div className="ring b" />
            <div className="leader-number">{NUMBERS[i]}</div>
          </div>
        </>
      )}
    </motion.div>
  )
}

function skip() {
  const st = useStore.getState()
  audio.stopWind()
  audio.splice()
  intro.skipped = true
  intro.landedAt = performance.now()
  st.setPhase('landed')
}

export function Intro() {
  const phase = useStore((s) => s.phase)
  const [flash, setFlash] = useState(false)
  const [caption, setCaption] = useState(false)
  const prev = useRef(phase)

  useEffect(() => {
    if (prev.current !== 'landed' && phase === 'landed') {
      if (!intro.skipped) {
        setFlash(true)
        window.setTimeout(() => setFlash(false), 800)
      }
      const a = window.setTimeout(() => setCaption(true), intro.skipped ? 500 : 1500)
      const b = window.setTimeout(() => setCaption(false), intro.skipped ? 4800 : 6400)
      prev.current = phase
      return () => {
        clearTimeout(a)
        clearTimeout(b)
      }
    }
    prev.current = phase
  }, [phase])

  return (
    <>
      <AnimatePresence>
        {phase === 'gate' && <Gate key="gate" />}
        {phase === 'countdown' && <Leader key="leader" />}
      </AnimatePresence>
      {(phase === 'countdown' || phase === 'falling') && (
        <button className="skip" onClick={skip}>
          Skip the fall ▸
        </button>
      )}
      {flash && <div className="flash" />}
      <AnimatePresence>
        {caption && (
          <motion.div
            className="caption intertitle"
            initial={{ opacity: 0, filter: 'blur(4px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="big">{intro.skipped ? 'Welcome to limbo.' : 'You fell a long way.'}</div>
            <div className="small">
              These are the things he made. {touchScreen() ? 'Tap them. Swipe, or spin the beetle.' : 'Hover over them. Turn the beetle.'}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
