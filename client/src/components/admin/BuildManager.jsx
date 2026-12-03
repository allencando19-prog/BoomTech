import { useCallback, useEffect, useState } from 'react'
import { createBuild, deleteBuild, getAdminGames, getBuilds, updateBuild } from '../../services/content.js'
import { EmptyState, Field, inputClass, Notice, panelClass, StatusBadge } from './AdminUi.jsx'
import EditorDialog from './EditorDialog.jsx'

const emptyForm = { gameId: '', version: '', description: '', status: 'draft' }
const fileInputs = [
  ['dataFile', '.data file', '.data'],
  ['wasmFile', '.wasm file', '.wasm'],
  ['frameworkFile', '.framework.js file', '.framework.js'],
  ['loaderFile', '.loader.js file', '.loader.js'],
]

function BuildManager() {
  const [builds, setBuilds] = useState([])
  const [games, setGames] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [files, setFiles] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formKey, setFormKey] = useState(0)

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
    setForm({ gameId: build.gameId, version: build.version, description: build.description || '', status: build.status })
    setFiles({})
    setEditingId(build._id)
    setError('')
    setSuccess('')
    setFormKey((key) => key + 1)
    setEditorOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const payload = new FormData()
      Object.entries(form).forEach(([field, value]) => payload.append(field, value))
      Object.entries(files).forEach(([field, file]) => { if (file) payload.append(field, file) })
      if (editingId) {
        await updateBuild(editingId, payload)
        setSuccess('Build updated successfully.')
      } else {
        await createBuild(payload)
        setSuccess('Build uploaded successfully.')
      }
      resetForm()
      await load()
      setEditorOpen(false)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(build) {
    const game = games.find((item) => item._id === build.gameId)
    if (!window.confirm(`Delete ${game?.title || 'game'} build ${build.version}?`)) return
    setError('')
    setSuccess('')
    try {
      await deleteBuild(build._id)
      if (editingId === build._id) resetForm()
      setSuccess('Build and uploaded files deleted.')
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div>
      {editorOpen && <EditorDialog onClose={closeEditor} saving={saving} title={editingId ? 'Edit build' : 'Upload a build'}>
      <form key={formKey} className="space-y-4 p-5 sm:p-7" onSubmit={handleSubmit}>
        <div>
          <button aria-label="Close editor" className="float-right rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-white/10 hover:text-white" onClick={closeEditor} type="button">×</button>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Build management</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{editingId ? 'Edit build' : 'Upload a build'}</h2>
          <p className="mt-1 text-sm text-slate-500">Link a complete Unity WebGL build to one game.</p>
        </div>
        {error && <Notice>{error}</Notice>}
        {games.length === 0 && <Notice>Create a game in Game Management before uploading its build.</Notice>}
        <Field label="Game">
          <select className={inputClass} disabled={games.length === 0} onChange={(event) => setForm({ ...form, gameId: event.target.value })} required value={form.gameId}>
            <option value="">Select a game</option>
            {games.map((game) => <option key={game._id} value={game._id}>{game.title}</option>)}
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Version">
            <input className={inputClass} maxLength={40} onChange={(event) => setForm({ ...form, version: event.target.value })} placeholder="1.0.0" required value={form.version} />
          </Field>
          <Field label="Status">
            <select className={inputClass} onChange={(event) => setForm({ ...form, status: event.target.value })} value={form.status}>
              <option value="draft">Draft</option>
              <option value="ready">Ready</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
        </div>
        <Field label="Description">
          <textarea className={`${inputClass} min-h-24 resize-y`} maxLength={1000} onChange={(event) => setForm({ ...form, description: event.target.value })} value={form.description} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {fileInputs.map(([field, label, accept]) => (
            <Field key={field} label={`${label}${editingId ? ' (optional)' : ''}`}>
              <input accept={accept} className={inputClass} onChange={(event) => setFiles({ ...files, [field]: event.target.files[0] })} required={!editingId} type="file" />
            </Field>
          ))}
        </div>
        {editingId && <p className="text-xs text-slate-500">Leave a file empty to keep the currently uploaded file.</p>}
        <div className="flex items-center gap-3 pt-1">
          <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174] disabled:opacity-60" disabled={saving} type="submit">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Upload build'}</button>
          <button className="rounded-xl px-4 py-2.5 text-sm text-slate-400 hover:text-white" disabled={saving} onClick={closeEditor} type="button">Cancel</button>
        </div>
      </form>
      </EditorDialog>}

      <section className="space-y-3">
        <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174]" onClick={openCreateEditor} type="button">Upload build</button>
        <div><h2 className="text-xl font-semibold text-white">Build history</h2><p className="mt-1 text-sm text-slate-500">{builds.length} uploaded builds</p></div>
        {error && !editorOpen && <Notice>{error}</Notice>}
        {success && !editorOpen && <Notice type="success">{success}</Notice>}
        {loading ? <EmptyState>Loading builds…</EmptyState> : builds.length === 0 ? <EmptyState>No builds uploaded yet.</EmptyState> : builds.map((build) => {
          const game = games.find((item) => item._id === build.gameId)
          return (
            <article key={build._id} className={`${panelClass} flex flex-col gap-4 sm:flex-row sm:items-center`}>
              <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#ffd447]/10 font-bold text-[#ffe58a]">{build.version}</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-semibold text-white">{game?.title || 'Deleted game'}</h3><StatusBadge value={build.status} /></div>
                <p className="mt-1 text-sm text-slate-400">Unity WebGL · 4 build files</p>
                {build.description && <p className="mt-1 truncate text-xs text-slate-500">{build.description}</p>}
                <p className="mt-2 text-xs text-slate-500">Created: {new Date(build.createdAt).toLocaleString()} · Last updated: {new Date(build.updatedAt).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                <button className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:border-[#ffd447]/30 hover:text-[#ffe58a]" onClick={() => editBuild(build)} type="button">Edit</button>
                <button className="rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-400/10" onClick={() => handleDelete(build)} type="button">Delete</button>
              </div>
            </article>
          )
        })}
      </section>
    </div>
  )
}

export default BuildManager
