import { useState } from 'react'
import { signIn, signUp } from '../services/auth.js'

const features = [
  {
    title: 'Explore 3D',
    category: '3D SCENES',
    description: 'Rotate and inspect standalone models from every angle.',
    type: 'scene',
    glow: 'bg-[#ffd447]/10',
    iconColor: 'text-[#ffd447]',
  },
  {
    title: 'Scan targets',
    category: 'IMAGE TARGETS',
    description: 'See image markers connect to interactive content.',
    type: 'target',
    glow: 'bg-rose-300/10',
    iconColor: 'text-rose-200',
  },
  {
    title: 'Enter worlds',
    category: 'WORLD TRACKING',
    description: 'Explore ideas placed into the space around you.',
    type: 'world',
    glow: 'bg-sky-300/10',
    iconColor: 'text-sky-200',
  },
]

function FeatureIcon({ type }) {
  if (type === 'target') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
        <path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <circle cx="12" cy="12" r="4.25" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
      </svg>
    )
  }

  if (type === 'world') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
        <path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <circle cx="12" cy="9" r="2.4" stroke="currentColor" strokeWidth="1.7" />
        <path d="M4.5 20h15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
      <path d="m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4l8-4.6Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="m4.3 7.5 7.7 4.4 7.7-4.4M12 12v9" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  )
}

function EyeIcon({ visible }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
      <path
        d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.7" />
      {!visible && (
        <path d="m4 4 16 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      )}
    </svg>
  )
}

function PasswordField({
  autoComplete,
  id,
  label,
  onChange,
  onToggle,
  placeholder,
  value,
  visible,
}) {
  return (
    <div className="space-y-2 text-sm font-medium text-slate-300">
      <label htmlFor={id}>{label}</label>
      <span className="relative block">
        <input
          id={id}
          autoComplete={autoComplete}
          className="w-full rounded-xl border border-white/10 bg-[#111216] px-4 py-3 pr-12 text-white outline-none transition placeholder:text-slate-600 focus:border-[#ffd447]/60 focus:ring-2 focus:ring-[#ffd447]/10"
          minLength={8}
          onChange={onChange}
          placeholder={placeholder}
          required
          type={visible ? 'text' : 'password'}
          value={value}
        />
        <button
          aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-slate-500 transition hover:text-[#ffd447] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#ffd447]"
          onClick={onToggle}
          type="button"
        >
          <EyeIcon visible={visible} />
        </button>
      </span>
    </div>
  )
}

function Auth({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isSignup = mode === 'signup'

  function changeMode(nextMode) {
    setMode(nextMode)
    setError('')
    setSuccess('')
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (isSignup && password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      if (isSignup) {
        await signUp({ name, email, password })
        setMode('login')
        setPassword('')
        setConfirmPassword('')
        setShowPassword(false)
        setShowConfirmPassword(false)
        setSuccess('Account created successfully. Please log in to continue.')
        return
      }

      const user = await signIn({ email, password })
      onAuthenticated(user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#111216] text-slate-100">
      <div className="pointer-events-none absolute -left-40 -top-40 size-[30rem] rounded-full bg-[#ffd447]/[0.07] blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-48 right-0 size-[34rem] rounded-full bg-amber-500/[0.05] blur-[120px]" />

      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col px-5 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between border-b border-white/10 py-5">
          <a href="/" className="flex items-center gap-3" aria-label="BoomTech">
            <span className="grid size-10 place-items-center rounded-xl bg-[#ffd447] text-sm font-black tracking-tight text-slate-950">
              BT
            </span>
            <span>
              <span className="block text-sm font-bold tracking-[0.14em]">
                <span className="text-[#ffd447]">BOOM</span>
                <span className="text-white">TECH</span>
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
                Viewer studio
              </span>
            </span>
          </a>
          <span className="hidden text-xs text-slate-500 sm:block">Your scenes, all in one place</span>
        </header>

        <div className="grid flex-1 items-center gap-12 py-12 lg:grid-cols-[1fr_0.85fr] lg:items-start lg:gap-20">
          <section className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#ffd447]/20 bg-[#ffd447]/[0.07] px-3 py-1.5 text-xs font-medium text-[#ffe58a]">
              <span className="size-1.5 rounded-full bg-[#ffd447]" />
              Welcome to BoomTech
            </div>
            <h1 className="mt-6 text-4xl font-semibold tracking-[-0.045em] text-white sm:text-5xl lg:text-6xl">
              Step into your
              <span className="text-[#ffd447]"> next scene.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-400 sm:text-lg">
              Sign in to explore immersive 3D viewers, image-target experiences, and worlds you can bring to life.
            </p>

            <div className="mt-10 grid max-w-lg grid-cols-1 gap-3 sm:grid-cols-3">
              {features.map((feature) => (
                <article
                  key={feature.title}
                  className="group relative isolate overflow-hidden rounded-2xl border border-white/[0.09] bg-[#191a20] p-4 transition duration-200 hover:-translate-y-1 hover:border-white/20 hover:bg-[#1d1e24]"
                >
                  <div className={`pointer-events-none absolute -right-8 -top-8 -z-10 size-24 rounded-full blur-2xl ${feature.glow}`} />
                  <div className="flex items-center justify-between gap-2">
                    <span className={`grid size-10 place-items-center rounded-xl border border-white/[0.07] bg-black/20 ${feature.iconColor}`}>
                      <FeatureIcon type={feature.type} />
                    </span>
                    <span className="text-[9px] font-semibold tracking-[0.12em] text-slate-500">
                      {feature.category}
                    </span>
                  </div>
                  <h2 className="mt-5 text-sm font-semibold tracking-tight text-white">
                    {feature.title}
                  </h2>
                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    {feature.description}
                  </p>
                  <div className="mt-4 h-px w-full bg-gradient-to-r from-white/15 to-transparent" />
                </article>
              ))}
            </div>
          </section>

          <section className="mx-auto w-full max-w-md rounded-[1.75rem] border border-white/10 bg-[#191a20]/90 p-6 shadow-[0_30px_100px_-40px_rgba(0,0,0,0.9)] backdrop-blur sm:p-8">
            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ffd447]">
                Account access
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                {isSignup ? 'Create your account' : 'Welcome back'}
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                {isSignup ? 'Start exploring with a free account.' : 'Sign in to continue to your viewer library.'}
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 rounded-xl border border-white/10 bg-black/20 p-1">
              <button
                type="button"
                onClick={() => changeMode('login')}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${!isSignup ? 'bg-[#ffd447] text-slate-950' : 'text-slate-400 hover:text-white'}`}
                aria-pressed={!isSignup}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => changeMode('signup')}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${isSignup ? 'bg-[#ffd447] text-slate-950' : 'text-slate-400 hover:text-white'}`}
                aria-pressed={isSignup}
              >
                Sign up
              </button>
            </div>

            {success && (
              <p className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-3 py-2.5 text-sm text-emerald-200" role="status">
                {success}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignup && (
                <label className="block space-y-2 text-sm font-medium text-slate-300">
                  Name
                  <input
                    autoComplete="name"
                    className="w-full rounded-xl border border-white/10 bg-[#111216] px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-[#ffd447]/60 focus:ring-2 focus:ring-[#ffd447]/10"
                    maxLength={80}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your name"
                    required
                    value={name}
                  />
                </label>
              )}
              <label className="block space-y-2 text-sm font-medium text-slate-300">
                Email address
                <input
                  autoComplete="email"
                  className="w-full rounded-xl border border-white/10 bg-[#111216] px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-[#ffd447]/60 focus:ring-2 focus:ring-[#ffd447]/10"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={email}
                />
              </label>
              <PasswordField
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                id="password"
                label="Password"
                onChange={(event) => setPassword(event.target.value)}
                onToggle={() => setShowPassword((visible) => !visible)}
                placeholder={isSignup ? 'At least 8 characters' : 'Your password'}
                value={password}
                visible={showPassword}
              />
              {isSignup && (
                <PasswordField
                  autoComplete="new-password"
                  id="confirm-password"
                  label="Confirm password"
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  onToggle={() => setShowConfirmPassword((visible) => !visible)}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  visible={showConfirmPassword}
                />
              )}

              {error && (
                <p className="rounded-xl border border-rose-400/20 bg-rose-400/[0.07] px-3 py-2.5 text-sm text-rose-200" role="alert">
                  {error}
                </p>
              )}

              <button
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#ffd447] px-4 py-3.5 text-sm font-bold text-slate-950 transition hover:bg-[#ffe174] disabled:cursor-not-allowed disabled:opacity-60"
                disabled={submitting}
                type="submit"
              >
                {submitting ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
                {!submitting && <span aria-hidden="true">→</span>}
              </button>
            </form>

            <p className="mt-5 text-center text-xs leading-5 text-slate-500">
              Your account details are stored securely. Passwords are never saved in plain text.
            </p>
          </section>
        </div>
      </div>
    </main>
  )
}

export default Auth
