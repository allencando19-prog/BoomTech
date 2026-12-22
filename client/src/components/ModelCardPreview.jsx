import { Component, Suspense, useLayoutEffect, useMemo } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Box3, Vector3 } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { resolveAssetUrl } from '../services/content.js'

class PreviewErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

function PreviewModel({ url }) {
  const { scene } = useGLTF(url)
  const object = useMemo(() => clone(scene), [scene])
  const box = useMemo(() => new Box3().setFromObject(object), [object])
  const center = useMemo(() => box.getCenter(new Vector3()), [box])
  const dimensions = useMemo(() => box.getSize(new Vector3()), [box])
  const { camera, invalidate, size } = useThree()

  useLayoutEffect(() => {
    const verticalFov = camera.fov * Math.PI / 180
    const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * size.width / size.height)
    const distance = Math.max(
      dimensions.y / (2 * Math.tan(verticalFov / 2)),
      dimensions.x / (2 * Math.tan(horizontalFov / 2)),
      1,
    ) * 1.5 + dimensions.z / 2
    camera.position.set(0, 0, distance)
    camera.lookAt(0, 0, 0)
    invalidate()
  }, [camera, dimensions, invalidate, size.width, size.height])

  return <group position={[-center.x, -center.y, -center.z]}><primitive object={object} /></group>
}

function ModelCardPreview({ url, backgroundColor = '#111216' }) {
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundColor }}>
    <PreviewErrorBoundary><Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 1.5]} frameloop="demand" gl={{ alpha: true }}>
      <hemisphereLight color="#ffffff" groundColor="#e2e2e2" intensity={1.8} />
      <ambientLight intensity={0.45} />
      <directionalLight intensity={0.9} position={[4, 7, 6]} />
      <Suspense fallback={null}><PreviewModel url={resolveAssetUrl(url)} /></Suspense>
    </Canvas></PreviewErrorBoundary>
  </div>
}

export default ModelCardPreview
