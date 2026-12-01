import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'

function SceneObjects() {
  const group = useRef()

  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.22
      group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.08
    }
  })

  return (
    <group ref={group}>
      <mesh>
        <torusKnotGeometry args={[0.68, 0.2, 128, 20]} />
        <meshStandardMaterial color="#ffd447" metalness={0.55} roughness={0.2} />
      </mesh>
      <mesh position={[-1.05, 0.72, -0.5]} scale={0.16}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#c4b5fd" emissive="#6d28d9" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[1.12, -0.65, -0.3]} scale={0.12}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#a7f3d0" emissive="#059669" emissiveIntensity={0.35} />
      </mesh>
    </group>
  )
}

function ScenePreview() {
  return (
    <div
      role="img"
      aria-label="Interactive WebGL preview. Drag to rotate the 3D scene."
      className="relative h-64 overflow-hidden rounded-3xl border border-[#ffd447]/15 bg-slate-950 sm:h-80 lg:h-[22rem]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(255,212,71,0.16),transparent_58%)]" />
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 4], fov: 42 }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={0.75} />
        <directionalLight position={[3, 4, 5]} intensity={2.2} />
        <pointLight position={[-3, -2, 2]} color="#f59e0b" intensity={16} />
        <SceneObjects />
        <OrbitControls
          enableDamping
          enablePan={false}
          enableZoom={false}
          autoRotate
          autoRotateSpeed={0.7}
        />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-slate-950/85 to-transparent px-5 pb-4 pt-12">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffe58a]">
          WebGL preview
        </span>
        <span className="text-xs text-slate-400">Drag to explore</span>
      </div>
    </div>
  )
}

export default ScenePreview
