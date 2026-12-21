import { useEffect, useRef } from 'react'
import { resolveAssetUrl } from '../services/content.js'

function GameThumbnail({ url, file, title, className = '', preview = false }) {
  const mediaRef = useRef(null)
  useEffect(() => {
    if (!file) return undefined
    const objectUrl = URL.createObjectURL(file)
    mediaRef.current.src = objectUrl
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])
  const src = file ? undefined : resolveAssetUrl(url || '')
  if (!file && !url) return null
  const video = /\.(mp4|webm)(?:[?#]|$)/i.test(file?.name || url || '')
  return video
    ? <video aria-label={title} autoPlay={!preview} className={className} controls={preview} loop muted playsInline preload="metadata" ref={mediaRef} src={src} />
    : <img alt={title} className={className} loading="lazy" ref={mediaRef} src={src} />
}

export default GameThumbnail
