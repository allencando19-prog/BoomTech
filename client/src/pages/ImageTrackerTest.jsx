import ImageTracker from './ImageTracker.jsx'

const testGame = {
  title: 'Nido Image Tracking Demo',
  unityProductName: 'NidoImageTrackingDemo',
  slug: 'nido-image-tracker-test',
  viewerType: 'image',
  activeBuild: {
    loaderUrl: '/nido_demo_build/Build/Build.loader.js',
    dataUrl: '/nido_demo_build/Build/Build.data.br',
    frameworkUrl: '/nido_demo_build/Build/Build.framework.js.br',
    wasmUrl: '/nido_demo_build/Build/Build.wasm.br',
    streamingAssetsUrl: 'StreamingAssets',
    version: '0.1',
  },
  assets: {
    backgroundColor: '#1e1e1e',
    logoUrl: '/nido_demo_build/TemplateData/BoomTech_logo_2025.png',
    loadingText: 'Loading Nido image tracker…',
    barWidth: 318,
    barHeight: 8,
    barRadius: 10,
    emptyColor: '#d9d9d9',
    fillColor: '#57b8ff',
    opencvUrl: '/nido_demo_build/opencv.js',
    arCameraUrl: '/nido_demo_build/arcamera.js',
    trackerUrl: '/nido_demo_build/itracker.js',
    targetImageName: 'Nido demo targets',
    targetImages: [
      { name: 'bear', url: '/nido_demo_build/targets/bear.png' },
      { name: 'bfly', url: '/nido_demo_build/targets/bfly.png' },
      { name: 'flower', url: '/nido_demo_build/targets/flower.png' },
      { name: 'lady', url: '/nido_demo_build/targets/lady.png' },
      { name: 'reel', url: '/nido_demo_build/targets/reel.png' },
      { name: 'rmn', url: '/nido_demo_build/targets/rmn.png' },
      { name: 'Generic Marker 2', url: '/nido_demo_build/targets/Generic_Marker_2.jpg' },
    ],
  },
}

function ImageTrackerTest({ theme }) {
  return <ImageTracker game={testGame} theme={theme} recordPlays={false} />
}

export default ImageTrackerTest
