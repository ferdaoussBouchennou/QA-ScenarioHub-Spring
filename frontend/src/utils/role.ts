import type { UserRole } from '../types/models'

export function rolePrefix(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return '/admin'
    case 'MANAGER':
      return '/manager'
    default:
      return '/testeur'
  }
}

export function prefixFromPath(pathname: string): string {
  if (pathname.startsWith('/admin')) return '/admin'
  if (pathname.startsWith('/manager')) return '/manager'
  return '/testeur'
}
