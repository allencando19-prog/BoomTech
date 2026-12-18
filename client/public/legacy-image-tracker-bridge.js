/* global ARCamera, ImageTracker */
// Connects WebGL templates that expose ARCamera and ImageTracker classes.
if (typeof ARCamera === 'function' && typeof ImageTracker === 'function') {
  let camera
  let video
  let started = false
  let starting

  window.BoomTechImageTracker = {
    async prepare({ canvas, videoCanvas, cameraVideo }) {
      video = cameraVideo
      window.unityFacingMode = 'environment'
      window.WEBCAM_SETTINGS = { video: { facingMode: 'environment' }, audio: false }
      window.webcamStream = video.srcObject
      window.ITRACKER_GLOBALS = { INTERNAL_SMOOTHFACTOR_POS: 0.075 }

      if (window.cv && typeof window.cv.then === 'function') window.cv = await window.cv
      if (window.cv && !window.cv.Mat) {
        await new Promise((resolve) => { window.cv.onRuntimeInitialized = resolve })
      }

      camera = window.arCamera = new ARCamera(canvas, videoCanvas)
      window.iTracker = new ImageTracker(camera)
      await window.iTracker.initialize()
      window.iTracker.WEBCAM_NAME = video.srcObject?.getVideoTracks()[0]?.label || 'Camera'

      window.RequestWebcam = () => { window.webcamStream = video.srcObject }
      window.StartWebcam = () => {
        if (started) return Promise.resolve()
        if (starting) return starting
        starting = (async () => {
          while (!window.unityInstance) await new Promise((resolve) => setTimeout(resolve, 50))
          try {
            await camera.startWebcam(video)
            started = true
            window.unityInstance.SendMessage('ARCamera', 'OnStartWebcamSuccess')
          } catch (error) {
            started = false
            window.unityInstance.SendMessage('ARCamera', 'OnStartWebcamFail')
            if (error instanceof TypeError && error.message.includes('_malloc')) {
              throw new Error('This game build could not connect to the camera. Please contact the site administrator.')
            }
            throw error
          } finally {
            starting = null
          }
        })()
        // Unity may call this before start() and ignore the returned promise.
        // Keep the original rejection available to the viewer's startup handler.
        starting.catch(() => {})
        return starting
      }
      window.getVideoCanvasFrame = () => {
        window.unityInstance?.SendMessage('UIManager', 'ApplyDataEnvi', videoCanvas.toDataURL())
      }
    },
    async start({ unityInstance }) {
      // Older camera plugins call Module._malloc when reading video dimensions.
      const module = unityInstance.Module
      if (module && typeof module._malloc !== 'function') {
        const malloc = [module.asm?.malloc, module.asm?._malloc, module.malloc].find(fn => typeof fn === 'function')
        if (malloc) module._malloc = malloc
      }
      const sendMessage = unityInstance.SendMessage
      if (sendMessage) {
        unityInstance.SendMessage = function (...args) {
          if (args[1] === 'OnTrackingFound') window.dispatchEvent(new Event('boomtech:target-found'))
          return sendMessage.apply(this, args)
        }
      }
      window.unityInstance = unityInstance
      try {
        await window.StartWebcam()
      } catch (error) {
        if (sendMessage) unityInstance.SendMessage = sendMessage
        camera?.stopWebcam()
        window.unityInstance = null
        throw error
      }
      return () => {
        if (sendMessage) unityInstance.SendMessage = sendMessage
        camera?.stopWebcam()
        started = false
        window.unityInstance = null
      }
    },
  }
}
