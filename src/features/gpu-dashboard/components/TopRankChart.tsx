import { useMemo } from 'react'
import { CHART_COLORS, LineChart, type LineChartData } from '@innogrid/ui/charts'
import type { GpuMetric } from '../api/gpuDashboardApi'
import { formatHm } from '../model/gpuDashboardFormat'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import type { TrendSeries } from '../types/dashboard'
import { WidgetError, WidgetMessage } from './WidgetStateNotice'

/**
 * Top5 차트 보기 — innogrid-ui LineChart 사용 (research D-8, LNC-*).
 * 툴팁은 Figma 1:21883의 범례형(제목 + 색 원·라벨·우측 값)을 customTooltip으로 재현한다.
 *
 * GPU-DASHBOARD-API-UI-DIFF-016: 시계열은 `/trends` 응답만 그린다. 계열 = trends name, X = timestamp 합집합(오름차순),
 *   해당 시점 값이 없는 계열은 `null`로 두어 끊김으로 표시(보간·집계값 생성 금지). LineChart는 connectNulls 옵션이 없고
 *   null을 끊김으로 처리한다.
 * GPU-DASHBOARD-API-UI-DIFF-022: 빈 배열 = "표시할 데이터가 없습니다"(미수집 아님).
 */
interface TopRankChartProps {
  series: TrendSeries[] | undefined
  status: WidgetStatus
  metric: GpuMetric
}

const isUtilization = (metric: GpuMetric) => metric === 'GPU_UTILIZATION' || metric === 'VRAM_UTILIZATION'

export default function TopRankChart({ series, status, metric }: TopRankChartProps) {
  const colors = CHART_COLORS.light

  const { data, valueKeys, valueConfig } = useMemo(() => {
    const list = series ?? []
    const keys = list.map((entry, index) => entry.name ?? entry.id ?? `series-${index}`)
    const timestamps = Array.from(
      new Set(list.flatMap((entry) => entry.points.map((point) => point.timestamp))),
    ).sort((a, b) => a - b)
    const rows: LineChartData[] = timestamps.map((timestamp) => {
      const row: LineChartData = { time: formatHm(timestamp) }
      list.forEach((entry, index) => {
        const point = entry.points.find((candidate) => candidate.timestamp === timestamp)
        row[keys[index]] = point === undefined ? null : point.value
      })
      return row
    })
    const config = Object.fromEntries(
      keys.map((key, index) => [key, { name: key, color: colors[index % colors.length], showSymbol: false }]),
    )
    return { data: rows, valueKeys: keys, valueConfig: config }
  }, [series, colors])

  return (
    <div className="flex h-[402px] flex-col px-5 pb-5">
      {status.isPending ? (
        <WidgetMessage>불러오는 중</WidgetMessage>
      ) : series === undefined ? (
        <WidgetError status={status} fill />
      ) : data.length === 0 ? (
        <WidgetMessage>표시할 데이터가 없습니다</WidgetMessage>
      ) : (
        <LineChart<LineChartData>
          data={data}
          categoryKey="time"
          valueKeys={valueKeys}
          valueConfig={valueConfig}
          valueDomain={isUtilization(metric) ? [0, 100] : undefined}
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
                      <span className="shrink-0 text-[12px] font-medium text-gray-900">{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          }}
        />
      )}
    </div>
  )
}
