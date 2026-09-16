import { CHART_COLORS } from '@innogrid/ui/charts'
import { EMPTY_VALUE, displayNumber } from '../model/gpuDashboardFormat'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import type { DistributionPoint } from '../types/dashboard'
import DistributionChartCard from './DistributionChartCard'
import type { ScatterSeriesData } from './ScatterChart'

/**
 * 분포 차트 2장 (Figma 1:18011 행).
 *
 * - 카드 제목은 Figma 텍스트를 그대로 쓴다. 두 카드 모두
 *   "VM 기준 분포 (Avg of GPUs)"로 되어 있다(1:14127 — 두 번째 카드도 동일 문구).
 * - 계열 색은 디자인 시스템 차트 팔레트(CHART_COLORS)를 사용한다(research D-1).
 * - 툴팁은 Figma 1:18053(VM)·1:18070(GPU)의 카드형 구성을 따른다.
 *
 * GPU-DASHBOARD-API-UI-DIFF-011: VM 툴팁 "GPU: 4개 (PassThrough 3 / MIG 1)" ↔ `gpuCount`만 → "GPU: N개".
 * GPU-DASHBOARD-API-UI-DIFF-012: 카드2 개별 GPU 3계열(PassThrough·MIG·vGPU) 산점도 ↔ `gpuTypeDistribution`(유형별 집계) →
 *   점 1개 = 유형 1개, 범례 = 서버 유형명, 툴팁 = 유형명·GPU N개·Util. 개별 GPU 이름·소속 VM 없음. 클라이언트 합산 없음.
 * GPU-DASHBOARD-API-UI-DIFF-022: util이 null인 포인트는 제외(축·범례 유지). 빈 배열 = 빈 차트.
 */
const chartColors = CHART_COLORS.light

const tooltipRow = (label: string, value: string): string =>
  `<p class="text-[12px] font-medium text-gray-600">${label}: <span class="text-gray-900">${value}</span></p>`

const tooltipCard = (title: string, rows: string[]): string =>
  `<div class="min-w-[166px] rounded-[4px]">
     <p class="px-4 pt-3.5 text-[13px] font-semibold text-gray-900">${title}</p>
     <div class="flex flex-col gap-1.5 px-4 pb-4 pt-3">${rows.join('')}</div>
   </div>`

const formatTooltip = (point: DistributionPoint): string =>
  tooltipCard(point.name ?? EMPTY_VALUE, [
    tooltipRow('GPU', `${displayNumber(point.gpuCount)}개`),
    tooltipRow('GPU Utilization', `${displayNumber(point.gpuUtil)}%`),
    tooltipRow('VRAM Utilization', `${displayNumber(point.vramUtil)}%`),
  ])

const toPoints = (list: DistributionPoint[]) =>
  list.flatMap((point) =>
    point.gpuUtil === null || point.vramUtil === null
      ? []
      : [{ x: point.gpuUtil, y: point.vramUtil, payload: point }],
  )

interface DistributionSectionProps {
  vmDistribution: DistributionPoint[] | undefined
  typeDistribution: DistributionPoint[] | undefined
  status: WidgetStatus
}

export default function DistributionSection({
  vmDistribution,
  typeDistribution,
  status,
}: DistributionSectionProps) {
  const vmSeries: ScatterSeriesData<DistributionPoint>[] = [
    { name: 'VM', color: chartColors[0], points: toPoints(vmDistribution ?? []) },
  ]

  const typeSeries: ScatterSeriesData<DistributionPoint>[] = (typeDistribution ?? []).map((point, index) => ({
    name: point.name ?? point.id,
    color: chartColors[index % chartColors.length],
    points: toPoints([point]),
  }))

  return (
    <div className="grid grid-cols-2 gap-3">
      <DistributionChartCard
        title="VM 기준 분포 (Avg of GPUs)"
        xLabel="GPU Utilization"
        yLabel="VRAM Utilization"
        legend={[{ label: 'VM', color: chartColors[0] }]}
        series={vmSeries}
        tooltipFormatter={formatTooltip}
        status={status}
      />
      <DistributionChartCard
        title="VM 기준 분포 (Avg of GPUs)"
        xLabel="GPU Utilization"
        yLabel="VRAM Utilization"
        legend={typeSeries.map((series) => ({ label: series.name, color: series.color }))}
        series={typeSeries}
        tooltipFormatter={formatTooltip}
        status={status}
      />
    </div>
  )
}
