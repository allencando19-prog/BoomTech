import { useCallback, useEffect, useRef, useState } from 'react'
import UnityPlayer from '../components/UnityPlayer.jsx'
import { resolveAssetUrl } from '../services/content.js'

function loadScript(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = resolveAssetUrl(url)
    script.async = false
    script.onload = () => resolve(script)
    script.onerror = () => {
      script.remove()
      reject(new Error('A tracker script could not be loaded.'))
    }
    document.body.appendChild(script)
  })
}

function ImageTracker({ game, theme }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const trackerRef = useRef(null)
  const [cameraState, setCameraState] = useState('idle')
  const [scriptsReady, setScriptsReady] = useState(false)
  const [unityInstance, setUnityInstance] = useState(null)
  const [message, setMessage] = useState('Start the camera to scan an image target.')
  const [error, setError] = useState('')
  const assets = game.assets || {}
  const missingScripts = !assets.arCameraUrl || !assets.trackerUrl || !assets.opencvUrl
  const onUnityReady = useCallback((instance) => setUnityInstance(instance), [])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  async function startCamera() {
    if (cameraState !== 'idle') return
    setCameraState('starting')
    setError('')
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires HTTPS or localhost.')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment' } })
      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setCameraState('ready')
      setMessage('Loading image tracker scripts...')
    } catch (cameraError) {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setCameraState('idle')
      setError(cameraError?.message || 'The camera could not be started.')
    }
  }

  useEffect(() => {
    if (cameraState !== 'ready' || missingScripts) return undefined
    let active = true
    const loaded = []

    async function prepareScripts() {
      try {
        delete window.BoomTechImageTracker
        for (const url of [assets.opencvUrl, assets.arCameraUrl, assets.trackerUrl]) {
          const script = await loadScript(url)
          loaded.push(script)
          if (!active) {
            script.remove()
            return
          }
        }
        if (active) {
          setScriptsReady(true)
          setMessage('Waiting for the game to finish loading...')
        }
      } catch (scriptError) {
        if (active) setError(scriptError.message)
      }
    }

    prepareScripts()
    return () => {
      active = false
      loaded.forEach((script) => script.remove())
    }
  }, [assets.arCameraUrl, assets.opencvUrl, assets.trackerUrl, cameraState, missingScripts])

  useEffect(() => {
    if (!scriptsReady || !unityInstance || !videoRef.current) return undefined
    let active = true
    const start = window.BoomTechImageTracker?.start
    if (typeof start !== 'function') {
      Promise.resolve().then(() => {
        if (active) setError('The Image Tracker script must provide BoomTechImageTracker.start to connect the camera and game.')
      })
      return () => { active = false }
    }

    Promise.resolve()
      .then(() => start({ video: videoRef.current, unityInstance, game }))
      .then((cleanup) => {
        if (typeof cleanup === 'function') trackerRef.current = cleanup
        else if (typeof window.BoomTechImageTracker?.stop === 'function') trackerRef.current = () => window.BoomTechImageTracker.stop()
        if (active) setMessage('Image tracker is ready. Point the camera at the target image.')
        else trackerRef.current?.()
      })
      .catch((trackerError) => {
        if (active) setError(trackerError?.message || 'The image tracker could not start.')
      })

    return () => {
      active = false
      trackerRef.current?.()
      trackerRef.current = null
    }
  }, [game, scriptsReady, unityInstance])

  return (
    <main data-theme={theme} className="dashboard-page min-h-screen bg-[#111216] px-5 py-5 text-slate-100 sm:px-8">
      <header className="mx-auto flex max-w-7xl items-center justify-between border-b border-white/10 pb-5">
        <a className="text-sm font-bold tracking-[0.14em]" href="/"><span className="text-[#ffd447]">BOOM</span><span className="text-white">TECH</span></a>
        <a className="text-sm text-slate-400 hover:text-[#ffe58a]" href="/">Back to collections</a>
      </header>
      <section className="mx-auto max-w-7xl py-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Image Tracker · Unity WebGL</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">{game.title}</h1>
        {game.description && <p className="mt-2 max-w-3xl text-slate-400">{game.description}</p>}
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div className="relative flex min-h-[26rem] flex-col overflow-hidden rounded-2xl border border-white/10 bg-black">
            <video aria-label="Image tracker camera" autoPlay className={`absolute inset-0 h-full w-full object-cover ${cameraState === 'ready' ? '' : 'hidden'}`} muted playsInline ref={videoRef} />
            {cameraState !== 'ready' && <div className="relative z-10 grid flex-1 place-items-center p-6 text-center text-slate-400">Camera preview</div>}
            <div className="relative z-10 mt-auto bg-black/70 p-4">
              {cameraState === 'idle' && <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-[#ffe174] disabled:opacity-50" disabled={missingScripts} onClick={startCamera} type="button">Start camera</button>}
              {cameraState === 'starting' && <p className="text-sm text-slate-200">Starting camera...</p>}
              {cameraState === 'ready' && <p className="text-sm text-slate-200">Camera is on</p>}
            </div>
          </div>
          <div className="h-[26rem] overflow-hidden rounded-2xl border border-white/10 bg-black lg:h-[70vh]">
            <UnityPlayer build={game.activeBuild} game={game} onReady={onUnityReady} />
          </div>
        </div>
        {missingScripts && <p className="mt-4 text-sm text-amber-200">This game needs AR Camera, Image Tracker, and OpenCV JavaScript files in Game Management before tracking can start.</p>}
        {!missingScripts && <p aria-live="polite" className="mt-4 text-sm text-slate-400">{message}</p>}
        {error && <p className="mt-2 text-sm text-rose-300" role="alert">{error}</p>}
      </section>
    </main>
  )
}

export default ImageTracker
