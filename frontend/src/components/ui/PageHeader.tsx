import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { LaravelPageHeader } from '../laravel/LaravelPageShell'

interface PageHeaderProps {
  title: string
  subtitle?: string
  icon?: string
  action?: { label: string; to?: string; onClick?: () => void }
  actions?: ReactNode
}

/** @deprecated Préférer LaravelPageHeader — conservé pour compatibilité */
export function PageHeader({ title, subtitle, icon, action, actions }: PageHeaderProps) {
  const actionNodes =
    actions ||
    (action ? (
      action.to ? (
        <Link
          to={action.to}
          className="inline-flex items-center bg-gradient-to-r from-blue-800 to-purple-800 hover:from-blue-700 hover:to-purple-700 text-white font-medium px-4 py-2 rounded-lg shadow text-sm no-underline"
        >
          {action.label}
        </Link>
      ) : (
        <button
          type="button"
          onClick={action.onClick}
          className="inline-flex items-center bg-gradient-to-r from-blue-800 to-purple-800 text-white font-medium px-4 py-2 rounded-lg shadow text-sm border-0 cursor-pointer"
        >
          {action.label}
        </button>
      )
    ) : undefined)

  return <LaravelPageHeader title={title} subtitle={subtitle} icon={icon} actions={actionNodes} />
}
