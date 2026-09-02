import { CHART_COLORS, LineChart } from '@innogrid/ui/charts'
import type { MetricSeriesViewModel } from '../types/explorer'

interface SeriesChartProps {
  series: MetricSeriesViewModel
}

/**
 * 시계열 카드 1개 — LineChart(@innogrid/ui/charts, 003 검증 패턴 R-03).
 * 노드·가상머신 개요의 모니터링 요약이 공용한다(009에서 NodeOverview 내부 함수를 추출).
 */
export default function SeriesChart({ series }: SeriesChartProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-md border border-gray-75 bg-white p-4">
      <p className="text-[13px] font-semibold text-gray-900">{series.name}</p>
      <div className="h-[220px]">
        <LineChart<{ time: string; value: number }>
          data={series.points}
          categoryKey="time"
          valueKeys={['value']}
          valueConfig={{
            value: { name: series.name, color: CHART_COLORS.light[0], showSymbol: false },
          }}
          valueDomain={series.unit === '%' ? [0, 100] : undefined}
        />
      </div>
    </div>
  )
}
