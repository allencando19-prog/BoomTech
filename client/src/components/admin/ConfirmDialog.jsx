import { useEffect, useState } from 'react'

function ConfirmDialog({ message, onClose, onConfirm, title, confirmLabel = 'Delete', busyLabel = 'Deleting…' }) {
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [busy, onClose])

  async function confirm() {
    if (busy) return
    setBusy(true)
    await onConfirm()
    onClose()
  }

  return (
    <div className="confirm-dialog-backdrop fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose() }}>
      <section aria-labelledby="confirm-dialog-title" aria-modal="true" className="confirm-dialog-panel w-full max-w-md rounded-2xl border border-white/10 bg-[#18191e] p-6 shadow-2xl" role="alertdialog">
        <h2 className="text-lg font-semibold text-white" id="confirm-dialog-title">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-400">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="confirm-delete-button rounded-xl border border-rose-400/30 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-400/15 disabled:cursor-wait disabled:opacity-60" disabled={busy} onClick={confirm} type="button">{busy ? busyLabel : confirmLabel}</button>
          <button className="dismiss-action-button rounded-xl px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white" disabled={busy} onClick={onClose} type="button">Cancel</button>
        </div>
      </section>
    </div>
  )
}

export default ConfirmDialog
