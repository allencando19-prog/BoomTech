import { useCallback, useEffect, useMemo, useState } from 'react'
import { createGame, deleteGame, getAdminGames, getBuilds, updateGame } from '../../services/content.js'
import { EmptyState, Field, FormActions, inputClass, Notice, panelClass, StatusBadge } from './AdminUi.jsx'

const emptyForm = { title: '', description: '', viewerType: 'basic', activeBuildId: '', status: 'draft' }

function GameManager() {
  const [games, setGames] = useState([])
  const [builds, setBuilds] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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
    () => builds.filter((build) => build.gameId === editingId && build.status === 'ready'),
    [builds, editingId],
  )

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
  }

  function editGame(game) {
    setForm({
      title: game.title || '',
      description: game.description || '',
      viewerType: game.viewerType || 'basic',
      activeBuildId: game.activeBuildId || '',
      status: game.status || 'draft',
    })
    setEditingId(game._id)
    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      if (editingId) {
        await updateGame(editingId, form)
        setSuccess('Game updated successfully.')
      } else {
        await createGame({ ...form, status: 'draft', activeBuildId: '' })
        setSuccess('Game created. Add its build files in Build Management next.')
      }
      resetForm()
      await load()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(game) {
    if (!window.confirm(`Delete “${game.title}” and all of its builds?`)) return
    setError('')
    setSuccess('')
    try {
      await deleteGame(game._id)
      if (editingId === game._id) resetForm()
      setSuccess('Game and its builds deleted.')
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(19rem,0.72fr)_minmax(0,1.28fr)]">
      <form className={`${panelClass} h-fit space-y-4 xl:sticky xl:top-6`} onSubmit={handleSubmit}>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Game editor</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{editingId ? 'Edit game' : 'Add a game'}</h2>
          <p className="mt-1 text-sm text-slate-500">Create the game first, then upload and link a ready build.</p>
        </div>
        {error && <Notice>{error}</Notice>}
        {success && <Notice type="success">{success}</Notice>}
        <Field label="Title">
          <input className={inputClass} maxLength={120} onChange={(event) => setForm({ ...form, title: event.target.value })} required value={form.title} />
        </Field>
        <Field label="Description">
          <textarea className={`${inputClass} min-h-24 resize-y`} maxLength={500} onChange={(event) => setForm({ ...form, description: event.target.value })} value={form.description} />
        </Field>
        <Field label="Viewer category">
          <select className={inputClass} onChange={(event) => setForm({ ...form, viewerType: event.target.value })} value={form.viewerType}>
            <option value="basic">Basic viewer</option>
            <option value="image">Image target</option>
            <option value="world">World tracker</option>
          </select>
        </Field>
        {editingId && (
          <Field label="Active build">
            <select className={inputClass} onChange={(event) => setForm({ ...form, activeBuildId: event.target.value })} value={form.activeBuildId}>
              <option value="">No build selected</option>
              {linkedBuilds.map((build) => <option key={build._id} value={build._id}>Version {build.version}</option>)}
            </select>
            <p className="mt-2 text-xs text-slate-500">Only ready builds linked to this game are shown.</p>
          </Field>
        )}
        {editingId && (
          <Field label="Status">
            <select className={inputClass} onChange={(event) => setForm({ ...form, status: event.target.value })} value={form.status}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </Field>
        )}
        <FormActions editing={Boolean(editingId)} onCancel={resetForm} saving={saving} />
      </form>

      <section className="space-y-3">
        <div><h2 className="text-xl font-semibold text-white">Game library</h2><p className="mt-1 text-sm text-slate-500">{games.length} total games</p></div>
        {loading ? <EmptyState>Loading games…</EmptyState> : games.length === 0 ? <EmptyState>No games yet.</EmptyState> : games.map((game) => {
          const activeBuild = builds.find((build) => build._id === game.activeBuildId)
          return (
            <article key={game._id} className={`${panelClass} flex flex-col gap-4 sm:flex-row sm:items-center`}>
              <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#ffd447]/10 text-lg font-bold text-[#ffe58a]">G</div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-semibold text-white">{game.title}</h3><StatusBadge value={game.status} /></div>
                <p className="mt-1 text-sm capitalize text-slate-400">{game.viewerType} viewer</p>
                <p className="mt-1 text-xs text-slate-500">{activeBuild ? `Active build: ${activeBuild.version}` : 'No active build'}</p>
              </div>
              <div className="flex gap-2">
                <button className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:border-[#ffd447]/30 hover:text-[#ffe58a]" onClick={() => editGame(game)} type="button">Edit</button>
                <button className="rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-400/10" onClick={() => handleDelete(game)} type="button">Delete</button>
              </div>
            </article>
          )
        })}
      </section>
    </div>
  )
}

export default GameManager
