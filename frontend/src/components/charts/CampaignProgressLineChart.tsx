import { Line } from 'react-chartjs-2'
import { ChartContainer } from './ChartContainer'
import './chartSetup'
import type { TestExecution } from '../../types/models'
import { normalizeExecutionStatus } from '../../utils/status'

interface Props {
  executions: TestExecution[]
  height?: number
}

/** Progression cumulée des exécutions réussies dans le temps (comme Laravel progressChart). */
export function CampaignProgressLineChart({ executions, height = 260 }: Props) {
  const byDay = new Map<string, { total: number; passed: number }>()

  for (const ex of executions) {
    const day = ex.executedAt
      ? new Date(ex.executedAt).toLocaleDateString('fr-FR')
      : ex.createdAt
        ? new Date(ex.createdAt).toLocaleDateString('fr-FR')
        : null
    if (!day) continue
    const cur = byDay.get(day) ?? { total: 0, passed: 0 }
    cur.total++
    if (normalizeExecutionStatus(ex.status) === 'PASSED') cur.passed++
    byDay.set(day, cur)
  }

  const labels = [...byDay.keys()].sort((a, b) => {
    const [da, db] = [a.split('/').reverse().join('-'), b.split('/').reverse().join('-')]
    return da.localeCompare(db)
  })

  if (labels.length === 0) {
    return <p className="text-sm text-gray-500 text-center py-8">Pas assez de données pour le graphique</p>
  }

  let cumulativePassed = 0
  const cumulative = labels.map((label) => {
    cumulativePassed += byDay.get(label)!.passed
    return cumulativePassed
  })

  return (
    <ChartContainer height={height}>
      <Line
        data={{
          labels,
          datasets: [
            {
              label: 'Exécutions réussies (cumul)',
              data: cumulative,
              borderColor: 'rgb(34, 197, 94)',
              backgroundColor: 'rgba(34, 197, 94, 0.15)',
              fill: true,
              tension: 0.2,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          scales: { y: { beginAtZero: true } },
        }}
      />
    </ChartContainer>
  )
}
