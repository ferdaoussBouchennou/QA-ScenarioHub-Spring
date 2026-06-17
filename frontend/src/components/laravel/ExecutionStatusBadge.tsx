import { normalizeExecutionStatus } from '../../utils/status'

const config: Record<string, { label: string; icon: string; className: string }> = {
  PASSED: { label: 'Réussie', icon: 'fa-check', className: 'bg-green-100 text-green-800' },
  FAILED: { label: 'Échouée', icon: 'fa-times', className: 'bg-red-100 text-red-800' },
  BLOCKED: { label: 'Bloquée', icon: 'fa-exclamation-triangle', className: 'bg-orange-100 text-orange-800' },
  SKIPPED: { label: 'Ignorée', icon: 'fa-minus', className: 'bg-gray-100 text-gray-800' },
}

/** Badge statut exécution — comme admin/executions/index.blade.php */
export function ExecutionStatusBadge({ status }: { status: string }) {
  const normalized = normalizeExecutionStatus(status)
  const c = config[normalized] || { label: status, icon: 'fa-circle', className: 'bg-gray-100 text-gray-800' }
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${c.className}`}>
      <i className={`fas ${c.icon} mr-1 text-[10px]`} />
      {c.label}
    </span>
  )
}
