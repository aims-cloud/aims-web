import { useMemo } from 'react'
import { BaseChart } from '@innogrid/ui/charts'
import { buildTrendChartOption } from '../model/chartOptions'
import type { ResourceMetricDiagnosis } from '../types/resourceOptimization'

/**
 * 증설 예측 시점 rich Tooltip content (Figma 13:121849 — specs/018 US6).
 * 예측 날짜·남은 기간과 미니 추세 그래프(추세선·임계선·교차 지점·분석일/예측일)를
 * 표시한다. 값은 선택 자원·metric별 fixture(FR-017), 그래프도 BaseChart(직접 SVG 금지).
 */
export default function ScaleUpForecastTooltip({ metric }: { metric: ResourceMetricDiagnosis }) {
  const option = useMemo(
    () => buildTrendChartOption(metric.scaleUp, metric.threshold),
    [metric],
  )

  return (
    <div className="flex w-[200px] flex-col gap-1 py-1">
      <p className="text-[13px] font-semibold text-gray-900">증설 예측 시점</p>
      <p className="text-xs font-medium text-gray-400">
        예측일 : {metric.scaleUp.predictedDate} ({metric.scaleUp.description})
      </p>
      <div
        className="h-[130px] w-full"
        role="img"
        aria-label={`${metric.title} 증설 추세 — 추세선(초록)이 증설 기준 ${metric.threshold}%(빨간 수평선)와 만나는 예상 지점`}
      >
        <BaseChart option={option} style={{ width: '100%', height: '100%' }} notMerge />
      </div>
    </div>
  )
}
