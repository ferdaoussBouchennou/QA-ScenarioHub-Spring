import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** En-tête aligné sur les pages Blade (text-2xl md:text-3xl, icône blue-800) */
export function LaravelPageHeader({
  title,
  icon,
  subtitle,
  actions,
}: {
  title: string
  icon?: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start mb-5 gap-4">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center m-0">
          {icon && <i className={`fas ${icon} mr-3 text-blue-800`} />}
          {title}
        </h1>
        {subtitle && <p className="text-gray-600 mt-2 mb-0">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2 flex-wrap">{actions}</div>}
    </div>
  )
}

export function LaravelBackButton({ to, label = 'Retour' }: { to: string; label?: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 no-underline transition-colors"
    >
      <i className="fas fa-arrow-left mr-2" />
      {label}
    </Link>
  )
}

export function LaravelPrimaryButton({
  to,
  onClick,
  children,
  icon,
  type = 'button',
}: {
  to?: string
  onClick?: () => void
  children: ReactNode
  icon?: string
  type?: 'button' | 'submit'
}) {
  const className =
    'inline-flex items-center px-4 py-2 bg-blue-700 border border-blue-800 rounded-lg shadow-sm text-sm font-medium text-white hover:bg-blue-600 no-underline border-0 cursor-pointer transition-colors'
  const content = (
    <>
      {icon && <i className={`fas ${icon} mr-2`} />}
      {children}
    </>
  )
  if (to) {
    return (
      <Link to={to} className={className}>
        {content}
      </Link>
    )
  }
  return (
    <button type={type} className={className} onClick={onClick}>
      {content}
    </button>
  )
}

const iconActionStyles = {
  view: 'bg-indigo-100 hover:bg-indigo-200 text-indigo-800',
  edit: 'bg-blue-100 hover:bg-blue-200 text-blue-800',
  delete: 'bg-red-100 hover:bg-red-200 text-red-800',
  toggle: 'bg-gray-100 hover:bg-gray-200 text-gray-800',
} as const

export function LaravelIconAction({
  to,
  onClick,
  icon,
  variant = 'view',
  title,
  type = 'button',
}: {
  to?: string
  onClick?: () => void
  icon: string
  variant?: keyof typeof iconActionStyles
  title?: string
  type?: 'button' | 'submit'
}) {
  const className = `inline-flex items-center justify-center w-7 h-7 text-xs rounded-full transition-all duration-200 shadow-sm hover:shadow-md no-underline ${iconActionStyles[variant]}`
  if (to) {
    return (
      <Link to={to} className={className} title={title}>
        <i className={`fas ${icon} text-xs`} />
      </Link>
    )
  }
  return (
    <button type={type} className={`${className} border-0 cursor-pointer`} onClick={onClick} title={title}>
      <i className={`fas ${icon} text-xs`} />
    </button>
  )
}

export function LaravelListCard({
  title,
  icon,
  children,
  headerExtra,
  compact = false,
}: {
  title: string
  icon?: string
  children: ReactNode
  headerExtra?: ReactNode
  compact?: boolean
}) {
  if (compact) {
    return (
      <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">{children}</div>
    )
  }
  return (
    <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-gray-900 m-0 flex items-center">
          {icon && <i className={`fas ${icon} mr-2 text-blue-600 text-sm`} />}
          {title}
        </h3>
        {headerExtra}
      </div>
      {children}
    </div>
  )
}

export function LaravelFilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6 hover:shadow-lg transition-shadow duration-200">
      <div className="p-4">{children}</div>
    </div>
  )
}

export function LaravelPageShell({ children }: { children: ReactNode }) {
  return <div className="max-w-7xl mx-auto py-0 animate-fade-in">{children}</div>
}

/** Carte formulaire alignée sur les pages Blade (bg-white shadow-md border) */
export function LaravelFormCard({
  children,
  title,
  icon,
}: {
  children: React.ReactNode
  title?: string
  icon?: string
}) {
  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6">
      {title && (
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 m-0 flex items-center">
            {icon && <i className={`fas ${icon} mr-2 text-blue-800`} />}
            {title}
          </h3>
        </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  )
}

export function LaravelFormField({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </label>
      {children}
    </div>
  )
}

export const laravelInputClass =
  'block w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500'

export function LaravelGradientButton({
  to,
  onClick,
  children,
  icon,
  type = 'button',
}: {
  to?: string
  onClick?: () => void
  children: ReactNode
  icon?: string
  type?: 'button' | 'submit'
}) {
  const className =
    'inline-flex items-center bg-gradient-to-r from-blue-800 to-purple-800 hover:from-blue-700 hover:to-purple-700 text-white font-medium px-4 py-2 rounded-lg shadow hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-200 text-sm no-underline border-0 cursor-pointer'
  const content = (
    <>
      {icon ? <i className={`fas ${icon} mr-2`} /> : null}
      {children}
    </>
  )
  if (to) {
    return (
      <Link to={to} className={className}>
        {content}
      </Link>
    )
  }
  return (
    <button type={type} className={className} onClick={onClick}>
      {content}
    </button>
  )
}
