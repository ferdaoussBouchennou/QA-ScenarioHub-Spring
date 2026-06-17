import { Line } from 'react-chartjs-2'
import { ChartContainer } from './ChartContainer'
import './chartSetup'

export interface ExecutionsChartPoint {
  date: string
  total: number
  passed: number
  failed: number
}

interface Props {
  labels: string[]
  data: ExecutionsChartPoint[]
  height?: number
}

export function ExecutionsLineChart({ labels, data, height = 200 }: Props) {
  const chartData = {
    labels,
    datasets: [
      {
        label: 'Total',
        data: data.map((d) => d.total),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.1,
      },
      {
        label: 'Réussies',
        data: data.map((d) => d.passed),
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.1,
      },
      {
        label: 'Échouées',
        data: data.map((d) => d.failed),
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        tension: 0.1,
      },
    ],
  }

  return (
    <ChartContainer height={height}>
      <Line
        data={chartData}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          scales: { y: { beginAtZero: true } },
        }}
      />
    </ChartContainer>
  )
}
