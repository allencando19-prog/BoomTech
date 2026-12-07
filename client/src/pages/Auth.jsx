import { useState } from 'react'
import { signIn } from '../services/auth.js'

const inputClass = 'w-full rounded-xl border border-white/10 bg-[#111216] px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-[#ffd447]/60 focus:ring-2 focus:ring-[#ffd447]/10'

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
          className={`${inputClass} pr-12`}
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

function Auth({ onAuthenticated, onThemeChange, theme }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    setSubmitting(true)
    try {
      const user = await signIn({ email, password })
      onAuthenticated(user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main data-theme={theme} className="auth-page relative min-h-screen overflow-hidden bg-[#111216] text-slate-100">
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
                Scene
              </span>
            </span>
          </a>
          <button
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-pressed={theme === 'light'}
            className="header-action-button theme-toggle grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-[#ffd447]/30 hover:text-[#ffe58a]"
            onClick={onThemeChange}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            type="button"
          >
            <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
              {theme === 'dark' ? (
                <>
                  <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </>
              ) : (
                <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.6 8.6 0 1 0 20.2 15.1Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              )}
            </svg>
          </button>
        </header>

        <div className="grid flex-1 place-items-center py-12">
          <section className="mx-auto w-full max-w-md rounded-[1.75rem] border border-white/10 bg-[#191a20]/90 p-6 shadow-[0_30px_100px_-40px_rgba(0,0,0,0.9)] backdrop-blur sm:p-8">
            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ffd447]">
                Administrator access
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
                Login
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Sign in with the seeded administrator account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block space-y-2 text-sm font-medium text-slate-300">
                Email address
                <input
                  autoComplete="email"
                  className={inputClass}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                  type="email"
                  value={email}
                />
              </label>
              <PasswordField
                autoComplete="current-password"
                id="password"
                label="Password"
                onChange={(event) => setPassword(event.target.value)}
                onToggle={() => setShowPassword((visible) => !visible)}
                placeholder="Your password"
                value={password}
                visible={showPassword}
              />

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
                {submitting ? 'Please wait…' : 'Log in'}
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
