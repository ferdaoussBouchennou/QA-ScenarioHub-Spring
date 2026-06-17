interface StatCardProps {
  title: string
  value: number | string
  icon: string
  color: string
  subtitle?: string
}

export function StatCard({ title, value, icon, color, subtitle }: StatCardProps) {
  return (
    <div
      className={`bg-white rounded-lg p-4 shadow-md border-l-4 hover:shadow-lg transition-all`}
      style={{ borderLeftColor: color }}
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wide">{title}</h3>
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm"
          style={{ background: `linear-gradient(135deg, ${color}, ${color}dd)` }}
        >
          <i className={`fas ${icon}`} />
        </div>
      </div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      {subtitle && <div className="text-xs text-gray-500 mt-1">{subtitle}</div>}
    </div>
  )
}
