import { useMemo } from 'react'
import { BaseChart } from '@innogrid/ui/charts'
import { sliceForecastPoints } from '../model/optimizationPresentation'
import { buildForecastChartOption } from '../model/chartOptions'
import type { ResourceMetricDiagnosis } from '../types/resourceOptimization'

interface ResourceForecastChartProps {
  metric: ResourceMetricDiagnosis
  /** 예측 구간 표시 범위 [startIndex, endIndex] — 3개 카드 공통(FR-021) */
  graphRange: [number, number]
  /** graphRange index의 도메인 — diagnosis.range.dates */
  rangeDates: string[]
}

/**
 * 사용률 예측 차트 (Figma 13:121602 — specs/018 US5).
 * BaseChart(@innogrid/ui/charts — repo 첫 사용, research R-3a)에 raw echarts
 * option을 전달한다. MarkLine/MarkArea는 chart 번들에 등록되어 있다(dist 확인).
 */
export default function ResourceForecastChart({
  metric,
  graphRange,
  rangeDates,
}: ResourceForecastChartProps) {
  const option = useMemo(() => {
    const points = sliceForecastPoints(metric.points, metric.analysisIndex, graphRange, rangeDates)
    return buildForecastChartOption({
      points,
      analysisIndex: metric.analysisIndex,
      threshold: metric.threshold,
    })
  }, [metric, graphRange, rangeDates])

  return (
    <div
      className="h-[150px] w-full"
      role="img"
      aria-label={`${metric.title} 사용률 예측 차트 — 실제(회색 실선)·예측(파란 점선)·예측 범위(파란 영역)·증설 기준 ${metric.threshold}%(빨간 수평선)`}
    >
      <BaseChart option={option} style={{ width: '100%', height: '100%' }} notMerge />
    </div>
  )
}
