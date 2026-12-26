import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { authService } from '../services/auth.service'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [devUrl, setDevUrl] = useState('')

  const onSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await authService.requestRecovery(email)
      setDevUrl(res?.devPreview?.resetUrl || '')
      setDone(true)
    } catch {
      setDone(true) // never reveal whether the account exists
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <h1 className="font-display text-[28px] leading-tight text-ink">Reset password</h1>
      {done ? (
        <div className="mt-3 space-y-3 text-[13px] text-muted">
          <p>If an account exists for that email, a reset link is on its way.</p>
          {devUrl && (
            <p className="break-all rounded-md border border-hairline bg-surface-strong p-2 font-mono text-[12px] text-ink-soft">
              Dev link:{' '}
              <a href={devUrl} className="text-accent hover:underline">
                {devUrl}
              </a>
            </p>
          )}
          <Link to="/login" className="inline-block text-accent hover:underline">
            Back to sign in
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-1 text-[13px] text-muted">
            We'll email you a link to set a new password.
          </p>
          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <Input
              label="Email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" className="w-full" loading={busy}>
              Send reset link
            </Button>
            <Link
              to="/login"
              className="block text-center text-[12px] text-muted hover:text-ink"
            >
              Back to sign in
            </Link>
          </form>
        </>
      )}
    </div>
  )
}
