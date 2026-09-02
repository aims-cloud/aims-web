import { CHART_COLORS, LineChart } from '@innogrid/ui/charts'
import type { ReportChart } from '../types/report'

interface ReportChartCardProps {
  chart: ReportChart
}

/**
 * 개별 리소스 차트 카드 1개 (Figma 10:105357 — 헤더 44px + LineChart + 하단 범례 박스).
 * LineChart는 resource-explorer SeriesChart 선례(@innogrid/ui/charts, 003 검증) —
 * y축 0~100(%), 색은 CHART_COLORS.light.
 */
export default function ReportChartCard({ chart }: ReportChartCardProps) {
  // points(values 배열) → LineChart data 행({category, [계열명]: 값}) 변환
  const data = chart.points.map((point) => {
    const row: Record<string, string | number> = { category: point.category }
    chart.seriesNames.forEach((name, index) => {
      row[name] = point.values[index] ?? 0
    })
    return row
  })

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-md border border-gray-75 bg-white">
      <div className="flex h-11 shrink-0 items-center border-b border-gray-50 bg-gray-10 px-4">
        <p className="text-sm font-semibold text-gray-900">{chart.title}</p>
      </div>
      <div className="flex flex-col gap-4 p-6">
        <div className="h-[195px]">
          <LineChart
            data={data}
            categoryKey="category"
            valueKeys={chart.seriesNames}
            valueConfig={Object.fromEntries(
              chart.seriesNames.map((name, index) => [
                name,
                { name, color: CHART_COLORS.light[index], showSymbol: false },
              ]),
            )}
            valueDomain={[0, 100]}
            valueFormatter={(value: number) => `${value}%`}
            showLegend={false}
          />
        </div>
        {/* 하단 범례 박스 (Figma graph_components — bg gray-10 rounded-6) */}
        <div className="flex items-center gap-3.5 rounded-md bg-gray-10 px-4 py-3">
          {chart.seriesNames.map((name, index) => (
            <div key={name} className="flex items-center gap-2.5">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: CHART_COLORS.light[index] }}
              />
              <span className="text-[13px] text-gray-600">{name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
