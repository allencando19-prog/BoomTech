import { useCallback, useEffect, useRef, useState } from 'react'
import Pagination from './Pagination.jsx'
import usePagination from './usePagination.js'
import { createBuild, deleteBuild, getAdminGames, getBuilds, resolveAssetUrl, updateBuild } from '../../services/content.js'
import { EmptyState, Field, inputClass, Notice, panelClass, StatusBadge, UploadedFileStatus } from './AdminUi.jsx'
import EditorDialog from './EditorDialog.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import ManagementSelect from './ManagementSelect.jsx'
import { formatDateTime } from '../../utils/dateTime.js'

const emptyForm = { gameId: '', version: '', description: '', status: 'draft' }
const fileInputs = [
  ['dataFile', '.data'],
  ['wasmFile', '.wasm'],
  ['frameworkFile', '.framework.js'],
  ['loaderFile', '.loader.js'],
]

function BuildFilePicker({ extension, file, onChange, onError, optional, savedUrl }) {
  const inputRef = useRef(null)
  const isModelAsset = ['.glb', '.ogg'].includes(extension)
  const supportsUnityWeb = extension !== '.loader.js' && !isModelAsset
  const allowedExtensions = isModelAsset ? [extension] : [extension, `${extension}.br`, ...(supportsUnityWeb ? [`${extension}.unityweb`] : [])]

  function selectFile(selected) {
    if (!selected) return
    const name = selected.name.toLowerCase()
    if (!allowedExtensions.some((suffix) => name.endsWith(suffix))) {
      onError(`Select a ${allowedExtensions.join(', ')} file.`)
      return
    }
    onError('')
    onChange(selected)
  }

  return <div>
    <p className="text-sm font-medium text-slate-300">{extension} file{optional ? ' (optional)' : ''}</p>
    <div className="build-file-field mt-2 flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3.5 py-2.5 text-sm text-white">
      <button className="build-file-button shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-sm font-semibold hover:border-[#ffd447]/40 hover:text-[#ffe58a]" onClick={() => inputRef.current?.click()} type="button">Choose file</button>
      <UploadedFileStatus file={file} savedUrl={savedUrl} />
    </div>
    <input accept={isModelAsset ? extension : `${extension},.br${supportsUnityWeb ? ',.unityweb' : ''}`} hidden onChange={(event) => selectFile(event.target.files[0])} ref={inputRef} tabIndex={-1} type="file" />
  </div>
}

function StreamingAssetsPicker({ files, onChange, savedAssets }) {
  const inputRef = useRef(null)
  return <div>
    <p className="text-sm font-medium text-slate-300">Streaming Assets (optional)</p>
    <div className="build-file-field mt-2 flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-black/20 px-3.5 py-2.5 text-sm text-white">
      <button className="build-file-button shrink-0 rounded-lg border border-white/10 px-3 py-1.5 text-sm font-semibold hover:border-[#ffd447]/40 hover:text-[#ffe58a]" onClick={() => inputRef.current?.click()} type="button">Choose files</button>
      <span className="min-w-0 truncate text-slate-300">{files.length ? `${files.length} selected` : savedAssets?.length ? `${savedAssets.length} saved` : 'No files selected'}</span>
    </div>
    <input accept=".mp4,.webm,.m4v,.mov,.ogv,.mpg,.mpeg,.zpt" hidden multiple onChange={(event) => onChange(Array.from(event.target.files || []))} ref={inputRef} tabIndex={-1} type="file" />
    {files.length > 0 && <p className="mt-2 text-xs text-slate-300">{files.map((file) => file.name).join(', ')}</p>}
    {files.length === 0 && savedAssets?.length > 0 && <div className="mt-2 space-y-1 text-xs text-slate-400">{savedAssets.map((asset) => <div key={asset.path}><a className="text-sky-300 hover:underline" download={asset.path} href={resolveAssetUrl(asset.url)}>{asset.path}</a></div>)}</div>}
    <p className="mt-2 text-xs leading-5 text-slate-500">Video and .zpt files are served from this Unity build’s StreamingAssets folder using their original filenames. Uploading new files replaces the saved Streaming Assets files.</p>
  </div>
}

function BuildManager() {
  const [builds, setBuilds] = useState([])
  const [games, setGames] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [files, setFiles] = useState({})
  const [streamingAssetFiles, setStreamingAssetFiles] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formKey, setFormKey] = useState(0)
  const { visibleItems, pagination } = usePagination(builds)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const selectedGame = games.find((game) => game._id === form.gameId)
  const isModelBuild = selectedGame?.viewerType === 'assets3d'

  useEffect(() => {
    if (!success) return undefined
    const timer = window.setTimeout(() => setSuccess(''), 5000)
    return () => window.clearTimeout(timer)
  }, [success])

  const load = useCallback(async () => {
    try {
      const [buildItems, gameItems] = await Promise.all([getBuilds(), getAdminGames()])
      setBuilds(buildItems)
      setGames(gameItems)
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([getBuilds(), getAdminGames()])
      .then(([buildItems, gameItems]) => {
        if (!active) return
        setBuilds(buildItems)
        setGames(gameItems)
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function resetForm() {
    setForm(emptyForm)
    setFiles({})
    setStreamingAssetFiles([])
    setEditingId(null)
    setFormKey((key) => key + 1)
  }

  function closeEditor() {
    if (saving) return
    setEditorOpen(false)
    resetForm()
    setError('')
  }

  function openCreateEditor() {
    resetForm()
    setError('')
    setSuccess('')
    setEditorOpen(true)
  }

  function editBuild(build) {
    setForm({ gameId: games.some(game => game._id === build.gameId) ? build.gameId : '', version: build.version, description: build.description || '', status: build.status })
    setFiles({})
    setStreamingAssetFiles([])
    setEditingId(build._id)
    setError('')
    setSuccess('')
    setFormKey((key) => key + 1)
    setEditorOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!editingId && (isModelBuild ? !files.modelFile : fileInputs.some(([field]) => !files[field]))) {
      setError(isModelBuild ? 'Select a GLB model before uploading.' : 'Select all four Unity build files before uploading.')
      return
    }
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const payload = new FormData()
      Object.entries(form).forEach(([field, value]) => payload.append(field, value))
      Object.entries(files).forEach(([field, file]) => { if (file && (isModelBuild ? ['modelFile', 'oggFile'].includes(field) : !['modelFile', 'oggFile'].includes(field))) payload.append(field, file) })
      if (!isModelBuild) streamingAssetFiles.forEach((file) => payload.append('streamingAssets', file, file.name))
      if (editingId) {
        await updateBuild(editingId, payload)
        setSuccess('Build updated successfully.')
      } else {
        await createBuild(payload)
        setSuccess('Build uploaded successfully.')
      }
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

  async function handleDelete(build) {
    setError('')
    setSuccess('')
    try {
      await deleteBuild(build._id)
      if (editingId === build._id) resetForm()
      setSuccess('Build moved to the Recycle Bin.')
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const editingBuild = builds.find((build) => build._id === editingId)

  return (
    <div>
      {deleteTarget && <ConfirmDialog message={`Move ${games.find((game) => game._id === deleteTarget.gameId)?.title || 'unassigned'} build ${deleteTarget.version} to the Recycle Bin?`} onClose={() => setDeleteTarget(null)} onConfirm={() => handleDelete(deleteTarget)} title="Move to Recycle Bin?" />}
      {editorOpen && <EditorDialog onClose={closeEditor} saving={saving} title={editingId ? 'Edit build' : 'Upload a build'}>
      <form key={formKey} className="space-y-4 p-5 sm:p-7" onSubmit={handleSubmit}>
        <div>
          <button aria-label="Close editor" className="dismiss-action-button float-right rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-white/10 hover:text-white" onClick={closeEditor} type="button">×</button>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Build management</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{editingId ? 'Edit build' : 'Upload a build'}</h2>
          <p className="mt-1 text-sm text-slate-500">{isModelBuild ? 'Upload a GLB model for this 3D asset.' : 'Link a complete Unity WebGL build to one game.'}</p>
        </div>
        {error && <Notice>{error}</Notice>}
        {games.length === 0 && <Notice>Create a game in Game Management before uploading its build.</Notice>}
        <Field label="Game">
          <ManagementSelect disabled={games.length === 0} onChange={(gameId) => { setForm({ ...form, gameId }); setFiles({}); setStreamingAssetFiles([]) }} options={[{ value: '', label: 'Select a game' }, ...games.map((game) => ({ value: game._id, label: game.title }))]} value={form.gameId} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Version">
            <input className={inputClass} maxLength={40} onChange={(event) => setForm({ ...form, version: event.target.value })} placeholder="1.0.0" required value={form.version} />
          </Field>
          <Field label="Status">
            <ManagementSelect onChange={(status) => setForm({ ...form, status })} options={[{ value: 'draft', label: 'Draft' }, { value: 'ready', label: 'Ready' }, { value: 'archived', label: 'Archived' }]} value={form.status} />
          </Field>
        </div>
        <Field label="Description">
          <textarea className={`${inputClass} min-h-24 resize-y`} maxLength={1000} onChange={(event) => setForm({ ...form, description: event.target.value })} value={form.description} />
        </Field>
        {isModelBuild ? <div className="grid gap-4 sm:grid-cols-2">
          <BuildFilePicker extension=".glb" file={files.modelFile} onChange={(file) => setFiles((current) => ({ ...current, modelFile: file }))} onError={setError} savedUrl={editingBuild?.modelUrl} />
          <BuildFilePicker extension=".ogg" file={files.oggFile} onChange={(file) => setFiles((current) => ({ ...current, oggFile: file }))} onError={setError} optional savedUrl={editingBuild?.oggUrl} />
        </div> : <>
          <div className="grid gap-4 sm:grid-cols-2">
            {fileInputs.map(([field, extension]) => (
              <BuildFilePicker extension={extension} file={files[field]} key={field} onChange={(file) => setFiles((current) => ({ ...current, [field]: file }))} onError={setError} optional={Boolean(editingId)} savedUrl={editingBuild?.[`${field.replace('File', '')}Url`]} />
            ))}
          </div>
          <StreamingAssetsPicker files={streamingAssetFiles} onChange={setStreamingAssetFiles} savedAssets={editingBuild?.streamingAssets} />
        </>}
        {editingId && <p className="text-xs text-slate-500">Leave the file selection empty to keep the currently uploaded {isModelBuild ? 'GLB and OGG files' : 'build files and Streaming Assets'}.</p>}
        <div className="flex items-center gap-3 pt-1">
          <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174] disabled:opacity-60" disabled={saving} type="submit">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Upload build'}</button>
          <button className="dismiss-action-button rounded-xl px-4 py-2.5 text-sm text-slate-400 hover:text-white" disabled={saving} onClick={closeEditor} type="button">Cancel</button>
        </div>
      </form>
      </EditorDialog>}

      <section className="space-y-3">
        <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174]" onClick={openCreateEditor} type="button">Upload build</button>
        <div><h2 className="text-xl font-semibold text-white">Build history</h2><p className="mt-1 text-sm text-slate-500">{builds.length} uploaded builds</p></div>
        {error && !editorOpen && <Notice>{error}</Notice>}
        {success && !editorOpen && <Notice type="success">{success}</Notice>}
        {loading ? <EmptyState>Loading builds…</EmptyState> : builds.length === 0 ? <EmptyState>No builds uploaded yet.</EmptyState> : visibleItems.map((build) => {
          const game = games.find((item) => item._id === build.gameId)
          return (
            <article key={build._id} className={`${panelClass} flex flex-col gap-4 sm:flex-row sm:items-center`}>
              <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#ffd447]/10 font-bold text-[#ffe58a]">{build.version}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-semibold text-white">{game?.title || 'Unassigned'}</h3><StatusBadge value={build.status} /></div>
                <p className="mt-1 text-sm text-slate-400">{build.modelUrl ? '3D asset · GLB model' : <>Unity WebGL · 4 build files{[build.dataUrl, build.wasmUrl, build.frameworkUrl, build.loaderUrl].some((url) => url?.endsWith('.br')) ? ' · Brotli compressed' : ''}{[build.dataUrl, build.wasmUrl, build.frameworkUrl].some((url) => url?.endsWith('.unityweb')) ? ' · UnityWeb compressed' : ''}{build.brUrl ? ' · legacy .br attachment' : ''}{build.streamingAssets?.length ? ` · ${build.streamingAssets.length} Streaming Assets files` : ''}</>}</p>
                {build.modelUrl && build.oggUrl && <p className="mt-1 text-xs text-slate-500">OGG audio</p>}
                {build.description && <p className="mt-1 truncate text-xs text-slate-500">{build.description}</p>}
                <p className="mt-2 text-xs text-slate-500">Created: {formatDateTime(build.createdAt)} · Last updated: {formatDateTime(build.updatedAt)}</p>
              </div>
              <div className="flex gap-2">
                <button className="edit-action-button rounded-lg px-3 py-2 text-xs text-slate-300 hover:text-[#ffe58a]" onClick={() => editBuild(build)} type="button">Edit</button>
                <button className="delete-action-button rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-400/10" onClick={() => setDeleteTarget(build)} type="button">Delete</button>
              </div>
            </article>
          )
        })}
        {!loading && <Pagination label="Build management pages" itemLabel={builds.length === 1 ? 'build' : 'builds'} total={builds.length} {...pagination} />}
      </section>
    </div>
  )
}

export default BuildManager
