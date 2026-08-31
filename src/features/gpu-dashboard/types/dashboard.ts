/**
 * GPU 대시보드 화면 타입.
 * 명세: specs/003-gpu-dashboard/data-model.md
 *
 * API 계약이 아니다 — 백엔드 명세가 제공되면 adapter에서 이 타입으로 매핑한다(FR-014).
 */

export const GPU_ALLOCATION_TYPES = ['PassThrough', 'MIG', 'vGPU'] as const

export type GpuAllocationType = (typeof GPU_ALLOCATION_TYPES)[number]

export function isGpuAllocationType(value: string): value is GpuAllocationType {
  return (GPU_ALLOCATION_TYPES as readonly string[]).includes(value)
}

export interface FilterOption {
  value: string
  label: string
}

/** 미선택(undefined/빈 배열) = 전체 범위 (FR-016) */
export interface GpuDashboardFilter {
  role?: string
  deployZone?: string
  vmIds: string[]
  gpuTypes: GpuAllocationType[]
  period?: string
}

export interface GpuDashboardFilterOptions {
  roles: FilterOption[]
  deployZones: FilterOption[]
  vms: FilterOption[]
  gpuTypes: FilterOption[]
  periods: FilterOption[]
}

/** 초기값은 Figma 규칙 문구 기준: 활성 >10, 유휴 <10, 고활용 >60 & >60 */
export interface ThresholdSettings {
  active: { gpuUtil: number }
  idle: { gpuUtil: number }
  highUsage: { gpuUtil: number; vramUtil: number }
}

export interface GpuSummaryMetrics {
  activeGpuCount: number
  idleGpuCount: number
  highUsageGpuCount: number
  vramUtilization: {
    percent: number
    usedGb: number
    totalGb: number
  }
  peakVram: {
    valueGb: number
    vmName: string
  }
}

export interface VmDistributionPoint {
  vmId: string
  vmName: string
  gpuUtil: number
  vramUtil: number
  gpuCount: number
  gpuCountByType: Partial<Record<GpuAllocationType, number>>
}

export interface GpuDistributionPoint {
  gpuId: string
  gpuName: string
  type: GpuAllocationType
  vmName: string
  gpuUtil: number
  vramUtil: number
}

export type TopRankKind =
  | 'vmGpuUtil'
  | 'vmVramUtil'
  | 'gpuGpuUtil'
  | 'gpuVramUtil'
  | 'gpuVramUsed'
  | 'gpuPeakVram'

export interface TopRankItem {
  id: string
  name: string
  type?: GpuAllocationType
  role: string
  deployZone: string
  vmName: string
  value: number
  unit: '%' | 'GB'
}

/**
 * 차트 보기 시계열 한 시점. `time` 외의 키는 items[].name과 일치해야 한다
 * (LineChart의 categoryKey/valueKeys 형태 — data-model.md §6).
 */
export type TopRankSeriesPoint = { time: string } & Record<string, string | number>

export interface TopRankCardData {
  kind: TopRankKind
  title: string
  items: TopRankItem[]
  series: TopRankSeriesPoint[]
}

/** 페이지가 소비하는 유일한 데이터 형태 */
export interface GpuDashboardViewModel {
  summary: GpuSummaryMetrics
  vmDistribution: VmDistributionPoint[]
  gpuDistribution: GpuDistributionPoint[]
  topRanks: Record<TopRankKind, TopRankCardData>
}
