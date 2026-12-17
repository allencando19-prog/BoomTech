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

function ImageTracker({ game, preview = false, theme, trackerType = 'image', recordPlays = true }) {
  const isWorld = trackerType === 'world'
  const trackerLabel = isWorld ? 'World tracker' : 'Image tracker'
  const bridgeName = isWorld ? 'BoomTechWorldTracker' : 'BoomTechImageTracker'
  const videoRef = useRef(null)
  const videoCanvasRef = useRef(null)
  const streamRef = useRef(null)
  const trackerRef = useRef(null)
  const unityInstanceRef = useRef(null)
  const pendingPermissionCallbacks = useRef([])
  const permissionHandlerRef = useRef(null)
  const [cameraState, setCameraState] = useState('idle')
  const [scriptsReady, setScriptsReady] = useState(false)
  const [legacyTracker, setLegacyTracker] = useState(false)
  const [unityInstance, setUnityInstance] = useState(null)
  const [targetFound, setTargetFound] = useState(false)
  const [error, setError] = useState('')
  const [cameraDenied, setCameraDenied] = useState(false)
  const assets = game.assets || {}
  const trackerScripts = !isWorld && assets.trackerPackage === 'nido'
    ? { arCameraUrl: '/nido_demo_build/arcamera.js', trackerUrl: '/nido_demo_build/itracker.js', opencvUrl: '/nido_demo_build/opencv.js' }
    : assets
  const missingScripts = !trackerScripts.arCameraUrl || !trackerScripts.trackerUrl || !trackerScripts.opencvUrl
  const targetImageUrl = game.slug === 'selecta' && !assets.targetImageName
    ? '/targets/selecta.jpg'
    : assets.targetImageUrl || (game.slug === 'selecta' ? '/targets/selecta.jpg' : '')
  const targetImages = assets.targetImages?.length
    ? assets.targetImages
    : targetImageUrl ? [{ name: assets.targetImageName || game.title, url: targetImageUrl }] : []
  const missingTarget = !isWorld && targetImages.length === 0
  const showCameraVideo = cameraState === 'ready' && (preview || (!legacyTracker && Boolean(unityInstance)))
  const showCameraCanvas = cameraState === 'ready' && Boolean(unityInstance)
  const onUnityReady = useCallback((instance) => {
    unityInstanceRef.current = instance
    setUnityInstance(instance)
    if (instance) {
      pendingPermissionCallbacks.current.forEach(([object, method, result]) => instance.SendMessage(object, method, result))
      pendingPermissionCallbacks.current = []
    }
  }, [])
  const prepareTracker = useCallback(async (canvas) => {
    await window[bridgeName]?.prepare?.({ canvas, videoCanvas: videoCanvasRef.current, cameraVideo: videoRef.current, opencvUrl: resolveAssetUrl(trackerScripts.opencvUrl) })

    // Some Unity world-tracker builds call this global from their WebGL plugin.
    // The page has already requested camera access before the Unity build starts.
    if (isWorld && typeof window.RequestARPermissions !== 'function') {
      const handler = (object, method) => {
        const allowed = Boolean(streamRef.current?.getVideoTracks().some((track) => track.readyState === 'live'))
        const result = allowed ? 'true' : 'false'
        if (unityInstanceRef.current) unityInstanceRef.current.SendMessage(object, method, result)
        else pendingPermissionCallbacks.current.push([object, method, result])
        return allowed
      }
      window.RequestARPermissions = handler
      permissionHandlerRef.current = handler
    }
  }, [trackerScripts.opencvUrl, bridgeName, isWorld])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    if (window.RequestARPermissions === permissionHandlerRef.current) delete window.RequestARPermissions
    pendingPermissionCallbacks.current = []
  }, [])

  async function allowCamera() {
    if (cameraState !== 'idle') return
    setCameraState('requesting')
    setError('')
    setCameraDenied(false)
    try {
      if (isWorld && !preview && typeof window.DeviceOrientationEvent?.requestPermission === 'function') {
        const permission = await window.DeviceOrientationEvent.requestPermission()
        if (permission !== 'granted') throw new Error('Motion access was blocked. Allow motion and orientation in your browser settings, then try again.')
      }
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera access requires HTTPS or localhost.')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment' } })
      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()
      setCameraState('ready')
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

  useEffect(() => {
    if (preview || cameraState !== 'ready' || missingScripts || missingTarget) return undefined
    let active = true
    const loaded = []

    async function prepareScripts() {
      try {
        delete window[bridgeName]
        let usingLegacy = false
        const scriptUrls = isWorld ? [trackerScripts.arCameraUrl, trackerScripts.trackerUrl] : [trackerScripts.opencvUrl, trackerScripts.arCameraUrl, trackerScripts.trackerUrl]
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
  }, [trackerScripts.arCameraUrl, trackerScripts.opencvUrl, trackerScripts.trackerUrl, bridgeName, cameraState, isWorld, missingScripts, missingTarget, preview, trackerLabel])

  useEffect(() => {
    const onTargetFound = () => {
      setTargetFound(true)
    }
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
        if (!active) trackerRef.current?.()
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
      <video aria-label={`${trackerLabel} camera`} autoPlay className={`pointer-events-none absolute inset-0 ${showCameraVideo ? 'h-full w-full object-cover' : 'size-px opacity-0'}`} id="webcam-video" muted playsInline ref={videoRef} />
      {!preview && legacyTracker && <canvas className={`pointer-events-none absolute inset-0 ${showCameraCanvas ? 'h-full w-full object-cover' : 'size-px opacity-0'}`} id="video-canvas" ref={videoCanvasRef} />}
      {!preview && cameraState === 'ready' && scriptsReady && <div className="absolute inset-0">
        <UnityPlayer build={game.activeBuild} game={game} onBeforeLoad={prepareTracker} onReady={onUnityReady} recordPlayOnLoad={recordPlays} transparent />
      </div>}
      {preview && <a className="absolute right-4 top-4 z-20 rounded-lg border border-white/20 bg-black/60 px-3 py-2 text-sm text-white" href="/admin/game-management">Back to games</a>}

      {cameraState !== 'ready' && <div className="absolute inset-0 z-10 grid place-items-center bg-[#1e1e1e] px-5">
        <div className="w-full max-w-lg text-center">
          <p className="mx-auto max-w-sm text-lg font-bold leading-7 text-white">{missingTarget && !preview ? 'This game has no target image. Ask an administrator to upload one in Game Management.' : cameraDenied ? 'Camera access was blocked. Allow it in your browser settings, then try again.' : 'This AR experience requires access to your device’s camera.'}</p>
          {(!missingTarget || preview) && <button className="mt-7 w-full max-w-xs rounded-xl bg-gradient-to-r from-[#58b9fb] via-[#c66bdb] to-[#ffd05a] px-6 py-3.5 text-base font-extrabold uppercase text-white disabled:opacity-60" disabled={cameraState === 'requesting'} onClick={allowCamera} type="button">{cameraState === 'requesting' ? 'Waiting for permission...' : cameraDenied ? 'Try again' : 'Allow access'}</button>}
          {error && <p className="mt-4 text-sm text-rose-300" role="alert">{error}</p>}
        </div>
      </div>}

      {cameraState === 'ready' && !preview && (missingTarget || missingScripts || error) && <p className="absolute bottom-5 left-1/2 z-20 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-lg bg-black/80 px-4 py-3 text-center text-sm text-rose-200" role="alert">{missingTarget ? 'This game has no target image. Upload one in Game Management before scanning.' : error || `Tracking needs the AR Camera, ${isWorld ? 'World' : 'Image'} Tracker, and OpenCV scripts in Game Management.`}</p>}
    </main>
  )
}

export default ImageTracker
