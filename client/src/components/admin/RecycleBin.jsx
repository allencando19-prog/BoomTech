import { useEffect, useState } from 'react'
import { getRecycleBin, updateBinItem } from '../../services/content.js'
import { formatDateTime } from '../../utils/dateTime.js'
import { EmptyState, Notice, panelClass } from './AdminUi.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import Pagination from './Pagination.jsx'
import usePagination from './usePagination.js'

function buildCount(count) {
  return `${count} build${count === 1 ? '' : 's'}`
}

export default function RecycleBin() {
  const [tab, setTab] = useState('games')
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [target, setTarget] = useState(null)
  const [targetAction, setTargetAction] = useState(null)
  const [busy, setBusy] = useState(false)
  const { visibleItems, pagination } = usePagination(data?.[tab] || [])
  const games = tab === 'games'

  useEffect(() => {
    let active = true
    getRecycleBin()
      .then(result => { if (active) setData(result) })
      .catch(err => { if (active) setError(err.message) })
    return () => { active = false }
  }, [])

  async function changeItem(item, action) {
    setBusy(true)
    setSuccess('')
    setError('')
    try {
      const result = await updateBinItem(tab, item._id, action)
      setSuccess(result.message)
    } catch (err) {
      setError(err.message)
    }
    try {
      setData(await getRecycleBin())
    } catch {
      setData(null)
      setError('Refresh the page to reload the Recycle Bin.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">Games and builds are permanently deleted after 30 days in the Recycle Bin. Builds in a deleted game follow the game's deletion date.</p>
      {target && <ConfirmDialog
        title={targetAction === 'restore' ? (games ? 'Restore game?' : 'Restore build?') : (games ? 'Permanently delete game?' : 'Permanently delete build?')}
        message={targetAction === 'restore'
          ? games
            ? target.buildVersions?.length
              ? `Restore “${target.title}” and these builds as drafts: ${target.buildVersions.join(', ')}?`
              : `Restore “${target.title}” as a draft?`
            : `Restore build ${target.version}${target.gameId?.title ? ` for “${target.gameId.title}”` : ''} as a draft?`
          : games
            ? target.buildVersions?.length
              ? `Permanently delete “${target.title}” and these builds: ${target.buildVersions.join(', ')}? This cannot be undone.`
              : `Permanently delete “${target.title}”? This cannot be undone.`
            : `Permanently delete build ${target.version}? This cannot be undone.`}
        confirmLabel={targetAction === 'restore' ? 'Restore' : 'Delete'}
        busyLabel={targetAction === 'restore' ? 'Restoring…' : 'Deleting…'}
        onConfirm={() => changeItem(target, targetAction)}
        onClose={() => { setTarget(null); setTargetAction(null) }}
      />}
      {error && <Notice>{error}</Notice>}
      {success && <Notice type="success">{success}</Notice>}
      <div className="flex gap-2">
        {['games', 'builds'].map(kind => (
          <button key={kind} type="button" aria-pressed={tab === kind} disabled={busy}
            className={`rounded-lg px-4 py-2 text-sm capitalize ${tab === kind ? 'bg-[#ffd447]/15 text-[#ffd447]' : 'text-slate-400'}`}
            onClick={() => { setTab(kind); pagination.setPage(1); setSuccess('') }}>
            {kind} {data && `(${data[kind].length})`}
          </button>
        ))}
      </div>
      {!data && !error && <EmptyState>Loading Recycle Bin…</EmptyState>}
      {data && !visibleItems.length && <EmptyState>No deleted {tab}.</EmptyState>}
      {visibleItems.map(item => {
        const blocked = !games && Boolean(item.gameId?.deletedAt)
        return (
          <article key={item._id} className={`${panelClass} flex flex-wrap items-center justify-between gap-4`}>
            <div className="min-w-0">
              <h2 className="break-words font-semibold text-white">{games ? item.title : `${item.gameId?.title || 'Unassigned'} · ${item.version}`}</h2>
              <p className="mt-1 text-sm text-slate-400">
                {games && `${buildCount(item.buildCount)} linked · `}
                Deleted {formatDateTime(item.deletedAt)}
              </p>
              {blocked ? <p className="text-sm text-slate-400">Restore or delete this build with its game from the Games tab.</p>
                : item.purging && <p className="text-sm text-rose-300">Permanent deletion started. Retry Delete if interrupted.</p>}
            </div>
            <div className="flex gap-2">
              <button className="edit-action-button rounded-lg px-3 py-2 text-sm text-slate-300 hover:text-[#ffe58a] disabled:cursor-not-allowed disabled:opacity-40" type="button"
                disabled={busy || item.purging || blocked} onClick={() => { setTarget(item); setTargetAction('restore') }}>Restore</button>
              <button className="delete-action-button rounded-lg px-3 py-2 text-sm text-rose-300 hover:bg-rose-400/10 disabled:cursor-not-allowed disabled:opacity-40" type="button"
                disabled={busy || blocked} onClick={() => { setTarget(item); setTargetAction('delete') }}>Delete</button>
            </div>
          </article>
        )
      })}
      <Pagination label="Recycle Bin pages" total={data?.[tab]?.length || 0} {...pagination} />
    </div>
  )
}
