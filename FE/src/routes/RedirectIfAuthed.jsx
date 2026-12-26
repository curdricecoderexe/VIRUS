import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { FullPageSpinner } from '../components/ui/Spinner'

/** Keep signed-in users out of /login, /forgot-password, etc. */
export function RedirectIfAuthed({ children }) {
  const { status } = useAuth()
  if (status === 'loading') return <FullPageSpinner />
  if (status === 'authed') return <Navigate to="/" replace />
  return children
}
