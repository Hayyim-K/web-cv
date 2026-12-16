import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { FALL_MS, FALL_TOP, intro } from '../state/intro'
import { useStore } from '../state/store'
import { audio } from '../audio/engine'
import { layoutFor } from './field'

const STAND_Y = 1.6
const STAGE_Z = -6.4
/** Width of the catalog drawer in CSS pixels (see .catalog in global.css). */
const CATALOG_W = 440
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

/** Falls from the sky, lands with a jolt, then stands and looks around after the mouse. */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const size = useThree((s) => s.size)
  const pointer = useRef({ x: 0, y: 0 })
  const look = useRef({ x: 0, y: 0 })
  const side = useRef(0)

  useEffect(() => {
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useFrame((_, dt) => {
    const st = useStore.getState()
    const now = performance.now()
    const aspect = size.width / Math.max(1, size.height)
    const baseFov = layoutFor(aspect).fov
    // Tall screens look down a little more, so the figures sit in the middle of the frame.
    const pitch = aspect < 0.85 ? -0.27 : aspect < 1.3 ? -0.15 : -0.1
    camera.rotation.order = 'XYZ'

    if (st.phase === 'gate' || st.phase === 'countdown') {
      camera.position.set(0, FALL_TOP, STAGE_Z)
      camera.rotation.set(-Math.PI / 2, 0, 0)
      camera.fov = 62
      camera.updateProjectionMatrix()
      return
    }

    if (st.phase === 'falling') {
      const p = Math.min(1, (now - intro.fallStart) / FALL_MS)
      const y = STAND_Y + (FALL_TOP - STAND_Y) * (1 - p * p)
      const speed = (2 * p * (FALL_TOP - STAND_Y)) / (FALL_MS / 1000)
      const shake = 0.0016 * speed
      camera.position.set((Math.random() - 0.5) * shake, y, STAGE_Z + (Math.random() - 0.5) * shake)
      camera.rotation.set(-Math.PI / 2 + Math.sin(now / 400) * 0.03, Math.sin(now / 530) * 0.03, p * 1.1 + Math.sin(now / 700) * 0.05)
      camera.fov = 62 + 26 * p * p
      camera.updateProjectionMatrix()
      if (p >= 1) {
        intro.landedAt = now
        audio.impact()
        st.setPhase('landed')
      }
      return
    }

    // Landed: wake up tilted, straighten, then follow the mouse a little like a head in a headset.
    const k = intro.skipped ? 1 : easeOutCubic(Math.min(1, (now - intro.landedAt) / 2600))
    const ease = Math.min(1, dt * 3)
    const free = !st.open && !st.catalogOpen
    look.current.x += ((free ? pointer.current.x : 0) - look.current.x) * ease
    look.current.y += ((free ? pointer.current.y : 0) - look.current.y) * ease
    // With the catalog open on a wide screen, step back and frame the stage in the part of the screen left beside it.
    const aside = st.catalogOpen && aspect >= 1.3 ? 1 : 0
    side.current += (aside - side.current) * ease
    const panel = Math.min(CATALOG_W, size.width)
    if (side.current > 0.002) camera.setViewOffset(size.width, size.height, (panel / 2) * side.current, 0, size.width, size.height)
    else if (camera.view?.enabled) camera.clearViewOffset()
    const breathe = Math.sin(now / 1900) * 0.012
    camera.position.set(look.current.x * 0.25, STAND_Y + breathe - (1 - k) * 0.7, side.current * 3.2)
    camera.rotation.set(pitch - (1 - k) * 0.42 - look.current.y * 0.05, -look.current.x * 0.08, (1 - k) * 0.26)
    camera.fov = THREE.MathUtils.lerp(camera.fov, baseFov, Math.min(1, dt * 4))
    camera.updateProjectionMatrix()
  })
  return null
}
