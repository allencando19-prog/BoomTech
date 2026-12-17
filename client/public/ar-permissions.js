// Unity WebGL builds may call this global before their instance is returned.
// The page requests camera access before loading Unity, so use that stream.
(() => {
  let unityInstance = null
  const pending = []

  window.BoomTechARPermissions = {
    setUnityInstance(instance) {
      unityInstance = instance
      window.unityInstance = instance
      if (!instance) {
        pending.length = 0
        return
      }
      for (const [object, method, result] of pending) instance.SendMessage(object, method, result)
      pending.length = 0
    },
  }

  window.RequestARPermissions = (object, method) => {
    const stream = document.getElementById('webcam-video')?.srcObject
    const allowed = Boolean(stream?.getVideoTracks().some((track) => track.readyState === 'live'))
    const result = allowed ? 'true' : 'false'
    if (unityInstance) unityInstance.SendMessage(object, method, result)
    else pending.push([object, method, result])
    return allowed
  }
})()
