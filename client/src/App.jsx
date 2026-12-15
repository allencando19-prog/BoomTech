import { useEffect, useState } from 'react'
import Auth from './pages/Auth.jsx'
import Home from './pages/Home.jsx'
import Viewer from './pages/Viewer.jsx'
import ImageTrackerPreview from './pages/ImageTrackerPreview.jsx'
import ImageTrackerTest from './pages/ImageTrackerTest.jsx'
import { getSession, signOut } from './services/auth.js'

const normalizedPath = window.location.pathname.replace(/\/+$/, '') || '/'
const isAdminPath = normalizedPath === '/admin' || normalizedPath.startsWith('/admin/')
const isImageTrackerTestPath = normalizedPath === '/image-tracker-test'
const isViewerPath = normalizedPath.startsWith('/viewer/') || normalizedPath.startsWith('/image-tracker/') || isImageTrackerTestPath
const isImagePreviewPath = normalizedPath.startsWith('/admin/image-tracker-preview/')
const viewerId = isViewerPath ? normalizedPath.split('/')[2] : ''
const previewId = isImagePreviewPath ? normalizedPath.split('/')[3] : ''
const adminPathParts = normalizedPath.split('/').slice(2)
const adminSection = adminPathParts[0] || 'dashboard'

function App() {
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem('boomtech-theme')
    return savedTheme === 'dark' ? 'dark' : 'light'
  })
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(isAdminPath)
  const [signOutError, setSignOutError] = useState('')

  useEffect(() => {
    let active = true

    if (!isViewerPath) {
      getSession()
        .then((currentUser) => {
          if (active) setUser(currentUser)
        })
        .catch(() => {})
        .finally(() => {
          if (active) setCheckingSession(false)
        })
    }

    return () => {
      active = false
    }
  }, [])

  function handleAuthenticated(admin) {
    setUser(admin)
  }

  function handleThemeChange() {
    setTheme((currentTheme) => {
      const nextTheme = currentTheme === 'dark' ? 'light' : 'dark'
      window.localStorage.setItem('boomtech-theme', nextTheme)
      return nextTheme
    })
  }

  async function handleSignOut() {
    setSignOutError('')
    try {
      await signOut()
      setUser(null)
    } catch (error) {
      setSignOutError(error.message)
    }
  }

  if (isImageTrackerTestPath) {
    return <ImageTrackerTest theme={theme} />
  }

  if (isViewerPath) {
    return <Viewer gameId={viewerId} theme={theme} />
  }

  if (!isAdminPath) {
    return <Home user={null} adminReturn={user?.role === 'admin'} theme={theme} onThemeChange={handleThemeChange} />
  }

  if (checkingSession) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#111216] text-[#ffd447]">
        <p className="animate-pulse text-sm font-semibold tracking-wide">Loading BoomTech…</p>
      </main>
    )
  }

  if (!user) {
    return (
      <Auth
        onAuthenticated={handleAuthenticated}
        onThemeChange={handleThemeChange}
        theme={theme}
      />
    )
  }

  if (isImagePreviewPath) {
    return user.role === 'admin'
      ? <ImageTrackerPreview gameId={previewId} theme={theme} />
      : <main className="grid min-h-screen place-items-center">Admin access required.</main>
  }

  return (
    <Home
      onSignOut={handleSignOut}
      signOutError={signOutError}
      user={user}
      adminSection={adminSection}
      theme={theme}
      onThemeChange={handleThemeChange}
    />
  )
}

export default App
