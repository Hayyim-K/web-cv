import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { chevronTexture, cloudTexture, curtainTexture, decorTexture, radialTexture } from './textures'
import { FALL_TOP } from '../state/intro'
import { useStore } from '../state/store'
import type { DecorId } from '../icons/icons'

export const BG = '#0b0b0b'

/** The fog changes after landing: thin and far during the fall, close and thick in limbo. */
export function Atmosphere() {
  const scene = useThree((s) => s.scene)
  const phase = useStore((s) => s.phase)
  useEffect(() => {
    scene.background = new THREE.Color(BG)
    scene.fog = phase === 'landed' ? new THREE.Fog(BG, 7, 33) : new THREE.Fog(BG, 24, 165)
  }, [scene, phase])
  return null
}

export function Floor() {
  const tex = useMemo(() => {
    const t = chevronTexture()
    t.repeat.set(70, 70)
    return t
  }, [])
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    tex.anisotropy = gl.capabilities.getMaxAnisotropy()
  }, [gl, tex])
  const pool = useMemo(() => radialTexture('rgba(255,255,255,0.5)', 'rgba(255,255,255,0)'), [])
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -40]} raycast={() => {}}>
        <planeGeometry args={[340, 340]} />
        <meshBasicMaterial map={tex} color="#8c8c8c" />
      </mesh>
      {/* a dim pool of light where the figures stand */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, -7.2]} raycast={() => {}}>
        <planeGeometry args={[20, 13]} />
        <meshBasicMaterial map={pool} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0.38} />
      </mesh>
    </group>
  )
}

/** Velvet curtain on the horizon, wrapped around the viewer. */
export function Curtain() {
  const tex = useMemo(() => {
    const t = curtainTexture()
    t.repeat.set(5, 1)
    return t
  }, [])
  return (
    <mesh position={[0, 11, 0]} raycast={() => {}}>
      <cylinderGeometry args={[32, 32, 26, 64, 1, true, Math.PI * 0.55, Math.PI * 0.9]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} color="#3a3a3a" fog={false} />
    </mesh>
  )
}

/** Clouds and odd objects you fall past. Hidden once you've landed. */
export function Sky() {
  const phase = useStore((s) => s.phase)
  const clouds = useMemo(() => {
    const texs = [1, 2, 3, 4].map((s) => cloudTexture(s * 7919))
    return Array.from({ length: 70 }, (_, i) => {
      const a = Math.random() * Math.PI * 2
      const r = 4 + Math.random() * 26
      return {
        key: i,
        tex: texs[i % texs.length],
        pos: [Math.cos(a) * r, 25 + Math.random() * (FALL_TOP - 50), -7 + Math.sin(a) * r] as [number, number, number],
        size: 14 + Math.random() * 30,
        opacity: 0.5 + Math.random() * 0.45,
      }
    })
  }, [])

  const decor = useRef<THREE.Group>(null)
  const items = useMemo(() => {
    const ids: DecorId[] = ['umbrella', 'watch', 'hat']
    return ids.map((id, i) => ({ id, y: 225 - i * 62, x: [-3.2, 3.6, -1.6][i], z: [-5, -9, -4][i], spin: [0.6, -0.4, 0.9][i], tex: decorTexture(id) }))
  }, [])
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([])
  useEffect(() => {
    items.forEach((it, i) =>
      void it.tex.then((t) => {
        const m = mats.current[i]
        if (m) {
          m.map = t
          m.needsUpdate = true
          m.visible = true
        }
      }),
    )
  }, [items])
  useFrame((state) => {
    if (!decor.current) return
    decor.current.children.forEach((c, i) => {
      c.rotation.z = state.clock.elapsedTime * items[i].spin
    })
  })

  if (phase === 'landed') return null
  return (
    <group>
      {clouds.map((c) => (
        <sprite key={c.key} position={c.pos} scale={[c.size, c.size, 1]} raycast={() => {}}>
          <spriteMaterial map={c.tex} transparent opacity={c.opacity} depthWrite={false} color="#bdbdbd" />
        </sprite>
      ))}
      <group ref={decor}>
        {items.map((it, i) => (
          <mesh key={it.id} position={[it.x, it.y, it.z]} rotation-x={-Math.PI / 2} raycast={() => {}}>
            <planeGeometry args={[2.6, 2.6]} />
            <meshBasicMaterial ref={(m) => void (mats.current[i] = m)} transparent alphaTest={0.03} side={THREE.DoubleSide} visible={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
