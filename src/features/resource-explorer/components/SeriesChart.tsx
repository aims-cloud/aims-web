import { useMemo } from 'react'
import { CHART_COLORS, LineChart, type LineChartData } from '@innogrid/ui/charts'
import { formatAxisTime } from '../model/explorerFormat'
import type { MetricSeriesViewModel } from '../types/explorer'
import { WidgetMessage } from './WidgetStateNotice'

interface SeriesChartProps {
  series: MetricSeriesViewModel
  /** 축 라벨 형식 판단용 구간 길이(초) */
  spanSeconds: number
  /** 카드 우상단 슬롯(⋮ 메뉴 등) */
  headerRight?: React.ReactNode
  height?: number
}

/**
 * 시계열 카드 1개 — LineChart(@innogrid/ui/charts, 003 검증 패턴 R-03).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-029: x축 = Unix 초 → HH:mm / MM.DD HH:mm. 계열 = 응답 `series[].name`(없으면 metric 라벨),
 *   시점 합집합을 오름차순으로 만들고 없는 시점·value null은 `null`로 두어 끊김 표시(보간·집계 생성 금지).
 *   단위는 서버 `unit`. `%` 계열만 0~100 도메인.
 */
export default function SeriesChart({ series, spanSeconds, headerRight, height = 220 }: SeriesChartProps) {
  const colors = CHART_COLORS.light
  const { data, valueKeys, valueConfig } = useMemo(() => {
    const keys = series.series.map((entry, index) => entry.name ?? (series.series.length === 1 ? series.name : `series-${index + 1}`))
    const timestamps = Array.from(new Set(series.series.flatMap((entry) => entry.points.map((point) => point.timestamp)))).sort(
      (a, b) => a - b,
    )
    const rows: LineChartData[] = timestamps.map((timestamp) => {
      const row: LineChartData = { time: formatAxisTime(timestamp, spanSeconds) }
      series.series.forEach((entry, index) => {
        const point = entry.points.find((candidate) => candidate.timestamp === timestamp)
        row[keys[index]] = point === undefined ? null : point.value
      })
      return row
    })
    const config = Object.fromEntries(keys.map((key, index) => [key, { name: key, color: colors[index % colors.length], showSymbol: false }]))
    return { data: rows, valueKeys: keys, valueConfig: config }
  }, [series, spanSeconds, colors])

  const isPercent = series.unit === '%'

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-md border border-gray-75 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold text-gray-900">
          {series.name}
          {series.unit !== null && <span className="ml-1 text-[12px] font-medium text-gray-300">({series.unit})</span>}
        </p>
        {headerRight}
      </div>
      <div style={{ height }} className="flex flex-col">
        {data.length === 0 ? (
          <WidgetMessage>표시할 데이터가 없습니다</WidgetMessage>
        ) : (
          <LineChart<LineChartData>
            data={data}
            categoryKey="time"
            valueKeys={valueKeys}
            valueConfig={valueConfig}
            valueDomain={isPercent ? [0, 100] : undefined}
            showLegend={valueKeys.length > 1}
          />
        )}
      </div>
    </div>
  )
}
