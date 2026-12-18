import { useCallback, useEffect, useState } from 'react'
import { createUser, deleteUser, getUsers, updateUser } from '../../services/content.js'
import { EmptyState, Field, inputClass, Notice, panelClass, StatusBadge } from './AdminUi.jsx'
import EditorDialog from './EditorDialog.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'
import ManagementSelect from './ManagementSelect.jsx'
import Pagination from './Pagination.jsx'
import usePagination from './usePagination.js'
import { formatDateTime } from '../../utils/dateTime.js'

const emptyForm = { name: '', email: '', password: '', role: 'guest' }

function UserManager({ currentUser }) {
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const { visibleItems, pagination } = usePagination(users)

  useEffect(() => {
    if (!success) return undefined
    const timer = window.setTimeout(() => setSuccess(''), 5000)
    return () => window.clearTimeout(timer)
  }, [success])

  const loadUsers = useCallback(async () => {
    try {
      const items = await getUsers()
      setError('')
      setUsers(items)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getUsers()
      .then((items) => {
        if (active) setUsers(items)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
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

  function editUser(user) {
    setForm({ name: user.name, email: user.email, password: '', role: user.role })
    setEditingId(user.id)
    setError('')
    setSuccess('')
    setEditorOpen(true)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const details = { ...form }
      if (editingId && !details.password) delete details.password
      if (editingId) {
        await updateUser(editingId, details)
        setSuccess('User updated successfully.')
      } else {
        await createUser(details)
        setSuccess('User created successfully.')
      }
      resetForm()
      await loadUsers()
      setEditorOpen(false)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(user) {
    setError('')
    setSuccess('')
    try {
      await deleteUser(user.id)
      if (editingId === user.id) resetForm()
      setSuccess('User deleted.')
      await loadUsers()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="user-management">
      {deleteTarget && <ConfirmDialog message={`Delete ${deleteTarget.name}? This cannot be undone.`} onClose={() => setDeleteTarget(null)} onConfirm={() => handleDelete(deleteTarget)} title="Delete user?" />}
      {editorOpen && <EditorDialog onClose={closeEditor} saving={saving} title={editingId ? 'Edit user' : 'Create user'}>
      <form className="space-y-4 p-5 sm:p-7" onSubmit={handleSubmit}>
        <div>
          <button aria-label="Close editor" className="dismiss-action-button float-right rounded-lg px-3 py-1 text-xl text-slate-400 hover:bg-white/10 hover:text-white" onClick={closeEditor} type="button">×</button>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Account editor</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{editingId ? 'Edit user' : 'Create a user'}</h2>
          <p className="mt-1 text-sm text-slate-500">Manage administrator and guest records.</p>
        </div>
        {error && <Notice>{error}</Notice>}
        <Field label="Name">
          <input className={inputClass} maxLength={80} onChange={(event) => setForm({ ...form, name: event.target.value })} required value={form.name} />
        </Field>
        <Field label="Email">
          <input className={inputClass} onChange={(event) => setForm({ ...form, email: event.target.value })} required type="email" value={form.email} />
        </Field>
        <Field label={editingId ? 'New password (optional)' : 'Password'}>
          <input className={inputClass} minLength={8} onChange={(event) => setForm({ ...form, password: event.target.value })} required={!editingId} type="password" value={form.password} />
        </Field>
        <Field label="Role">
          <ManagementSelect disabled={editingId === currentUser.id} onChange={(role) => setForm({ ...form, role })} options={[{ value: 'guest', label: 'Guest' }, { value: 'admin', label: 'Admin' }]} value={form.role} />
        </Field>
        <div className="flex items-center gap-3 pt-1">
          <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174] disabled:opacity-60" disabled={saving} type="submit">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create user'}</button>
          <button className="dismiss-action-button rounded-xl px-4 py-2.5 text-sm text-slate-400 hover:text-white" disabled={saving} onClick={closeEditor} type="button">Cancel</button>
        </div>
      </form>
      </EditorDialog>}

      <section className="space-y-3">
        <button className="rounded-xl bg-[#ffd447] px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-[#ffe174]" onClick={openCreateEditor} type="button">Create user</button>
        <div>
          <h2 className="text-xl font-semibold text-white">Users</h2>
          <p className="mt-1 text-sm text-slate-500">{users.length} registered accounts</p>
        </div>
        {error && !editorOpen && <Notice>{error}</Notice>}
        {success && !editorOpen && <Notice type="success">{success}</Notice>}
        {loading ? (
          <EmptyState>Loading users…</EmptyState>
        ) : users.length === 0 ? (
          <EmptyState>No user records found.</EmptyState>
        ) : visibleItems.map((user) => (
          <article key={user.id} className={`${panelClass} flex flex-col gap-4 sm:flex-row sm:items-center`}>
            <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#ffd447]/10 font-semibold text-[#ffe58a]">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-semibold text-white">{user.name}</h3>
                <StatusBadge value={user.role} />
                {user.id === currentUser.id && <span className="text-xs text-slate-500">You</span>}
              </div>
              <p className="mt-1 truncate text-sm text-slate-400">{user.email}</p>
              <p className="mt-2 text-xs text-slate-500">Created: {formatDateTime(user.createdAt)} · Last updated: {formatDateTime(user.updatedAt)}</p>
            </div>
            <div className="flex gap-2">
              <button className="edit-action-button rounded-lg px-3 py-2 text-xs text-slate-300 hover:text-[#ffe58a]" onClick={() => editUser(user)} type="button">Edit</button>
              {user.id !== currentUser.id && (
                <button className="delete-action-button rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-400/10" onClick={() => setDeleteTarget(user)} type="button">Delete</button>
              )}
            </div>
          </article>
        ))}
        {!loading && <Pagination label="User management pages" itemLabel={users.length === 1 ? 'user' : 'users'} total={users.length} {...pagination} />}
      </section>
    </div>
  )
}

export default UserManager
