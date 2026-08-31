import { CHART_COLORS } from '@innogrid/ui/charts'
import {
  GPU_ALLOCATION_TYPES,
  type GpuDistributionPoint,
  type VmDistributionPoint,
} from '../types/dashboard'
import DistributionChartCard from './DistributionChartCard'

/**
 * 분포 차트 2장 (Figma 1:18011 행).
 *
 * - 카드 제목은 Figma 텍스트를 그대로 쓴다. 두 카드 모두
 *   "VM 기준 분포 (Avg of GPUs)"로 되어 있다(1:14127 — 두 번째 카드도 동일 문구).
 * - 계열 색은 디자인 시스템 차트 팔레트(CHART_COLORS)를 사용해
 *   LineChart와 일관성을 맞춘다(research D-1).
 * - 툴팁은 Figma 1:18053(VM)·1:18070(GPU)의 카드형 구성을 따른다.
 */
const chartColors = CHART_COLORS.light

const tooltipRow = (label: string, value: string): string =>
  `<p class="text-[12px] font-medium text-gray-600">${label}: <span class="text-gray-900">${value}</span></p>`

const tooltipCard = (title: string, rows: string[]): string =>
  `<div class="min-w-[166px] rounded-[4px]">
     <p class="px-4 pt-3.5 text-[13px] font-semibold text-gray-900">${title}</p>
     <div class="flex flex-col gap-1.5 px-4 pb-4 pt-3">${rows.join('')}</div>
   </div>`

const formatVmTooltip = (point: VmDistributionPoint): string => {
  const byType = GPU_ALLOCATION_TYPES.filter((type) => (point.gpuCountByType[type] ?? 0) > 0)
    .map((type) => `${type} ${point.gpuCountByType[type]}`)
    .join(' / ')
  return tooltipCard(point.vmName, [
    tooltipRow('GPU', `${point.gpuCount}개${byType === '' ? '' : ` (${byType})`}`),
    tooltipRow('GPU Utilization', `${point.gpuUtil}%`),
    tooltipRow('VRAM Utilization', `${point.vramUtil}%`),
  ])
}

const formatGpuTooltip = (point: GpuDistributionPoint): string =>
  tooltipCard(`${point.gpuName} (${point.type})`, [
    tooltipRow('가상머신', point.vmName),
    tooltipRow('GPU Utilization', `${point.gpuUtil}%`),
    tooltipRow('VRAM Utilization', `${point.vramUtil}%`),
  ])

interface DistributionSectionProps {
  vmDistribution: VmDistributionPoint[]
  gpuDistribution: GpuDistributionPoint[]
}

export default function DistributionSection({
  vmDistribution,
  gpuDistribution,
}: DistributionSectionProps) {
  const vmSeries = [
    {
      name: 'VM',
      color: chartColors[0],
      points: vmDistribution.map((point) => ({
        x: point.gpuUtil,
        y: point.vramUtil,
        payload: point,
      })),
    },
  ]

  const gpuSeries = GPU_ALLOCATION_TYPES.map((type, index) => ({
    name: type,
    color: chartColors[index % chartColors.length],
    points: gpuDistribution
      .filter((point) => point.type === type)
      .map((point) => ({ x: point.gpuUtil, y: point.vramUtil, payload: point })),
  }))

  return (
    <div className="grid grid-cols-2 gap-3">
      <DistributionChartCard
        title="VM 기준 분포 (Avg of GPUs)"
        xLabel="GPU Utilization"
        yLabel="VRAM Utilization"
        legend={[{ label: 'VM', color: chartColors[0] }]}
        series={vmSeries}
        tooltipFormatter={formatVmTooltip}
      />
      <DistributionChartCard
        title="VM 기준 분포 (Avg of GPUs)"
        xLabel="GPU Utilization"
        yLabel="VRAM Utilization"
        legend={gpuSeries.map((series) => ({ label: series.name, color: series.color }))}
        series={gpuSeries}
        tooltipFormatter={formatGpuTooltip}
      />
    </div>
  )
}
