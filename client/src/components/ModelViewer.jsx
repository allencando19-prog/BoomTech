import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls, useAnimations, useGLTF } from '@react-three/drei'
import { Box3, Vector3 } from 'three'
import { recordPlay, resolveAssetUrl } from '../services/content.js'

class ModelErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  render() {
    return this.state.failed
      ? <div className="absolute inset-0 grid place-items-center px-5 text-center text-rose-200">The 3D model could not be loaded.</div>
      : this.props.children
  }
}

function FitCamera({ dimensions }) {
  const { camera, controls, size } = useThree()

  useLayoutEffect(() => {
    const verticalFov = camera.fov * Math.PI / 180
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * size.width / size.height)
    const distance = Math.max(
      dimensions.y / (2 * Math.tan(verticalFov / 2)),
      dimensions.x / (2 * Math.tan(horizontalFov / 2)),
      1,
    ) * 1.55 + dimensions.z / 2
    camera.position.set(0, 0, distance)
    camera.lookAt(0, 0, 0)
    controls?.target.set(0, 0, 0)
    controls?.update()
  }, [camera, controls, dimensions, size.width, size.height])

  return null
}

function Model({ game, url }) {
  const { scene, animations } = useGLTF(url)
  const { actions } = useAnimations(animations, scene)
  const bounds = useMemo(() => new Box3().setFromObject(scene), [scene])
  const center = useMemo(() => bounds.getCenter(new Vector3()), [bounds])
  const dimensions = useMemo(() => bounds.getSize(new Vector3()), [bounds])
  const recorded = useRef(false)

  useEffect(() => {
    if (!recorded.current) {
      recorded.current = true
      recordPlay(game._id).catch((error) => console.error('Play recording failed:', error))
    }
  }, [game._id])

  useEffect(() => {
    const action = Object.values(actions)[0]
    action?.play()
    return () => action?.stop()
  }, [actions])

  return <>
    <FitCamera dimensions={dimensions} />
    <group position={[-center.x, -center.y, -center.z]}><primitive object={scene} /></group>
  </>
}

function ModelShadow({ url }) {
  const { scene } = useGLTF(url)
  const size = useMemo(() => new Box3().setFromObject(scene).getSize(new Vector3()), [scene])

  return <ContactShadows position={[0, -size.y / 2 - 0.02, 0]} opacity={0.38} scale={Math.max(size.x * 2, size.z * 2, size.y * 0.65, 1)} blur={2.8} far={Math.max(size.y, 1)} frames={1} color="#202024" />
}

function ModelViewer({ game, theme }) {
  const url = resolveAssetUrl(game.activeBuild.modelUrl)
  const backgroundColor = game.assets?.modelBackgroundColor || '#111216'
  const channels = backgroundColor.match(/[0-9a-f]{2}/gi)?.map((part) => parseInt(part, 16) / 255) || [1, 1, 1]
  const lightBackground = channels.reduce((sum, channel, index) => sum + (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][index], 0) > 0.55
  const audioRef = useRef(null)
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    if (game.activeBuild.oggUrl) audioRef.current?.play().catch(() => {})
  }, [game.activeBuild.oggUrl])

  function toggleSound() {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = !muted
    if (audio.paused) audio.play().catch(() => {})
    setMuted(!muted)
  }

  return (
    <main data-theme={theme} className={`relative h-dvh overflow-hidden ${lightBackground ? 'text-black' : 'text-white'}`} style={{ backgroundColor }}>
      <div className="absolute inset-0">
        <ModelErrorBoundary><Canvas camera={{ position: [0, 0, 5], fov: 45 }}>
          <color attach="background" args={[backgroundColor]} />
          <ambientLight intensity={1.5} />
          <directionalLight intensity={1.5} position={[5, 8, 5]} />
          <directionalLight intensity={1.25} position={[0, 3, 8]} />
          <directionalLight intensity={1.25} position={[0, 3, -8]} />
          <directionalLight intensity={0.65} position={[-5, 2, -5]} />
          <Suspense fallback={null}>
            <Model game={game} url={url} />
            <ModelShadow url={url} />
          </Suspense>
          <OrbitControls makeDefault enableDamping target={[0, 0, 0]} />
        </Canvas></ModelErrorBoundary>
      </div>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-4 sm:px-8">
        <a className="pointer-events-auto text-sm font-bold tracking-[0.14em]" href="/"><span className={lightBackground ? 'text-black' : 'text-[#ffd447]'}>BOOM</span>TECH</a>
        <span className={`text-xs uppercase tracking-[0.16em] ${lightBackground ? 'text-black' : 'text-white/70'}`}>3D asset</span>
      </header>
      <p className="pointer-events-none absolute inset-x-16 top-16 z-10 flex flex-wrap items-center justify-center gap-2 text-center text-lg font-bold sm:text-2xl">
        <span>Tap the</span>
        <svg aria-hidden="true" className="size-9 shrink-0 sm:size-11" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" viewBox="0 0 48 48">
          <path d="M5 16V6h10m18 0h10v10M5 32v10h10m18 0h10V32" stroke="currentColor" />
          <path d="m24 13 10 6v11l-10 6-10-6V19l10-6Zm-10 6 10 6 10-6M24 25v11" stroke="currentColor" />
        </svg>
        <span>to try it out!</span>
      </p>
      {game.activeBuild.oggUrl && <button aria-label={muted ? 'Unmute audio' : 'Mute audio'} aria-pressed={!muted} className="absolute right-5 top-[4.5rem] z-10 grid size-10 place-items-center rounded-lg border border-white/15 bg-[#111216]/70 text-slate-200 backdrop-blur-sm hover:border-[#ffd447]/50 hover:text-[#ffe58a] sm:right-8" onClick={toggleSound} title={muted ? 'Unmute audio' : 'Mute audio'} type="button">
            <svg aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" className="size-5">
              <path d="M4 9v6h4l5 4V5L8 9H4Z" />
              {muted ? <path d="m17 9 4 6m0-6-4 6" /> : <><path d="M16 9a4 4 0 0 1 0 6" /><path d="M19 6a8 8 0 0 1 0 12" /></>}
            </svg>
          </button>}
      {game.activeBuild.oggUrl && <audio ref={audioRef} autoPlay loop muted={muted} preload="auto" src={resolveAssetUrl(game.activeBuild.oggUrl)} />}
      <div className={`pointer-events-none absolute bottom-0 left-0 right-0 z-10 bg-gradient-to-t to-transparent px-5 pb-5 pt-14 sm:px-8 ${lightBackground ? 'from-black/10' : 'from-[#111216]/55'}`}>
        <h1 className="text-xl font-semibold">{game.title}</h1>
        {game.description && <p className={`mt-1 text-sm ${lightBackground ? 'text-black' : 'text-slate-300'}`}>{game.description}</p>}
      </div>
    </main>
  )
}

export default ModelViewer
