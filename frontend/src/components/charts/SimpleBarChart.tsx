import { Bar } from 'react-chartjs-2'
import { ChartContainer } from './ChartContainer'
import './chartSetup'

interface Props {
  labels: string[]
  values: number[]
  label?: string
  color?: string
  height?: number
}

export function SimpleBarChart({
  labels,
  values,
  label = 'Valeurs',
  color = 'rgb(99, 102, 241)',
  height = 200,
}: Props) {
  return (
    <ChartContainer height={height}>
      <Bar
        data={{
          labels,
          datasets: [{ label, data: values, backgroundColor: color }],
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
