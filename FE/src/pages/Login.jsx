import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'

// Dev-only convenience: the seeded owner account (BE/.env OWNER_EMAIL / OWNER_PASSWORD).
// Stripped from production builds by the `import.meta.env.DEV` guard below.
const DEV_CREDENTIALS = { email: 'sriramofficial.sit@gmail.com', password: 'personalos-dev-2026' }

// Dev-only demo admin (FE/.env VITE_DEMO_ADMIN_EMAIL / VITE_DEMO_ADMIN_PASSWORD).
// Read from env so the password never lands in source; button hides if unset.
const DEMO_ADMIN_CREDENTIALS = {
  email: import.meta.env.VITE_DEMO_ADMIN_EMAIL || '',
  password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || '',
}
const HAS_DEMO_ADMIN = Boolean(DEMO_ADMIN_CREDENTIALS.email && DEMO_ADMIN_CREDENTIALS.password)

/** Turn an API/network error into something a person can act on. */
function errorMessage(err, fallback = 'Sign in failed') {
  if (err?.code === 'NETWORK' || err?.status === 0) {
    return "Can't reach the server. Is the API running on port 4000?"
  }
  if (err?.status === 429) return 'Too many attempts — wait a minute and try again.'
  if (err?.status >= 500) return 'The server hit an error. Check the API logs.'
  return err?.message || fallback
}

export function Login() {
  const { login, complete2fa } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const [form, setForm] = useState({ email: '', password: '' })
  const [mfa, setMfa] = useState(null) // { mfaToken } once the password step passes
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const submitPassword = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await login(form)
      if (res?.mfaRequired) {
        setMfa({ mfaToken: res.mfaToken })
      } else {
        navigate(from, { replace: true })
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const submitCode = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await complete2fa({ mfaToken: mfa.mfaToken, code })
      navigate(from, { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Invalid code'))
    } finally {
      setBusy(false)
    }
  }

  if (mfa) {
    return (
      <div>
        <h1 className="font-display text-[28px] leading-tight text-ink">Two-factor authentication</h1>
        <p className="mt-1 text-[13px] text-muted">
          Enter the 6-digit code from your authenticator app, or a backup code.
        </p>
        <form onSubmit={submitCode} className="mt-5 space-y-4">
          <Input
            label="Authentication code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
          {error && <p className="text-[13px] text-danger">{error}</p>}
          <Button type="submit" className="w-full" loading={busy}>
            Verify
          </Button>
          <button
            type="button"
            className="w-full text-center text-[12px] text-muted hover:text-ink"
            onClick={() => {
              setMfa(null)
              setCode('')
              setError('')
            }}
          >
            Back to sign in
          </button>
        </form>
      </div>
    )
  }

  return (
    <div>
      <h1 className="font-display text-[28px] leading-tight text-ink">Sign in</h1>
      <p className="mt-1 text-[13px] text-muted">Private access to your PersonalOS.</p>

      <form onSubmit={submitPassword} className="mt-5 space-y-4">
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder={import.meta.env.DEV ? DEV_CREDENTIALS.email : undefined}
          value={form.email}
          onChange={onChange}
          required
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder={import.meta.env.DEV ? DEV_CREDENTIALS.password : undefined}
          value={form.password}
          onChange={onChange}
          required
        />
        {error && <p className="text-[13px] text-danger">{error}</p>}
        <Button type="submit" className="w-full" loading={busy}>
          Sign in
        </Button>
      </form>

      {import.meta.env.DEV && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => setForm(DEV_CREDENTIALS)}
            className="flex-1 rounded-md border border-dashed border-hairline-strong py-1.5 text-center text-[11px] text-muted-soft hover:text-ink"
          >
            Dev: fill owner credentials
          </button>
          {HAS_DEMO_ADMIN && (
            <button
              type="button"
              onClick={() => setForm(DEMO_ADMIN_CREDENTIALS)}
              className="flex-1 rounded-md border border-dashed border-hairline-strong py-1.5 text-center text-[11px] text-muted-soft hover:text-ink"
            >
              Dev: fill demo admin
            </button>
          )}
        </div>
      )}

      <div className="mt-4 text-center">
        <Link to="/forgot-password" className="text-[12px] text-accent hover:underline">
          Forgot your password?
        </Link>
      </div>
    </div>
  )
}
