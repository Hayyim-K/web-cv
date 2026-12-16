import { lazy, Suspense, useEffect, useState } from 'react'
import { Intro } from './ui/Intro'
import { Chrome } from './ui/Chrome'
import { HoverCard } from './ui/HoverCard'
import { Dossier } from './ui/Dossier'
import { Catalog } from './ui/Catalog'
import { Beetle } from './ui/Beetle'
import { PlainCV } from './ui/PlainCV'
import { FilmOverlay } from './film/FilmOverlay'
import { installInput } from './state/input'

const Limbo = lazy(() => import('./scene/Limbo'))

const isPlain = () => window.location.hash.startsWith('#/plain')

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'))
  } catch {
    return false
  }
}

function LimboView() {
  useEffect(() => {
    document.body.classList.add('limbo')
    const off = installInput()
    return () => {
      off()
      document.body.classList.remove('limbo')
    }
  }, [])
  return (
    <>
      <Suspense fallback={null}>
        <Limbo />
      </Suspense>
      <Chrome />
      <HoverCard />
      <Catalog />
      <Dossier />
      <Beetle />
      <Intro />
    </>
  )
}

export default function App() {
  const [plain, setPlain] = useState(isPlain)
  const [webgl] = useState(hasWebGL)
  useEffect(() => {
    const on = () => {
      // Coming back from the plain page reloads the limbo fresh, fall and all.
      if (!isPlain() && plain) window.location.reload()
      setPlain(isPlain())
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [plain])

  return (
    <>
      {plain || !webgl ? (
        <PlainCV reason={!webgl ? 'Your browser has no WebGL, so here is the plain version of the portfolio.' : undefined} />
      ) : (
        <LimboView />
      )}
      <FilmOverlay />
    </>
  )
}
