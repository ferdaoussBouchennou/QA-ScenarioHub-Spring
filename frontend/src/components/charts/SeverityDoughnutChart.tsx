import { Doughnut } from 'react-chartjs-2'
import { ChartContainer } from './ChartContainer'
import './chartSetup'

const SEVERITY_COLORS: Record<string, string> = {
  critical: 'rgb(239, 68, 68)',
  high: 'rgb(249, 115, 22)',
  medium: 'rgb(234, 179, 8)',
  low: 'rgb(34, 197, 94)',
}

const SEVERITY_LABELS: Record<string, string> = {
  critical: 'Critique',
  high: 'Élevée',
  medium: 'Moyenne',
  low: 'Faible',
}

interface Props {
  bugsBySeverity: Record<string, number>
  height?: number
}

export function SeverityDoughnutChart({ bugsBySeverity, height = 200 }: Props) {
  const keys = Object.keys(bugsBySeverity).filter((k) => bugsBySeverity[k] > 0)
  const labels = keys.map((k) => SEVERITY_LABELS[k] ?? k)
  const values = keys.map((k) => bugsBySeverity[k])
  const colors = keys.map((k) => SEVERITY_COLORS[k] ?? 'rgb(148, 163, 184)')

  if (values.length === 0) {
    return <p className="text-sm text-gray-500 text-center py-8">Aucun bug enregistré</p>
  }

  return (
    <ChartContainer height={height}>
      <Doughnut
        data={{
          labels,
          datasets: [{ data: values, backgroundColor: colors }],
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
