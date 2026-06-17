import { useEffect, useRef, type ReactNode } from 'react'
import { Chart as ChartJS } from 'chart.js'

interface Props {
  children: ReactNode
  height?: number
}

/**
 * Détruit les instances Chart.js à la désinstallation (nécessaire avec React StrictMode).
 */
export function ChartContainer({ children, height = 200 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    return () => {
      const canvas = containerRef.current?.querySelector('canvas')
      if (!canvas) return
      const chart = ChartJS.getChart(canvas)
      if (chart) {
        chart.destroy()
      }
    }
  }, [])

  return (
    <div ref={containerRef} style={{ height }}>
      {children}
    </div>
  )
}
