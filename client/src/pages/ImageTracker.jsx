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

function ImageTracker({ game, preview = false, theme, trackerType = 'image' }) {
  const isWorld = trackerType === 'world'
  const trackerLabel = isWorld ? 'World tracker' : 'Image tracker'
  const bridgeName = isWorld ? 'BoomTechWorldTracker' : 'BoomTechImageTracker'
  const videoRef = useRef(null)
  const videoCanvasRef = useRef(null)
  const streamRef = useRef(null)
  const trackerRef = useRef(null)
  const [cameraState, setCameraState] = useState('idle')
  const [scriptsReady, setScriptsReady] = useState(false)
  const [legacyTracker, setLegacyTracker] = useState(false)
  const [unityInstance, setUnityInstance] = useState(null)
  const [targetFound, setTargetFound] = useState(false)
  const [message, setMessage] = useState(preview ? 'Preview the camera and page layout before uploading game files.' : 'Start the camera to scan an image target.')
  const [error, setError] = useState('')
  const [cameraDenied, setCameraDenied] = useState(false)
  const assets = game.assets || {}
  const missingScripts = !assets.arCameraUrl || !assets.trackerUrl || !assets.opencvUrl
  const targetImageUrl = game.slug === 'selecta' && !assets.targetImageName
    ? '/targets/selecta.jpg'
    : assets.targetImageUrl || (game.slug === 'selecta' ? '/targets/selecta.jpg' : '')
  const targetImages = assets.targetImages?.length
    ? assets.targetImages
    : targetImageUrl ? [{ name: assets.targetImageName || game.title, url: targetImageUrl }] : []
  const showTargetGuide = !isWorld && !preview && Boolean(assets.targetImageName) && targetImages.length === 1 && Boolean(unityInstance) && !targetFound
  const onUnityReady = useCallback((instance) => setUnityInstance(instance), [])
  const prepareTracker = useCallback((canvas) => window[bridgeName]?.prepare?.({ canvas, videoCanvas: videoCanvasRef.current, cameraVideo: videoRef.current, opencvUrl: resolveAssetUrl(assets.opencvUrl) }), [assets.opencvUrl, bridgeName])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  async function allowCamera() {
    if (cameraState !== 'idle') return
    setCameraState('requesting')
    setError('')
    setCameraDenied(false)
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires HTTPS or localhost.')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment' } })
      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setCameraState('granted')
    } catch (cameraError) {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setCameraState('idle')
      const denied = cameraError?.name === 'NotAllowedError' || cameraError?.name === 'PermissionDeniedError'
      setCameraDenied(denied)
      setError(denied
        ? 'Camera access was blocked. Allow it in your browser settings, then try again.'
        : cameraError?.name === 'NotFoundError'
          ? 'We couldn’t find a camera on this device. Connect one and try again.'
          : cameraError?.message || 'We couldn’t start your camera. Please try again.')
    }
  }

  async function startExperience() {
    if (cameraState !== 'granted') return
    if (isWorld && !preview && typeof window.DeviceOrientationEvent?.requestPermission === 'function') {
      try {
        if (await window.DeviceOrientationEvent.requestPermission() !== 'granted') {
          setError('Motion access was blocked. Allow motion and orientation in your browser settings, then try again.')
          return
        }
      } catch {
        setError('Motion access could not be started. Check your browser settings, then try again.')
        return
      }
    }
    setError('')
    setCameraState('ready')
    setMessage(preview
      ? 'Camera preview is on. Tracking is disabled in this preview.'
      : missingScripts
        ? `Camera is on. Add the tracker scripts to enable ${isWorld ? 'world tracking' : 'image detection'}.`
        : `Loading ${trackerLabel.toLowerCase()} scripts...`)
  }

  useEffect(() => {
    if (preview || cameraState !== 'ready' || missingScripts) return undefined
    let active = true
    const loaded = []

    async function prepareScripts() {
      try {
        delete window[bridgeName]
        let usingLegacy = false
        const scriptUrls = isWorld ? [assets.arCameraUrl, assets.trackerUrl] : [assets.opencvUrl, assets.arCameraUrl, assets.trackerUrl]
        for (const url of scriptUrls) {
          const script = await loadScript(url)
          loaded.push(script)
          if (!active) {
            script.remove()
            return
          }
        }
        if (typeof window[bridgeName]?.start !== 'function') {
          loaded.push(await loadScript(isWorld ? '/legacy-world-tracker-bridge.js' : '/legacy-image-tracker-bridge.js'))
          usingLegacy = true
        }
        if (typeof window[bridgeName]?.start !== 'function') {
          throw new Error(`This game is missing its ${trackerLabel.toLowerCase()} setup. Please contact the site administrator.`)
        }
        if (active) {
          setLegacyTracker(usingLegacy)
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
  }, [assets.arCameraUrl, assets.opencvUrl, assets.trackerUrl, bridgeName, cameraState, isWorld, missingScripts, preview, trackerLabel])

  useEffect(() => {
    const onTargetFound = () => setTargetFound(true)
    window.addEventListener('boomtech:target-found', onTargetFound)
    return () => window.removeEventListener('boomtech:target-found', onTargetFound)
  }, [])

  useEffect(() => {
    if (preview || !scriptsReady || !unityInstance || !videoRef.current) return undefined
    let active = true
    const start = window[bridgeName]?.start
    if (typeof start !== 'function') {
      Promise.resolve().then(() => {
        if (active) setError(`The ${trackerLabel} script must provide ${bridgeName}.start to connect the camera and game.`)
      })
      return () => { active = false }
    }

    Promise.resolve()
      .then(() => start({ video: videoRef.current, unityInstance, game }))
      .then((cleanup) => {
        if (typeof cleanup === 'function') trackerRef.current = cleanup
        else if (typeof window[bridgeName]?.stop === 'function') trackerRef.current = () => window[bridgeName].stop()
        if (active) setMessage(isWorld ? 'World tracker is ready. Move your phone to explore.' : 'Image tracker is ready. Point the camera at the target image.')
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
  }, [bridgeName, game, isWorld, preview, scriptsReady, trackerLabel, unityInstance])

  return (
    <main data-theme={theme} className="image-tracker-page fixed inset-0 overflow-hidden bg-[#111216] text-white">
      {!isWorld && targetImages.map((target) => <imagetarget hidden id={target.name} key={target.url} src={resolveAssetUrl(target.url)} />)}
      <video aria-label={`${trackerLabel} camera`} autoPlay className={`pointer-events-none absolute inset-0 ${showTargetGuide ? 'z-10 h-full w-full object-cover' : cameraState === 'ready' && !legacyTracker ? 'h-full w-full object-cover' : 'size-px opacity-0'}`} id="webcam-video" muted playsInline ref={videoRef} />
      {!preview && legacyTracker && <canvas className="absolute inset-0 h-full w-full object-cover" id="video-canvas" ref={videoCanvasRef} />}
      {!preview && cameraState === 'ready' && scriptsReady && <div className="absolute inset-0">
        <UnityPlayer build={game.activeBuild} game={game} onBeforeLoad={prepareTracker} onReady={onUnityReady} transparent />
      </div>}
      {showTargetGuide && <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 px-6 pb-20 pt-28 text-center">
        <img alt={`Image to scan for ${game.title}`} className="max-h-[40vh] max-w-full rounded-xl object-contain opacity-60 mix-blend-multiply" src={resolveAssetUrl(targetImages[0].url)} />
        <p className="rounded-lg bg-black/65 px-4 py-2 text-lg font-semibold text-white">Point your camera at this image</p>
      </div>}

      <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 bg-black/55 px-5 py-5 sm:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffd447]">BoomTech · {trackerLabel}{preview ? ' · Preview' : ''}</p>
          <h1 className="mt-1 text-lg font-semibold text-white">{game.title}</h1>
        </div>
        <a className="tracker-back-link rounded-lg border border-white/20 bg-black/40 px-3 py-2 text-sm text-white" href={preview ? '/admin/game-management' : '/'}>{preview ? 'Back to games' : 'Back to collections'}</a>
      </header>

      {cameraState !== 'ready' && <div className="absolute inset-0 z-10 grid place-items-center bg-[#111216] px-5">
        <div className="w-full max-w-lg text-center">
          <div className="mx-auto mb-6 grid size-14 place-items-center rounded-2xl bg-[#ffd447]/10 text-2xl text-[#ffd447]" aria-hidden="true">◎</div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ffd447]">{preview ? 'Admin preview' : trackerLabel}</p>
          <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">{cameraState === 'granted' ? 'Ready to begin' : cameraDenied ? 'Let’s get your camera working' : 'Camera access needed'}</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-300">{cameraState === 'granted' ? isWorld ? 'Your camera is ready. Start the experience to enable motion tracking and view it full screen.' : 'Your camera is ready. Start the experience to view it full screen.' : cameraDenied ? `This experience needs your camera to ${isWorld ? 'track the world around you' : 'find the image target'}. Check the camera icon beside the address bar to allow access.` : `This experience uses your device camera${isWorld ? ' and motion sensors' : ''} to ${isWorld ? 'place content in the world around you' : 'recognize an image target'}. Your browser will ask for permission.`}</p>
          {cameraState === 'granted' ? (
            <button className="mt-7 w-full max-w-xs rounded-xl bg-[#ffd447] px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174]" onClick={startExperience} type="button">Start experience</button>
          ) : (
            <button className="mt-7 w-full max-w-xs rounded-xl bg-[#ffd447] px-6 py-3.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174] disabled:opacity-60" disabled={cameraState === 'requesting'} onClick={allowCamera} type="button">{cameraState === 'requesting' ? 'Waiting for permission...' : cameraDenied ? 'Try camera again' : 'Allow access'}</button>
          )}
          {error && <p className="mt-4 text-sm text-rose-300" role="alert">{error}</p>}
          {preview && <p className="mt-5 text-xs text-slate-400">Preview mode shows the camera without loading Unity or tracker scripts.</p>}
        </div>
      </div>}

      {cameraState === 'ready' && <div className="absolute inset-x-0 bottom-0 z-20 bg-black/55 px-5 py-4 sm:px-8">
        <p aria-live="polite" className="inline-block rounded-lg bg-black/55 px-3 py-2 text-sm text-white">{message}</p>
        {!preview && missingScripts && <p className="mt-2 max-w-xl rounded-lg bg-black/65 px-3 py-2 text-sm text-amber-200">Tracking needs the AR Camera, {isWorld ? 'World' : 'Image'} Tracker, and OpenCV scripts in Game Management.</p>}
        {error && <p className="mt-2 max-w-xl rounded-lg bg-black/65 px-3 py-2 text-sm text-rose-300" role="alert">{error}</p>}
      </div>}
    </main>
  )
}

export default ImageTracker
