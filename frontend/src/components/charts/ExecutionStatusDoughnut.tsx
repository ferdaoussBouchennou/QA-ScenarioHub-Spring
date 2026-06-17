import { Doughnut } from 'react-chartjs-2'
import { ChartContainer } from './ChartContainer'
import './chartSetup'
import type { ExecutionStatus } from '../../types/models'

const STATUS_COLORS: Record<ExecutionStatus, string> = {
  PASSED: 'rgb(34, 197, 94)',
  FAILED: 'rgb(239, 68, 68)',
  BLOCKED: 'rgb(234, 179, 8)',
  SKIPPED: 'rgb(148, 163, 184)',
}

const STATUS_LABELS: Record<ExecutionStatus, string> = {
  PASSED: 'Réussies',
  FAILED: 'Échouées',
  BLOCKED: 'Bloquées',
  SKIPPED: 'Ignorées',
}

interface Props {
  counts: Partial<Record<ExecutionStatus, number>>
  height?: number
}

export function ExecutionStatusDoughnut({ counts, height = 220 }: Props) {
  const keys = (Object.keys(STATUS_LABELS) as ExecutionStatus[]).filter((k) => (counts[k] ?? 0) > 0)
  if (keys.length === 0) {
    return <p className="text-sm text-gray-500 text-center py-8">Aucune exécution</p>
  }

  return (
    <ChartContainer height={height}>
      <Doughnut
        data={{
          labels: keys.map((k) => STATUS_LABELS[k]),
          datasets: [
            {
              data: keys.map((k) => counts[k] ?? 0),
              backgroundColor: keys.map((k) => STATUS_COLORS[k]),
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom' } },
        }}
      />
    </ChartContainer>
  )
}
