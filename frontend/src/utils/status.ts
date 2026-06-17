import type { CampaignStatus, ExecutionStatus, ValidationStatus } from '../types/models'

export function normalizeExecutionStatus(status: string): ExecutionStatus {
  const s = status.toLowerCase().replace(/-/g, '_')
  if (s === 'passed') return 'PASSED'
  if (s === 'failed') return 'FAILED'
  if (s === 'blocked') return 'BLOCKED'
  if (s === 'skipped') return 'SKIPPED'
  return status.toUpperCase() as ExecutionStatus
}

export function normalizeCampaignStatus(status: string): CampaignStatus {
  const s = status.toLowerCase()
  if (s === 'planned') return 'PLANNED'
  if (s === 'in_progress') return 'IN_PROGRESS'
  if (s === 'completed') return 'COMPLETED'
  if (s === 'cancelled') return 'CANCELLED'
  return status.toUpperCase() as CampaignStatus
}

export function normalizeValidationStatus(status: string): ValidationStatus {
  const s = status.toLowerCase()
  if (s === 'pending') return 'PENDING'
  if (s === 'validated') return 'VALIDATED'
  if (s === 'rejected') return 'REJECTED'
  return status.toUpperCase() as ValidationStatus
}

export function countExecutionsByStatus(
  executions: { status: string }[],
): Partial<Record<ExecutionStatus, number>> {
  const counts: Partial<Record<ExecutionStatus, number>> = {}
  for (const ex of executions) {
    const key = normalizeExecutionStatus(ex.status)
    counts[key] = (counts[key] ?? 0) + 1
  }
  return counts
}
