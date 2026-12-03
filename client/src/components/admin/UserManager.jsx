import { useCallback, useEffect, useState } from 'react'
import { createUser, deleteUser, getUsers, updateUser } from '../../services/content.js'
import { EmptyState, Field, FormActions, inputClass, Notice, panelClass, StatusBadge } from './AdminUi.jsx'

const emptyForm = { name: '', email: '', password: '', role: 'guest' }

function UserManager({ currentUser }) {
  const [users, setUsers] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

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

  function editUser(user) {
    setForm({ name: user.name, email: user.email, password: '', role: user.role })
    setEditingId(user.id)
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
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(user) {
    if (!window.confirm(`Delete ${user.name}?`)) return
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
    <div className="grid gap-6 xl:grid-cols-[minmax(19rem,0.72fr)_minmax(0,1.28fr)]">
      <form className={`${panelClass} h-fit space-y-4 xl:sticky xl:top-6`} onSubmit={handleSubmit}>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ffd447]">Account editor</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{editingId ? 'Edit user' : 'Create a user'}</h2>
          <p className="mt-1 text-sm text-slate-500">Manage administrator and guest records.</p>
        </div>
        {error && <Notice>{error}</Notice>}
        {success && <Notice type="success">{success}</Notice>}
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
          <select
            className={inputClass}
            disabled={editingId === currentUser.id}
            onChange={(event) => setForm({ ...form, role: event.target.value })}
            value={form.role}
          >
            <option value="guest">Guest</option>
            <option value="admin">Admin</option>
          </select>
        </Field>
        <FormActions editing={Boolean(editingId)} onCancel={resetForm} saving={saving} />
      </form>

      <section className="space-y-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Users</h2>
          <p className="mt-1 text-sm text-slate-500">{users.length} registered accounts</p>
        </div>
        {loading ? (
          <EmptyState>Loading users…</EmptyState>
        ) : users.length === 0 ? (
          <EmptyState>No user records found.</EmptyState>
        ) : users.map((user) => (
          <article key={user.id} className={`${panelClass} flex flex-col gap-4 sm:flex-row sm:items-center`}>
            <div className="grid size-12 shrink-0 place-items-center rounded-full bg-violet-400/10 font-semibold text-violet-200">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate font-semibold text-white">{user.name}</h3>
                <StatusBadge value={user.role} />
                {user.id === currentUser.id && <span className="text-xs text-slate-500">You</span>}
              </div>
              <p className="mt-1 truncate text-sm text-slate-400">{user.email}</p>
            </div>
            <div className="flex gap-2">
              <button className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:border-[#ffd447]/30 hover:text-[#ffe58a]" onClick={() => editUser(user)} type="button">Edit</button>
              {user.id !== currentUser.id && (
                <button className="rounded-lg px-3 py-2 text-xs text-rose-300 hover:bg-rose-400/10" onClick={() => handleDelete(user)} type="button">Delete</button>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}

export default UserManager
