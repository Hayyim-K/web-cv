import { Canvas, useFrame } from '@react-three/fiber'
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei'
import { useState } from 'react'
import { Atmosphere, Curtain, Floor, Sky } from './World'
import { CameraRig } from './CameraRig'
import { Entities } from './Entities'
import { stepScroll } from '../state/input'
import { useStore } from '../state/store'

function ScrollDriver() {
  useFrame((_, dt) => stepScroll(Math.min(dt, 0.1)))
  return null
}

export default function Limbo() {
  const [dpr, setDpr] = useState(1.75)
  return (
    <Canvas
      className="limbo-canvas"
      flat
      dpr={[1, dpr]}
      camera={{ fov: 62, near: 0.05, far: 600, position: [0, 300, -6.4] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => useStore.getState().setHover(null)}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(1.75)} />
      <AdaptiveDpr pixelated={false} />
      <Atmosphere />
      <CameraRig />
      <ScrollDriver />
      <Floor />
      <Curtain />
      <Sky />
      <Entities />
    </Canvas>
  )
}
