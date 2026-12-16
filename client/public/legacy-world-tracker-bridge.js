/* global ARCamera, WorldTracker */
// Connects Unity WebGL templates that expose ARCamera and WorldTracker classes.
if (typeof ARCamera === 'function' && typeof WorldTracker === 'function') {
  let camera
  let video
  let started = false
  let starting

  window.BoomTechWorldTracker = {
    async prepare({ canvas, videoCanvas, cameraVideo, opencvUrl }) {
      video = cameraVideo
      window.unityFacingMode = 'environment'
      window.WEBCAM_SETTINGS = { video: { facingMode: 'environment' }, audio: false }
      window.webcamStream = video.srcObject

      if (window.cv && typeof window.cv.then === 'function') window.cv = await window.cv
      if (window.cv && !window.cv.Mat) {
        await new Promise((resolve) => { window.cv.onRuntimeInitialized = resolve })
      }

      camera = window.arCamera = new ARCamera(canvas, videoCanvas)
      window.wTracker = new WorldTracker(camera)
      await window.wTracker.initialize(opencvUrl)
      window.wTracker.WEBCAM_NAME = video.srcObject?.getVideoTracks()[0]?.label || 'Camera'

      window.RequestWebcam = () => { window.webcamStream = video.srcObject }
      window.StartWebcam = async () => {
        if (started) return
        if (starting) return starting
        starting = (async () => {
          while (!window.unityInstance) await new Promise((resolve) => setTimeout(resolve, 50))
          try {
            await camera.startWebcam(video)
            started = true
            window.unityInstance.SendMessage('ARCamera', 'OnStartWebcamSuccess')
          } catch (error) {
            window.unityInstance.SendMessage('ARCamera', 'OnStartWebcamFail')
            throw error
          } finally {
            starting = null
          }
        })()
        return starting
      }
      window.getVideoCanvasFrame = () => {
        window.unityInstance?.SendMessage('UIManager', 'ApplyDataEnvi', videoCanvas.toDataURL())
      }
    },
    async start({ unityInstance }) {
      const module = unityInstance.Module
      if (typeof module?._malloc !== 'function' && typeof module?.asm?.malloc === 'function') {
        module._malloc = module.asm.malloc
      }
      window.unityInstance = unityInstance
      try {
        await window.StartWebcam()
        await window.wTracker.startAngles()
        Promise.resolve().then(() => window.wTracker.startGPS?.()).catch(() => {})
      } catch (error) {
        camera?.stopWebcam()
        window.wTracker.stopAngles?.()
        started = false
        window.unityInstance = null
        throw error
      }
      return () => {
        camera?.stopWebcam()
        window.wTracker.stopAngles?.()
        window.wTracker.stopGPS?.()
        started = false
        window.unityInstance = null
      }
    },
  }
}
