const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function request(path, options = {}) {
  const response = await fetch(`${apiBase}/api/auth${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })
  const responseText = await response.text()
  let data = {}

  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      throw new Error('The server returned an invalid response.')
    }
  }

  if (!response.ok) {
    if (response.status === 401 && path === '/me') return null
    throw new Error(data.message || 'The request could not be completed.')
  }

  return data
}

export async function getSession() {
  const data = await request('/me')
  return data?.user ?? null
}

export async function signIn(credentials) {
  const data = await request('/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
  return data.user
}

export async function signUp(details) {
  await request('/signup', {
    method: 'POST',
    body: JSON.stringify(details),
  })
}

export async function signOut() {
  await request('/logout', { method: 'POST' })
}
