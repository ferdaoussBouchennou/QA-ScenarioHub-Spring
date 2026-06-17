import { useAuth } from '../context/AuthContext'

export function usePermissions() {
  const { user } = useAuth()
  const role = user?.role

  return {
    isAdmin: role === 'ADMIN',
    isManager: role === 'MANAGER',
    isTesteur: role === 'TESTEUR_JUNIOR',
    canManageProjects: role === 'ADMIN' || role === 'MANAGER',
    canManageCampaigns: role === 'ADMIN' || role === 'MANAGER',
    canValidateScenarios: role === 'ADMIN' || role === 'MANAGER',
    canDeleteProjects: role === 'ADMIN' || role === 'MANAGER',
  }
}
