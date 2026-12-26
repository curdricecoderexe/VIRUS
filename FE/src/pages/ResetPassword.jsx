import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { authService } from '../services/auth.service'

export function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') || ''
  const email = params.get('email') || ''

  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const invalidLink = !token || !email

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (pw !== confirm) {
      setError('Passwords do not match')
      return
    }
    setBusy(true)
    try {
      await authService.resetPassword({ token, email, newPassword: pw })
      setDone(true)
      setTimeout(() => navigate('/login', { replace: true }), 1500)
    } catch (err) {
      setError(err.message || 'Could not reset password')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <h1 className="font-display text-[28px] leading-tight text-ink">Set a new password</h1>

      {invalidLink ? (
        <p className="mt-2 text-[13px] text-danger">
          This reset link is incomplete.{' '}
          <Link to="/forgot-password" className="text-accent hover:underline">
            Request a new one
          </Link>
          .
        </p>
      ) : done ? (
        <p className="mt-2 text-[13px] text-success">
          Password updated — redirecting to sign in…
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <p className="text-[13px] text-muted">
            For <span className="text-ink-soft">{email}</span>
          </p>
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            hint="At least 10 characters"
            required
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
          {error && <p className="text-[13px] text-danger">{error}</p>}
          <Button type="submit" className="w-full" loading={busy}>
            Update password
          </Button>
        </form>
      )}
    </div>
  )
}
