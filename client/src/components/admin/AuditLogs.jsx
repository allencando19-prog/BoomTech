import { useEffect, useState } from 'react'
import { getAuditLogs } from '../../services/content.js'
import { formatDateTime } from '../../utils/dateTime.js'
import { EmptyState, Notice } from './AdminUi.jsx'

const activity = {
  login: 'Signed in',
  logout: 'Signed out',
  create: 'Created',
  update: 'Updated',
  delete: 'Deleted',
  trash: 'Moved to Recycle Bin:',
  restore: 'Restored',
  purge: 'Permanently deleted',
}

function AuditColumns() {
  return (
    <tr>
      {['Time', 'Administrator', 'Activity', 'Item'].map(label => (
        <th key={label} scope="col">{label}</th>
      ))}
    </tr>
  )
}

function AuditLogs() {
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ logs: [], pages: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getAuditLogs(page)
      .then((result) => { if (active) setData(result) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [page])

  function changePage(nextPage) {
    setLoading(true)
    setError('')
    setPage(nextPage)
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-white">Admin activity</h2>
        <p className="mt-1 text-sm text-slate-500">Sign-ins, sign-outs, and changes to games, builds, users, and play records.</p>
      </div>
      {error && <Notice>{error}</Notice>}
      {loading ? <EmptyState>Loading audit logs…</EmptyState> : data.logs.length === 0 ? <EmptyState>No admin activity has been recorded yet.</EmptyState> : (
        <div className="play-table overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-max min-w-full border-collapse text-left text-sm">
            <thead><AuditColumns /></thead>
            <tbody>{data.logs.map((log) => (
              <tr key={log._id}>
                <td className="whitespace-nowrap text-slate-400">{formatDateTime(log.createdAt)}</td>
                <td className="min-w-44"><span className="font-medium text-white">{log.actorName}</span><span className="mt-1 block text-xs text-slate-400">{log.actorEmail}</span></td>
                <td className="whitespace-nowrap text-slate-300">{activity[log.action] || log.action}{log.resource === 'session' ? '' : ` ${log.resource}`}</td>
                <td className="min-w-36 max-w-72"><span className="block truncate text-slate-300" title={log.targetName}>{log.targetName || '—'}</span>{log.targetId && <span className="block break-all font-mono text-xs text-slate-500">{log.targetId}</span>}</td>
              </tr>
            ))}</tbody>
            <tfoot aria-hidden="true"><AuditColumns /></tfoot>
          </table>
        </div>
      )}
      {!loading && !error && data.total > 0 && <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
        <span>{data.total.toLocaleString()} events · Page {data.page} of {data.pages}</span>
        <div className="play-pagination flex gap-2">
          <button className="play-page-button px-3" disabled={page === 1} onClick={() => changePage(page - 1)} type="button">Previous</button>
          <button className="play-page-button px-3" disabled={page >= data.pages} onClick={() => changePage(page + 1)} type="button">Next</button>
        </div>
      </div>}
    </section>
  )
}

export default AuditLogs
