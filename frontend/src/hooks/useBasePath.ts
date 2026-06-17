import { useLocation } from 'react-router-dom'
import { prefixFromPath } from '../utils/role'

export function useBasePath(): string {
  const { pathname } = useLocation()
  return prefixFromPath(pathname)
}
