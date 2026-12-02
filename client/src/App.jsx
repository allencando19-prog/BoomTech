import { useEffect, useState } from 'react'
import Auth from './pages/Auth.jsx'
import Home from './pages/Home.jsx'
import { getSession, signOut } from './services/auth.js'

const isAdminPath = window.location.pathname.replace(/\/+$/, '') === '/admin'

function App() {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(isAdminPath)
  const [signOutError, setSignOutError] = useState('')

  useEffect(() => {
    let active = true

    if (isAdminPath) {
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

  async function handleSignOut() {
    setSignOutError('')
    try {
      await signOut()
      setUser(null)
    } catch (error) {
      setSignOutError(error.message)
    }
  }

  if (!isAdminPath) {
    return <Home user={null} />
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
        onCancel={() => window.location.assign('/')}
      />
    )
  }

  return (
    <Home
      onSignOut={handleSignOut}
      signOutError={signOutError}
      user={user}
    />
  )
}

export default App
