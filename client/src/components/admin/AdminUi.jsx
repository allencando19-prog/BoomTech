import { resolveAssetUrl } from '../../services/content.js'

export const inputClass = 'mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-[#ffd447]/60 focus:ring-2 focus:ring-[#ffd447]/10'
export const panelClass = 'rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6'

export function UploadedFileStatus({ file, savedUrl }) {
  if (file) return <span className="min-w-0 truncate text-slate-300" title={file.name}>New: {file.name}</span>
  if (!savedUrl) return <span className="text-slate-400">No file selected</span>

  const name = decodeURIComponent(savedUrl.split('/').pop())
  return <span className="min-w-0 truncate text-slate-300">Saved: <a className="text-[#ffd447] underline-offset-2 hover:underline" download={name} href={resolveAssetUrl(savedUrl)} title={`Download ${name}`}>{name}</a></span>
}

export function Field({ children, label }) {
  return (
    <label className="block text-sm font-medium text-slate-300">
      {label}
      {children}
    </label>
  )
}

export function Notice({ children, type = 'error' }) {
  const styles = type === 'success'
    ? 'border-emerald-400/20 bg-emerald-400/[0.07] text-emerald-200'
    : 'border-rose-400/20 bg-rose-400/[0.07] text-rose-200'
  return <p className={`rounded-xl border px-3 py-2.5 text-sm ${styles}`}>{children}</p>
}

export function StatusBadge({ value }) {
  const active = ['published', 'ready', 'admin'].includes(value)
  return (
    <span className={`status-badge rounded-full px-2.5 py-1 text-xs font-medium capitalize ${active ? 'bg-emerald-400/10 text-emerald-200' : 'bg-white/[0.06] text-slate-400'}`}>
      {value}
    </span>
  )
}

export function FormActions({ editing, onCancel, saving }) {
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <button
        className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-[#ffe174] disabled:opacity-60"
        disabled={saving}
        type="submit"
      >
        {saving ? 'Saving…' : editing ? 'Save changes' : 'Create'}
      </button>
      {editing && (
        <button className="rounded-xl px-4 py-2.5 text-sm text-slate-400 hover:text-white" onClick={onCancel} type="button">
          Cancel
        </button>
      )}
    </div>
  )
}

export function EmptyState({ children }) {
  return <div className="empty-state rounded-2xl border border-dashed border-white/10 px-5 py-12 text-center text-sm text-slate-500">{children}</div>
}
