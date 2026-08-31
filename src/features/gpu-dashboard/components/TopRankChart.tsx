import { CHART_COLORS, LineChart } from '@innogrid/ui/charts'
import type { TopRankCardData, TopRankSeriesPoint } from '../types/dashboard'

/**
 * Top5 차트 보기 — innogrid-ui LineChart 사용 (research D-8, LNC-*).
 * 툴팁은 Figma 1:21883의 범례형(제목 + 색 원·라벨·우측 값)을 customTooltip으로 재현한다.
 */
interface TopRankChartProps {
  data: TopRankCardData
}

export default function TopRankChart({ data }: TopRankChartProps) {
  const colors = CHART_COLORS.light
  const valueKeys = data.items.map((item) => item.name)
  const valueConfig = Object.fromEntries(
    data.items.map((item, index) => [
      item.name,
      { name: item.name, color: colors[index % colors.length], showSymbol: false },
    ]),
  )
  const isPercent = data.items.every((item) => item.unit === '%')

  return (
    <div className="h-[402px] px-5 pb-5">
      <LineChart<TopRankSeriesPoint>
        data={data.series}
        categoryKey="time"
        valueKeys={valueKeys}
        valueConfig={valueConfig}
        valueDomain={isPercent ? [0, 100] : undefined}
        customTooltip={({ data: tooltipData, header }) => {
          const rows = tooltipData.flatMap((entry) => ('items' in entry ? entry.items : [entry]))
          return (
            <div className="min-w-[200px] rounded-[4px] border border-gray-100 bg-white shadow-[0px_3px_10px_0px_rgba(0,0,0,0.15)]">
              {header !== undefined && (
                <p className="px-4 pt-3.5 text-[13px] font-semibold text-gray-900">{header}</p>
              )}
              <div className="flex flex-col gap-1 px-4 py-4">
                {rows.map((row) => (
                  <div key={row.label} className="flex items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-gray-600">
                      {row.label}
                    </span>
                    <span className="shrink-0 text-[12px] font-medium text-gray-900">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        }}
      />
    </div>
  )
}
