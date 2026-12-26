import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { FullPageSpinner } from '../components/ui/Spinner'

/**
 * Gate for authenticated areas. While the session is being checked we show a
 * spinner rather than flashing the login screen.
 *
 * `VITE_AUTH_BYPASS=true` in FE/.env skips the check entirely — for isolated
 * UI work without a running API. Never enable it in a deployed build.
 */
export function ProtectedRoute({ children }) {
  const { status } = useAuth()
  const location = useLocation()

  if (import.meta.env.VITE_AUTH_BYPASS === 'true') return children
  if (status === 'loading') return <FullPageSpinner />
  if (status !== 'authed') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return children
}
