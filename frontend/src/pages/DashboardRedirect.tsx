import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function DashboardRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />

  switch (user.role) {
    case 'ADMIN':
      return <Navigate to="/admin/dashboard" replace />
    case 'MANAGER':
      return <Navigate to="/manager/dashboard" replace />
    default:
      return <Navigate to="/testeur/dashboard" replace />
  }
}
