import type { ReactNode } from 'react'

interface LaravelStatCardProps {
  title: string
  value: string | number
  subtitle?: ReactNode
  borderClass: string
  icon: string
  iconGradient: string
}

export function LaravelStatCard({
  title,
  value,
  subtitle,
  borderClass,
  icon,
  iconGradient,
}: LaravelStatCardProps) {
  return (
    <div
      className={`bg-white rounded-lg p-4 shadow-md border-l-4 ${borderClass} hover:shadow-lg hover:-translate-y-1 transition-all duration-300`}
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide m-0">{title}</h3>
        <div className={`w-8 h-8 bg-gradient-to-r ${iconGradient} rounded-lg flex items-center justify-center`}>
          <i className={`fas ${icon} text-white text-sm`} />
        </div>
      </div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      {subtitle ? <div className="text-xs text-gray-500 mt-1">{subtitle}</div> : null}
    </div>
  )
}
