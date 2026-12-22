import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Pagination from './Pagination.jsx'
import usePagination from './usePagination.js'
import { createGame, deleteGame, getAdminGames, getBuilds, resolveAssetUrl, updateGame } from '../../services/content.js'
import { EmptyState, Field, inputClass, Notice, panelClass, StatusBadge, UploadedFileStatus } from './AdminUi.jsx'
import GameQRCode from './GameQRCode.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import ManagementSelect from './ManagementSelect.jsx'
import GameThumbnail from '../GameThumbnail.jsx'
import GameTypeIcon from './GameTypeIcon.jsx'
import { formatDateTime } from '../../utils/dateTime.js'

const emptyForm = { title: '', description: '', viewerType: 'basic', mobileOnly: true, activeBuildId: '', status: 'draft' }
const emptyAssets = { backgroundColor: '#111216', modelBackgroundColor: '#111216', alignment: 'center', fillColor: '#60a5fa', fillColorSolid: '#ffd447', fillStyle: 'gradient', fillColorMid1: '#ed5b9c', fillColorMid2: '#ffd447', fillColorEnd: '#ffd05a', fillColorStopCount: 3, fillColorStopPositions: [0, 50, 100], emptyColor: '#333333', barWidth: 256, barHeight: 8, barRadius: 4, loadingText: '', targetImageName: '', trackerPackage: 'custom' }
const gradientStops = [
  ['fillColor', 'Gradient color 1'],
  ['fillColorMid1', 'Gradient color 2'],
  ['fillColorMid2', 'Gradient color 3'],
  ['fillColorEnd', 'Gradient color 4'],
]
const evenGradientPositions = (count) => Array.from({ length: count }, (_, index) => index / (count - 1) * 100)
const getGradientPositions = (assets, count) => Array.isArray(assets.fillColorStopPositions) && assets.fillColorStopPositions.length === count
  ? assets.fillColorStopPositions.map((position) => Math.min(100, Math.max(0, Number(position) || 0)))
  : evenGradientPositions(count)
const getGradientCss = (assets, count) => {
  const positions = getGradientPositions(assets, count)
  return `linear-gradient(90deg, ${gradientStops.slice(0, count).map(([field], index) => ({ color: assets[field] || emptyAssets[field], position: positions[index] })).sort((a, b) => a.position - b.position).map(({ color, position }) => `${color} ${position}%`).join(', ')})`
}
const slugify = (value) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const relativeTime = (value) => {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (seconds < 60) return `${seconds} seconds ago`
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`
  return `${Math.floor(seconds / 86400)} days ago`
}
const formattedTime = (value) => formatDateTime(value)

function GameFilePicker({ accept, file, label, onChange, savedUrl }) {
  const inputRef = useRef(null)
  return <div>
    <p className="text-sm font-medium text-slate-300">{label}</p>
    <div className="build-file-field mt-2 flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3.5 py-2.5 text-sm text-white">
      <button className="build-file-button shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-sm font-semibold hover:border-[#ffd447]/40 hover:text-[#ffe58a]" onClick={() => inputRef.current?.click()} type="button">Choose file</button>
      <UploadedFileStatus file={file} savedUrl={savedUrl} />
    </div>
    <input accept={accept} hidden onChange={(event) => onChange(event.target.files[0])} ref={inputRef} tabIndex={-1} type="file" />
  </div>
}

function GameManager() {
  const [games, setGames] = useState([])
  const [builds, setBuilds] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [assets, setAssets] = useState(emptyAssets)
  const [draggingGradientStop, setDraggingGradientStop] = useState(null)
  const [selectedGradientStop, setSelectedGradientStop] = useState(0)
  const [gradientHexDraft, setGradientHexDraft] = useState(emptyAssets.fillColor)
  const [solidHexDraft, setSolidHexDraft] = useState(emptyAssets.fillColorSolid)
  const [backgroundHexDraft, setBackgroundHexDraft] = useState(emptyAssets.backgroundColor)
  const [modelBackgroundHexDraft, setModelBackgroundHexDraft] = useState(emptyAssets.modelBackgroundColor)
  const [emptyBarHexDraft, setEmptyBarHexDraft] = useState(emptyAssets.emptyColor)
  const [hoveredGradientControl, setHoveredGradientControl] = useState(null)
  const gradientPreviewRef = useRef(null)
  const gradientDragStartXRef = useRef(null)
  const didDragGradientMarkerRef = useRef(false)
  const gradientMarkerGestureRef = useRef(false)
  const gradientMarkerGestureTimerRef = useRef(null)
  const gradientCountControlPointerRef = useRef(null)
  const gradientCountControlTimerRef = useRef(null)
  const [files, setFiles] = useState({})
  const [targetFiles, setTargetFiles] = useState([])
  const [tab, setTab] = useState('details')
  const [assetTab, setAssetTab] = useState('loading')
  const [fileKey, setFileKey] = useState(0)
  const [editingId, setEditingId] = useState(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [qrGame, setQrGame] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const { visibleItems, pagination } = usePagination(games)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const activeGradientStopIndex = Math.min(selectedGradientStop, (Number(assets.fillColorStopCount) || 3) - 1)
  const [activeGradientColorField, activeGradientColorLabel] = gradientStops[activeGradientStopIndex]
  const activeGradientColor = assets[activeGradientColorField] || emptyAssets[activeGradientColorField]
  const solidColor = assets.fillColorSolid || emptyAssets.fillColorSolid
  const backgroundColor = assets.backgroundColor || emptyAssets.backgroundColor
  const modelBackgroundColor = assets.modelBackgroundColor || emptyAssets.modelBackgroundColor
  const emptyBarColor = assets.emptyColor || emptyAssets.emptyColor

  useEffect(() => {
    setGradientHexDraft(activeGradientColor)
  }, [activeGradientColor, activeGradientStopIndex])

  useEffect(() => {
    setSolidHexDraft(solidColor)
  }, [solidColor])

  useEffect(() => setBackgroundHexDraft(backgroundColor), [backgroundColor])
  useEffect(() => setModelBackgroundHexDraft(modelBackgroundColor), [modelBackgroundColor])
  useEffect(() => setEmptyBarHexDraft(emptyBarColor), [emptyBarColor])

  function moveGradientMarker(index, pointerX, previewElement) {
    const count = Number(assets.fillColorStopCount) || 3
    const bounds = previewElement.getBoundingClientRect()
    if (!bounds.width) return
    const position = Math.min(100, Math.max(0, ((pointerX - bounds.left) / bounds.width) * 100))
    setAssets((current) => {
      const positions = getGradientPositions(current, count)
      positions[index] = position
      return { ...current, fillColorStopPositions: positions }
    })
  }

  function changeGradientStopCount(direction, event) {
    const keyboardActivation = event.detail === 0
    if (!keyboardActivation && gradientCountControlPointerRef.current !== direction) return
    gradientCountControlPointerRef.current = null
    window.clearTimeout(gradientCountControlTimerRef.current)
    setAssets((current) => {
      const currentCount = Number(current.fillColorStopCount) || 3
      const count = direction === 'add' ? Math.min(4, currentCount + 1) : Math.max(2, currentCount - 1)
      return { ...current, fillColorStopCount: count, fillColorStopPositions: evenGradientPositions(count) }
    })
    if (direction === 'remove') setSelectedGradientStop((current) => Math.min(current, (Number(assets.fillColorStopCount) || 3) - 2))
  }

  useEffect(() => {
    if (!success) return undefined
    const timer = window.setTimeout(() => setSuccess(''), 5000)
    return () => window.clearTimeout(timer)
  }, [success])

  const load = useCallback(async () => {
    try {
      const [gameItems, buildItems] = await Promise.all([getAdminGames(), getBuilds()])
      setGames(gameItems)
      setBuilds(buildItems)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([getAdminGames(), getBuilds()])
      .then(([gameItems, buildItems]) => {
        if (!active) return
        setGames(gameItems)
        setBuilds(buildItems)
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const linkedBuilds = useMemo(
    () => builds.filter((build) => build.gameId === editingId && build.status === 'ready').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [builds, editingId],
  )
  const savedAssets = games.find((game) => game._id === editingId)?.assets || {}
  const savedLogoUrl = savedAssets.logoUrl

  useEffect(() => {
    if (!editorOpen) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape' && !saving) setEditorOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [editorOpen, saving])

  function resetForm() {
    setForm(emptyForm)
    setAssets(emptyAssets)
    setSelectedGradientStop(0)
    setFiles({})
    setTargetFiles([])
    setFileKey((key) => key + 1)
    setTab('details')
    setAssetTab('loading')
    setEditingId(null)
  }

  function closeEditor() {
    if (saving) return
    setEditorOpen(false)
    resetForm()
    setError('')
  }

  function createGameEditor() {
    resetForm()
    setError('')
    setSuccess('')
    setEditorOpen(true)
  }

  function editGame(game) {
    setForm({
      title: game.title || '',
      description: game.description || '',
      viewerType: game.viewerType || 'basic',
      mobileOnly: game.mobileOnly !== false,
      activeBuildId: game.activeBuildId || '',
      status: game.status || 'draft',
    })
    setEditingId(game._id)
    setSelectedGradientStop(0)
    setAssets(Object.fromEntries(Object.keys(emptyAssets).map((key) => [key, key === 'barRadius' ? Math.min(Number(game.assets?.barRadius ?? 4), 50) : key === 'targetImageName' ? game.assets?.targetImageName || game.title : key === 'fillColorSolid' ? game.assets?.fillColorSolid ?? (game.assets?.fillStyle === 'solid' ? game.assets?.fillColor : undefined) ?? emptyAssets.fillColorSolid : game.assets?.[key] ?? emptyAssets[key]])))
    setFiles({})
    setTargetFiles([])
    setFileKey((key) => key + 1)
    setTab('details')
    setAssetTab('loading')
    setError('')
    setSuccess('')
    setEditorOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!slugify(form.title)) {
      setTab('details')
      setError('Enter a game title to generate its URL.')
      return
    }
    if (files.targetImage && targetFiles.length) {
      setTab('assets')
      setAssetTab('scripts')
      setError('Choose either one target image or a set of image targets.')
      return
    }
    if (form.status === 'published' && form.viewerType === 'image'
      && !files.targetImage && !targetFiles.length
      && !savedAssets.targetImageUrl && !savedAssets.targetImages?.length) {
      setTab('assets')
      setAssetTab('scripts')
      setError('Upload a target image before publishing this image tracker game.')
      return
    }
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const payload = new FormData()
      Object.entries({ ...form, ...assets }).forEach(([field, value]) => payload.append(field, Array.isArray(value) ? JSON.stringify(value) : value ?? ''))
      Object.entries(files).forEach(([field, file]) => { if (file && !(form.viewerType === 'assets3d' && field === 'thumbnail')) payload.append(field, file) })
      targetFiles.forEach((file) => payload.append('targetImages', file))
      let savedGame
      if (editingId) {
        savedGame = await updateGame(editingId, payload)
      } else {
        payload.set('status', 'draft')
        payload.set('activeBuildId', '')
        savedGame = await createGame(payload)
      }
      if (files.logo && (!savedGame.assets?.logoUrl || savedGame.assets.logoUrl === savedLogoUrl)) throw new Error('The logo was not saved. Please try uploading it again.')
      setSuccess(editingId ? 'Game updated successfully.' : form.viewerType === 'assets3d' ? '3D asset created. Upload its GLB in Build Management next.' : 'Game created. Add its build files in Build Management next.')
      resetForm()
      pagination.setPage(1)
      await load()
      setEditorOpen(false)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(game) {
    setError('')
    setSuccess('')
    try {
      await deleteGame(game._id)
      if (editingId === game._id) resetForm()
      setSuccess('Game moved to the Recycle Bin.')
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div>
      {deleteTarget && <ConfirmDialog message={`Move “${deleteTarget.title}” and all of its builds to the Recycle Bin?`} onClose={() => setDeleteTarget(null)} onConfirm={() => handleDelete(deleteTarget)} title="Move to Recycle Bin?" />}
      {qrGame && <GameQRCode game={qrGame} onClose={() => setQrGame(null)} />}
      {editorOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) closeEditor() }}>
      <div aria-label={editingId ? 'Edit game' : 'Create game'} aria-modal="true" className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#18191e] shadow-2xl" role="dialog">
      <form className="space-y-4 p-5 sm:p-7" noValidate onSubmit={handleSubmit}>
        <div>
          <button aria-label="Close editor" className="dismiss-action-button float-right rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-white/10 hover:text-white" onClick={closeEditor} type="button">×</button>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Game editor</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{editingId ? 'Edit game' : 'Add a game'}</h2>
          <p className="mt-1 text-sm text-slate-500">Create the game first, then upload and link a ready build.</p>
        </div>
        {error && <Notice>{error}</Notice>}
        {success && <Notice type="success">{success}</Notice>}
        <div className="editor-tab-list flex gap-2 border-b border-white/10 pb-3" role="tablist">
          {['details', 'assets'].map((item) => <button key={item} aria-selected={tab === item} className={`rounded-lg px-4 py-2 text-sm capitalize ${tab === item ? 'bg-[#ffd447]/15 text-[#ffd447]' : 'text-slate-400'}`} onClick={() => setTab(item)} role="tab" type="button">{item}</button>)}
        </div>
        <div className={tab === 'details' ? 'space-y-4' : 'hidden'}>
        <Field label="Title">
          <input className={inputClass} maxLength={120} onChange={(event) => setForm({ ...form, title: event.target.value })} required value={form.title} />
        </Field>
        <Field label="Slug"><input className={inputClass} readOnly value={editingId && games.find((game) => game._id === editingId)?.title === form.title ? games.find((game) => game._id === editingId)?.slug || slugify(form.title) : slugify(form.title)} /></Field>
        <Field label="Description">
          <textarea className={`${inputClass} min-h-24 resize-y`} maxLength={500} onChange={(event) => setForm({ ...form, description: event.target.value })} value={form.description} />
        </Field>
        {form.viewerType !== 'assets3d' && <><GameFilePicker accept=".png,.jpg,.jpeg,.webp,.gif,.mp4,.webm" file={files.thumbnail} key={`${fileKey}-thumbnail`} label="Thumbnail (image or short video)" onChange={(file) => {
          if (!file) return
          if (!/\.(png|jpe?g|webp|gif|mp4|webm)$/i.test(file.name) || file.size > 20 * 1024 * 1024) {
            setError('Choose a PNG, JPG, WebP, GIF, MP4, or WebM file up to 20 MB.')
            return
          }
          setError('')
          setFiles((current) => ({ ...current, thumbnail: file }))
        }} savedUrl={savedAssets.thumbnailUrl} />
        <p className="text-xs text-slate-500">Shown on the collection cards. Images or MP4/WebM clips up to 20 MB. Video thumbnails play muted.</p>
        {(files.thumbnail || savedAssets.thumbnailUrl) && <GameThumbnail className="max-h-48 w-full rounded-xl border border-white/10 object-contain" file={files.thumbnail} preview title="Game thumbnail preview" url={savedAssets.thumbnailUrl} />}</>}
        <Field label="Viewer category">
          <ManagementSelect onChange={(viewerType) => setForm({ ...form, viewerType, mobileOnly: viewerType === 'assets3d' ? false : form.mobileOnly })} options={[{ value: 'basic', label: 'Basic viewer' }, { value: 'image', label: 'Image tracker' }, { value: 'world', label: 'World tracker' }, { value: 'assets3d', label: '3D assets' }]} value={form.viewerType} />
        </Field>
        <Field label="Device access">
          <ManagementSelect onChange={(value) => setForm({ ...form, mobileOnly: value === 'true' })} options={[{ value: 'true', label: 'Mobile only' }, { value: 'false', label: 'Desktop and mobile' }]} value={String(form.mobileOnly)} />
        </Field>
        {editingId && (
          <Field label="Build">
            <ManagementSelect onChange={(activeBuildId) => setForm({ ...form, activeBuildId })} options={[{ value: '', label: 'No build selected' }, ...linkedBuilds.map((build) => ({ value: build._id, label: `${(build.description || `Build ${build.version}`).slice(0, 24)}${(build.description || '').length > 24 ? '...' : ''} - ${relativeTime(build.createdAt)}` }))]} value={form.activeBuildId} />
            <p className="mt-2 text-xs text-slate-500">Only ready builds linked to this game are shown.</p>
          </Field>
        )}
        {editingId && (
          <Field label="Status">
            <ManagementSelect onChange={(status) => setForm({ ...form, status })} options={[{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }]} value={form.status} />
          </Field>
        )}
        </div>
        <div className={tab === 'assets' ? 'space-y-4' : 'hidden'}>
          {form.viewerType === 'assets3d' && <Field label="3D viewer background color"><div className="solid-color-control">
            <input aria-label="3D viewer background color" onChange={(event) => setAssets((current) => ({ ...current, modelBackgroundColor: event.target.value }))} type="color" value={modelBackgroundColor} />
            <input aria-label="3D viewer background hex color" className="gradient-hex-input" maxLength={7} onBlur={() => { const normalized = modelBackgroundHexDraft.startsWith('#') ? modelBackgroundHexDraft : `#${modelBackgroundHexDraft}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) { setAssets((current) => ({ ...current, modelBackgroundColor: normalized })); setModelBackgroundHexDraft(normalized) } else setModelBackgroundHexDraft(modelBackgroundColor) }} onChange={(event) => { const value = event.target.value; setModelBackgroundHexDraft(value); const normalized = value.startsWith('#') ? value : `#${value}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) setAssets((current) => ({ ...current, modelBackgroundColor: normalized })) }} spellCheck="false" type="text" value={modelBackgroundHexDraft} />
          </div></Field>}
          <div className="editor-tab-list flex gap-2 border-b border-white/10 pb-3" role="tablist" aria-label="Asset categories">
            <button aria-selected={assetTab === 'loading'} className={`rounded-lg px-4 py-2 text-sm ${assetTab === 'loading' ? 'bg-[#ffd447]/15 text-[#ffd447]' : 'text-slate-400'}`} onClick={() => setAssetTab('loading')} role="tab" type="button">Loading screen</button>
            {!['basic', 'assets3d'].includes(form.viewerType) && <button aria-selected={assetTab === 'scripts'} className={`rounded-lg px-4 py-2 text-sm ${assetTab === 'scripts' ? 'bg-[#ffd447]/15 text-[#ffd447]' : 'text-slate-400'}`} onClick={() => setAssetTab('scripts')} role="tab" type="button">Scripts</button>}
          </div>
          <div className={assetTab === 'loading' || ['basic', 'assets3d'].includes(form.viewerType) ? 'space-y-4' : 'hidden'}>
          <div>
            <GameFilePicker accept=".png,.jpg,.jpeg,.webp" file={files.logo} key={`${fileKey}-logo`} label="Logo (loading screen)" onChange={(file) => setFiles((current) => ({ ...current, logo: file }))} savedUrl={savedLogoUrl} />
            {savedLogoUrl && <span className="mt-3 block text-xs text-slate-400">Saved logo<img alt="Saved loading screen logo" className="mt-2 max-h-28 max-w-56 rounded-lg border border-white/10 bg-[#111216] p-2 object-contain" src={resolveAssetUrl(savedLogoUrl)} /></span>}
          </div>
          <Field label="Loading background color"><div className="solid-color-control"><input aria-label="Loading background color" onChange={(event) => setAssets((current) => ({ ...current, backgroundColor: event.target.value }))} type="color" value={backgroundColor} /><input aria-label="Loading background hex color" className="gradient-hex-input" maxLength={7} onBlur={() => { const normalized = backgroundHexDraft.startsWith('#') ? backgroundHexDraft : `#${backgroundHexDraft}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) { setAssets((current) => ({ ...current, backgroundColor: normalized })); setBackgroundHexDraft(normalized) } else setBackgroundHexDraft(backgroundColor) }} onChange={(event) => { const value = event.target.value; setBackgroundHexDraft(value); const normalized = value.startsWith('#') ? value : `#${value}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) setAssets((current) => ({ ...current, backgroundColor: normalized })) }} spellCheck="false" type="text" value={backgroundHexDraft} /></div></Field>
          <Field label="Vertical alignment"><ManagementSelect onChange={(alignment) => setAssets({ ...assets, alignment })} options={['top', 'center', 'bottom'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} value={assets.alignment} /></Field>
          <Field label="Loading bar fill style"><ManagementSelect onChange={(fillStyle) => setAssets((current) => {
            if (current.fillStyle === fillStyle) return current
            if (fillStyle === 'gradient') return { ...current, fillStyle, fillColor: emptyAssets.fillColor, fillColorMid1: emptyAssets.fillColorMid1, fillColorMid2: emptyAssets.fillColorMid2, fillColorStopCount: 3, fillColorStopPositions: [0, 50, 100] }
            return { ...current, fillStyle, fillColorSolid: emptyAssets.fillColorSolid }
          })} options={[{ value: 'solid', label: 'Solid' }, { value: 'gradient', label: 'Gradient' }]} value={assets.fillStyle} /></Field>
          {assets.fillStyle === 'gradient' ? <Field label="Gradient colors">
              <div className="gradient-picker" onClickCapture={(event) => { if (gradientMarkerGestureRef.current || didDragGradientMarkerRef.current) { event.preventDefault(); event.stopPropagation(); gradientMarkerGestureRef.current = false; didDragGradientMarkerRef.current = false; window.clearTimeout(gradientMarkerGestureTimerRef.current) } }}>
              <div className="gradient-picker-toolbar">
                <span>Color stops</span>
                <div className="flex gap-1">
                  <button aria-label="Remove gradient color" className={`gradient-picker-control ${hoveredGradientControl === 'remove' ? 'is-mouse-hover' : ''}`} disabled={Number(assets.fillColorStopCount) <= 2 || draggingGradientStop !== null} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHoveredGradientControl('remove') }} onPointerLeave={(event) => { if (event.pointerType === 'mouse') setHoveredGradientControl((current) => current === 'remove' ? null : current) }} onPointerDown={(event) => { event.stopPropagation(); gradientMarkerGestureRef.current = false; didDragGradientMarkerRef.current = false; window.clearTimeout(gradientMarkerGestureTimerRef.current); gradientCountControlPointerRef.current = 'remove'; window.clearTimeout(gradientCountControlTimerRef.current); gradientCountControlTimerRef.current = window.setTimeout(() => { gradientCountControlPointerRef.current = null }, 1000) }} onPointerCancel={() => { gradientCountControlPointerRef.current = null; window.clearTimeout(gradientCountControlTimerRef.current) }} onClick={(event) => changeGradientStopCount('remove', event)} type="button">−</button>
                  <button aria-label="Add gradient color" className={`gradient-picker-control ${hoveredGradientControl === 'add' ? 'is-mouse-hover' : ''}`} disabled={Number(assets.fillColorStopCount) >= 4 || draggingGradientStop !== null} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHoveredGradientControl('add') }} onPointerLeave={(event) => { if (event.pointerType === 'mouse') setHoveredGradientControl((current) => current === 'add' ? null : current) }} onPointerDown={(event) => { event.stopPropagation(); gradientMarkerGestureRef.current = false; didDragGradientMarkerRef.current = false; window.clearTimeout(gradientMarkerGestureTimerRef.current); gradientCountControlPointerRef.current = 'add'; window.clearTimeout(gradientCountControlTimerRef.current); gradientCountControlTimerRef.current = window.setTimeout(() => { gradientCountControlPointerRef.current = null }, 1000) }} onPointerCancel={() => { gradientCountControlPointerRef.current = null; window.clearTimeout(gradientCountControlTimerRef.current) }} onClick={(event) => changeGradientStopCount('add', event)} type="button">+</button>
                </div>
              </div>
              <div aria-label="Gradient preview with color stops" className="gradient-picker-preview" onPointerMove={(event) => { if (draggingGradientStop !== null && Math.abs(event.clientX - gradientDragStartXRef.current) >= 3) { didDragGradientMarkerRef.current = true; moveGradientMarker(draggingGradientStop, event.clientX, event.currentTarget) } }} onPointerUp={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); gradientDragStartXRef.current = null; setDraggingGradientStop(null); gradientMarkerGestureTimerRef.current = window.setTimeout(() => { gradientMarkerGestureRef.current = false; didDragGradientMarkerRef.current = false }, 0) }} onPointerCancel={() => { gradientDragStartXRef.current = null; setDraggingGradientStop(null); gradientMarkerGestureTimerRef.current = window.setTimeout(() => { gradientMarkerGestureRef.current = false; didDragGradientMarkerRef.current = false }, 0) }} ref={gradientPreviewRef} style={{ background: getGradientCss(assets, Number(assets.fillColorStopCount) || 3) }}>
                {gradientStops.slice(0, Number(assets.fillColorStopCount) || 3).map(([field], index) => <button aria-label={`Color stop ${index + 1}, ${assets[field] || emptyAssets[field]}`} className={`gradient-stop-marker ${selectedGradientStop === index ? 'is-selected' : ''}`} onClick={(event) => { event.preventDefault(); event.stopPropagation() }} onPointerDown={(event) => { event.preventDefault(); window.clearTimeout(gradientMarkerGestureTimerRef.current); gradientMarkerGestureRef.current = true; didDragGradientMarkerRef.current = false; gradientDragStartXRef.current = event.clientX; setSelectedGradientStop(index); setDraggingGradientStop(index); gradientPreviewRef.current?.setPointerCapture(event.pointerId) }} style={{ left: `${getGradientPositions(assets, Number(assets.fillColorStopCount) || 3)[index]}%`, '--stop-color': assets[field] || emptyAssets[field] }} type="button" key={field} />)}
              </div>
              <div className="gradient-picker-selected">
                <span className="text-xs text-slate-400">Color stop {activeGradientStopIndex + 1}</span>
                <div><input aria-label={activeGradientColorLabel} onChange={(event) => setAssets((current) => ({ ...current, [activeGradientColorField]: event.target.value }))} type="color" value={activeGradientColor} /><input aria-label="Hex color" className="gradient-hex-input" maxLength={7} onBlur={() => { const normalized = gradientHexDraft.startsWith('#') ? gradientHexDraft : `#${gradientHexDraft}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) { setAssets((current) => ({ ...current, [activeGradientColorField]: normalized })); setGradientHexDraft(normalized) } else setGradientHexDraft(activeGradientColor) }} onChange={(event) => { const value = event.target.value; setGradientHexDraft(value); const normalized = value.startsWith('#') ? value : `#${value}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) setAssets((current) => ({ ...current, [activeGradientColorField]: normalized })) }} spellCheck="false" type="text" value={gradientHexDraft} /></div>
              </div>
            </div>
          </Field> : <Field label="Loading bar fill"><div className="solid-color-control"><input aria-label="Loading bar fill color" onChange={(event) => setAssets((current) => ({ ...current, fillColorSolid: event.target.value }))} type="color" value={solidColor} /><input aria-label="Loading bar fill hex color" className="gradient-hex-input" maxLength={7} onBlur={() => { const normalized = solidHexDraft.startsWith('#') ? solidHexDraft : `#${solidHexDraft}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) { setAssets((current) => ({ ...current, fillColorSolid: normalized })); setSolidHexDraft(normalized) } else setSolidHexDraft(solidColor) }} onChange={(event) => { const value = event.target.value; setSolidHexDraft(value); const normalized = value.startsWith('#') ? value : `#${value}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) setAssets((current) => ({ ...current, fillColorSolid: normalized })) }} spellCheck="false" type="text" value={solidHexDraft} /></div></Field>}
          <Field label="Loading bar empty"><div className="solid-color-control"><input aria-label="Loading bar empty color" onChange={(event) => setAssets((current) => ({ ...current, emptyColor: event.target.value }))} type="color" value={emptyBarColor} /><input aria-label="Loading bar empty hex color" className="gradient-hex-input" maxLength={7} onBlur={() => { const normalized = emptyBarHexDraft.startsWith('#') ? emptyBarHexDraft : `#${emptyBarHexDraft}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) { setAssets((current) => ({ ...current, emptyColor: normalized })); setEmptyBarHexDraft(normalized) } else setEmptyBarHexDraft(emptyBarColor) }} onChange={(event) => { const value = event.target.value; setEmptyBarHexDraft(value); const normalized = value.startsWith('#') ? value : `#${value}`; if (/^#[0-9a-fA-F]{6}$/.test(normalized)) setAssets((current) => ({ ...current, emptyColor: normalized })) }} spellCheck="false" type="text" value={emptyBarHexDraft} /></div></Field>
          {[['barWidth', 'Loading bar width (px)'], ['barHeight', 'Loading bar height (px)']].map(([field, label]) => <Field key={field} label={label}><input className={inputClass} min={field === 'barWidth' ? 40 : 2} max={field === 'barWidth' ? 1000 : 100} onChange={(event) => setAssets({ ...assets, [field]: event.target.value })} type="number" value={assets[field]} /></Field>)}
          <Field label="Loading bar border radius (px)"><input className={inputClass} min={0} max={50} onChange={(event) => setAssets({ ...assets, barRadius: event.target.value })} type="number" value={assets.barRadius} /></Field>
          <Field label="Text below loading bar (optional)"><input className={inputClass} maxLength={200} onChange={(event) => setAssets({ ...assets, loadingText: event.target.value })} value={assets.loadingText} /></Field>
          {assets.loadingText && <p className="rounded-xl border border-white/10 p-3 text-sm text-slate-300">{assets.loadingText}</p>}
          </div>
          {!['basic', 'assets3d'].includes(form.viewerType) && <div className={assetTab === 'scripts' ? 'space-y-4' : 'hidden'}>
            <p className="text-sm text-slate-400">{form.viewerType === 'image' ? 'Image Tracker' : 'World Tracker'} scripts</p>
            {form.viewerType === 'image' && <Field label="Tracker package">
              <ManagementSelect onChange={(trackerPackage) => setAssets((current) => ({ ...current, trackerPackage }))} options={[{ value: 'custom', label: 'Uploaded scripts' }, { value: 'nido', label: 'Bundled Nido tracker' }]} value={assets.trackerPackage} />
              {assets.trackerPackage === 'nido' && <p className="mt-2 text-xs text-slate-500">Use the tracker scripts from the working Nido demo. Your saved target images and selected Unity build are still used. The target name must match the name expected by that build.</p>}
            </Field>}
            {form.viewerType === 'image' && <div className="space-y-3">
              <GameFilePicker accept=".png,.jpg,.jpeg,.webp" file={files.targetImage} key={`${fileKey}-targetImage`} label="Target image" onChange={(file) => {
                setFiles((current) => ({ ...current, targetImage: file }))
                if (file) setAssets((current) => ({ ...current, targetImageName: file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ') }))
              }} savedUrl={savedAssets.targetImageUrl} />
              <Field label="Target name"><input className={inputClass} maxLength={100} onChange={(event) => setAssets((current) => ({ ...current, targetImageName: event.target.value }))} placeholder="For example, bear" value={assets.targetImageName} /></Field>
              <p className="text-xs text-slate-500">The name comes from the file name. If this Unity game expects a different target name, enter it here.</p>
            </div>}
            {form.viewerType === 'image' && <div>
              <label className="text-sm font-medium text-slate-300" htmlFor="target-images">Image targets (multiple)</label>
              <input accept=".png,.jpg,.jpeg,.webp" className={`${inputClass} mt-2`} id="target-images" key={`${fileKey}-targetImages`} multiple onChange={(event) => setTargetFiles(Array.from(event.target.files))} type="file" />
              <p className="mt-2 text-xs text-slate-500">For games with several targets. Each file name becomes its tracker name. Uploading a new set replaces the saved targets and single target image.</p>
              {targetFiles.length > 0 && <p className="mt-2 text-xs text-slate-300">Selected: {targetFiles.map((file) => file.name).join(', ')}</p>}
              {savedAssets.targetImages?.length > 0 && <div className="mt-2 space-y-1 text-xs text-slate-400">Saved targets: {savedAssets.targetImages.map((target) => <div key={target.url}><a className="text-sky-300 hover:underline" href={resolveAssetUrl(target.url)} rel="noreferrer" target="_blank">{target.name}</a></div>)}</div>}
            </div>}
            {(form.viewerType !== 'image' || assets.trackerPackage !== 'nido') && [['arCamera', 'AR Camera JavaScript', 'arCameraUrl'], ['tracker', `${form.viewerType === 'image' ? 'Image' : 'World'} Tracker JavaScript`, 'trackerUrl'], ['opencv', 'OpenCV JavaScript', 'opencvUrl']].map(([field, label, urlField]) => <GameFilePicker accept=".js" file={files[field]} key={`${fileKey}-${field}`} label={label} onChange={(file) => setFiles((current) => ({ ...current, [field]: file }))} savedUrl={savedAssets[urlField]} />)}
          </div>}
        </div>
        <div className="flex items-center gap-3 pt-1">
          <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174] disabled:opacity-60" disabled={saving} type="submit">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create game'}</button>
          <button className="dismiss-action-button rounded-xl px-4 py-2.5 text-sm text-slate-400 hover:text-white" disabled={saving} onClick={closeEditor} type="button">Cancel</button>
        </div>
      </form>
      </div>
      </div>}

      <section className="space-y-3">
        <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174]" onClick={createGameEditor} type="button">Create game</button>
        <div><h2 className="text-xl font-semibold text-white">Game library</h2><p className="mt-1 text-sm text-slate-500">{games.length} total games</p></div>
        {error && !editorOpen && <Notice>{error}</Notice>}
        {success && !editorOpen && <Notice type="success">{success}</Notice>}
        {loading ? <EmptyState>Loading games…</EmptyState> : games.length === 0 ? <EmptyState>No games yet.</EmptyState> : <div className="space-y-4">{visibleItems.map((game) => {
          const activeBuild = builds.find((build) => build._id === game.activeBuildId)
          return (
            <article key={game._id} className={`${panelClass} flex w-full flex-col gap-4 sm:flex-row sm:items-center`}>
              <GameTypeIcon type={game.viewerType} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-semibold text-white">{game.title}</h3><StatusBadge value={game.status} /></div>
                <p className="mt-1 text-sm capitalize text-slate-400">{game.viewerType === 'assets3d' ? '3D assets' : game.viewerType === 'image' ? 'Image tracker' : `${game.viewerType} viewer`}</p>
                <p className="mt-1 text-xs text-slate-500">{activeBuild ? `Active build: ${activeBuild.version}` : 'No active build'}</p>
                <p className="mt-2 text-xs text-slate-500">Created: {formattedTime(game.createdAt)} · Last updated: {formattedTime(game.updatedAt)}</p>
              </div>
              <div className="flex gap-2 sm:ml-auto">
                {['image', 'world'].includes(game.viewerType) && <a className="edit-action-button rounded-lg px-3 py-2 text-xs text-slate-300 hover:text-[#ffe58a]" href={`/admin/${game.viewerType}-tracker-preview/${game._id}`}>Preview</a>}
                <button className="edit-action-button rounded-lg px-3 py-2 text-xs text-slate-300 hover:text-[#ffe58a]" onClick={() => setQrGame(game)} type="button">QR code</button>
                <button className="edit-action-button rounded-lg px-3 py-2 text-xs text-slate-300 hover:text-[#ffe58a]" onClick={() => editGame(game)} type="button">Edit</button>
                <button className="delete-action-button rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-400/10" onClick={() => setDeleteTarget(game)} type="button">Delete</button>
              </div>
            </article>
          )
        })}</div>}
        {!loading && <Pagination label="Game management pages" itemLabel={games.length === 1 ? 'game' : 'games'} total={games.length} {...pagination} />}
      </section>
    </div>
  )
}

export default GameManager
