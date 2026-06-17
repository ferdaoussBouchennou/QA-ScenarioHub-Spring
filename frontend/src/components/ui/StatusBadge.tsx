import type { CampaignStatus, ExecutionStatus, ValidationStatus } from '../../types/models'
import { LABELS } from '../../api/services'

const colors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  pending: 'bg-yellow-100 text-yellow-800',
  VALIDATED: 'bg-green-100 text-green-800',
  validated: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  rejected: 'bg-red-100 text-red-800',
  PLANNED: 'bg-yellow-100 text-yellow-800',
  planned: 'bg-yellow-100 text-yellow-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
  in_progress: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-green-100 text-green-800',
  completed: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-gray-100 text-gray-600',
  cancelled: 'bg-gray-100 text-gray-600',
  PASSED: 'bg-green-100 text-green-800',
  passed: 'bg-green-100 text-green-800',
  FAILED: 'bg-red-100 text-red-800',
  failed: 'bg-red-100 text-red-800',
  BLOCKED: 'bg-amber-100 text-amber-800',
  blocked: 'bg-amber-100 text-amber-800',
  SKIPPED: 'bg-slate-100 text-slate-600',
  skipped: 'bg-slate-100 text-slate-600',
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-600',
}

export function StatusBadge({ status }: { status: string }) {
  const label =
    LABELS.validationStatus[status as ValidationStatus] ||
    LABELS.campaignStatus[status as CampaignStatus] ||
    LABELS.executionStatus[status as ExecutionStatus] ||
    status
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-700'}`}>
      {label}
    </span>
  )
}
