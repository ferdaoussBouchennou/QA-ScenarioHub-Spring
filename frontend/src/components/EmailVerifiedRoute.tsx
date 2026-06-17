import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** Comme le middleware Laravel `verified` */
export function EmailVerifiedRoute() {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) return null

  const onVerifyPage = location.pathname === '/verify-email'
  if (!user.emailVerifiedAt && !onVerifyPage) {
    return <Navigate to="/verify-email" replace />
  }

  if (user.emailVerifiedAt && onVerifyPage) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
