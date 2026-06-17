import type { ReactNode } from 'react'

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="text-center py-12 text-gray-500">
      <i className="fas fa-inbox fa-2x mb-3 opacity-40" />
      <p>{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
