const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function request(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.message || 'The request could not be completed.')
  }
  return data
}

function json(method, body) {
  return { method, body: JSON.stringify(body) }
}

export function resolveAssetUrl(url) {
  return url?.startsWith('/api/') ? `${apiBase}${url}` : url
}

export async function getGames() {
  return (await request('/api/games')).games
}

export async function getGame(id) {
  return (await request(`/api/games/${id}`)).game
}

export function recordPlay(id) {
  return request(`/api/games/${id}/plays`, { method: 'POST' })
}

export async function getPlayStats() {
  return request('/api/admin/plays')
}

export function getAuditLogs(page = 1) {
  return request(`/api/admin/audit-logs?page=${page}`)
}

export function getRecycleBin() {
  return request('/api/admin/recycle-bin')
}

export function updateBinItem(kind, id, action) {
  return request(`/api/admin/recycle-bin/${kind}/${id}`, { method: action === 'delete' ? 'DELETE' : 'PATCH' })
}

export async function getAdminGames() {
  return (await request('/api/admin/games')).games
}

export async function createGame(details) {
  return (await request('/api/admin/games', details instanceof FormData ? { method: 'POST', body: details } : json('POST', details))).game
}

export async function updateGame(id, details) {
  return (await request(`/api/admin/games/${id}`, details instanceof FormData ? { method: 'PATCH', body: details } : json('PATCH', details))).game
}

export function deleteGame(id) {
  return request(`/api/admin/games/${id}`, { method: 'DELETE' })
}

export async function getBuilds() {
  return (await request('/api/admin/builds')).builds
}

export async function createBuild(form) {
  return (await request('/api/admin/builds', { method: 'POST', body: form })).build
}

export async function updateBuild(id, form) {
  return (await request(`/api/admin/builds/${id}`, { method: 'PATCH', body: form })).build
}

export function deleteBuild(id) {
  return request(`/api/admin/builds/${id}`, { method: 'DELETE' })
}

export async function getUsers() {
  return (await request('/api/admin/users')).users
}

export async function createUser(details) {
  return (await request('/api/admin/users', json('POST', details))).user
}

export async function updateUser(id, details) {
  return (await request(`/api/admin/users/${id}`, json('PATCH', details))).user
}

export function deleteUser(id) {
  return request(`/api/admin/users/${id}`, { method: 'DELETE' })
}
