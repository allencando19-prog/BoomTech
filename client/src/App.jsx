import { useEffect, useState } from 'react'
import Auth from './pages/Auth.jsx'
import Home from './pages/Home.jsx'
import { getSession, signOut } from './services/auth.js'

function App() {
  const [user, setUser] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const [signOutError, setSignOutError] = useState('')

  async function checkSession() {
    setCheckingSession(true)
    setSessionError('')
    try {
      setUser(await getSession())
    } catch (error) {
      setSessionError(error.message)
    } finally {
      setCheckingSession(false)
    }
  }

  useEffect(() => {
    let active = true

    getSession()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch((error) => {
        if (active) setSessionError(error.message)
      })
      .finally(() => {
        if (active) setCheckingSession(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function handleSignOut() {
    setSignOutError('')
    try {
      await signOut()
      setUser(null)
    } catch (error) {
      setSignOutError(error.message)
    }
  }

  if (checkingSession) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#111216] text-[#ffd447]">
        <p className="animate-pulse text-sm font-semibold tracking-wide">Loading BoomTech…</p>
      </main>
    )
  }

  if (sessionError) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#111216] px-5 text-center text-white">
        <div className="max-w-md">
          <h1 className="text-2xl font-semibold">Can’t connect to BoomTech</h1>
          <p className="mt-3 text-sm text-slate-400">{sessionError}</p>
          <button
            className="mt-6 rounded-xl bg-[#ffd447] px-5 py-3 text-sm font-bold text-slate-950"
            onClick={checkSession}
            type="button"
          >
            Try again
          </button>
        </div>
      </main>
    )
  }

  if (!user) {
    return <Auth onAuthenticated={setUser} />
  }

  return <Home onSignOut={handleSignOut} signOutError={signOutError} user={user} />
}

export default App
