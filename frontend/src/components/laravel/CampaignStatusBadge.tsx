import { normalizeCampaignStatus } from '../../utils/status'

const config: Record<string, { label: string; className: string }> = {
  PLANNED: { label: 'Planifiée', className: 'bg-yellow-100 text-yellow-800' },
  IN_PROGRESS: { label: 'En cours', className: 'bg-blue-100 text-blue-800' },
  COMPLETED: { label: 'Terminée', className: 'bg-green-100 text-green-800' },
  CANCELLED: { label: 'Annulée', className: 'bg-gray-100 text-gray-800' },
}

export function CampaignStatusBadge({ status }: { status: string }) {
  const normalized = normalizeCampaignStatus(status)
  const c = config[normalized] || { label: status, className: 'bg-gray-100 text-gray-800' }
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium ${c.className}`}>
      {c.label}
    </span>
  )
}
