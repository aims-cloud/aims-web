import type {
  GpuDashboardFilter,
  GpuDashboardViewModel,
  GpuDistributionPoint,
  GpuSummaryMetrics,
  ThresholdSettings,
  TopRankCardData,
  TopRankItem,
  TopRankKind,
  TopRankSeriesPoint,
  VmDistributionPoint,
} from '../types/dashboard'
import { MOCK_GPU_UNITS, MOCK_TIME_LABELS, MOCK_VMS, type MockGpuUnit, type MockVm } from './fixtures'

/** Figma 규칙 문구 기준 초기 임계값 (1:22994~96: 활성 >10, 유휴 <10, 고활용 >60 & >60) */
export const DEFAULT_THRESHOLDS: ThresholdSettings = {
  active: { gpuUtil: 10 },
  idle: { gpuUtil: 10 },
  highUsage: { gpuUtil: 60, vramUtil: 60 },
}

const round1 = (value: number): number => Math.round(value * 10) / 10

/** 이름과 시점으로 정해지는 결정적 흔들림. 난수 없이 시계열을 만든다. */
const wobble = (name: string, timeIndex: number): number => {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 997
  return ((hash + timeIndex * 37) % 11) - 5
}

const buildSeries = (items: TopRankItem[]): TopRankSeriesPoint[] =>
  MOCK_TIME_LABELS.map((time, timeIndex) => {
    const point: TopRankSeriesPoint = { time }
    for (const item of items) {
      point[item.name] = Math.max(0, round1(item.value + wobble(item.name, timeIndex)))
    }
    return point
  })

const TOP_RANK_TITLES: Record<TopRankKind, string> = {
  vmGpuUtil: 'vm Top5 - GPU Utilization',
  vmVramUtil: 'vm Top5 - VRAM Utilization',
  gpuGpuUtil: 'GPU 할당 단위 Top5 - GPU Utilization',
  gpuVramUtil: 'GPU 할당 단위 Top5 - VRAM Utilization',
  gpuVramUsed: 'GPU 할당 단위 Top5 - VRAM Used',
  gpuPeakVram: 'GPU 할당 단위 Top5 - Peak VRAM',
}

const buildTopRank = (kind: TopRankKind, items: TopRankItem[]): TopRankCardData => {
  const top5 = [...items].sort((a, b) => b.value - a.value).slice(0, 5)
  return { kind, title: TOP_RANK_TITLES[kind], items: top5, series: buildSeries(top5) }
}

/**
 * 조회 조건과 임계값으로 mock 원시 데이터를 집계해 화면 ViewModel을 만든다.
 * 순수 동기 함수 — API 연동 시 이 함수만 서버 응답 adapter로 교체한다(FR-014, D-5).
 *
 * 미선택 조건(undefined/빈 배열)은 전체 범위를 뜻한다(FR-016).
 * `period`는 mock 단계에서 데이터에 영향을 주지 않는다(시계열 축이 고정 예시).
 */
export function getGpuDashboardData(
  filter: GpuDashboardFilter,
  thresholds: ThresholdSettings,
): GpuDashboardViewModel {
  const vmById = new Map<string, MockVm>(MOCK_VMS.map((vm) => [vm.id, vm]))

  const matchesVm = (vm: MockVm): boolean =>
    vm.collected &&
    (filter.role === undefined || vm.role === filter.role) &&
    (filter.deployZone === undefined || vm.deployZone === filter.deployZone) &&
    (filter.vmIds.length === 0 || filter.vmIds.includes(vm.id))

  const gpus = MOCK_GPU_UNITS.filter((gpu) => {
    const vm = vmById.get(gpu.vmId)
    if (vm === undefined || !matchesVm(vm)) return false
    return filter.gpuTypes.length === 0 || filter.gpuTypes.includes(gpu.type)
  })

  const summary = buildSummary(gpus, vmById, thresholds)

  const gpuDistribution: GpuDistributionPoint[] = gpus.map((gpu) => ({
    gpuId: gpu.id,
    gpuName: gpu.name,
    type: gpu.type,
    vmName: vmById.get(gpu.vmId)?.name ?? gpu.vmId,
    gpuUtil: gpu.gpuUtil,
    vramUtil: gpu.vramUtil,
  }))

  const vmDistribution = buildVmDistribution(gpus, vmById)

  const vmRankBase = (metric: (point: VmDistributionPoint) => number): TopRankItem[] =>
    vmDistribution.map((point) => {
      const vm = vmById.get(point.vmId)
      return {
        id: point.vmId,
        name: point.vmName,
        role: vm?.role ?? '',
        deployZone: vm?.deployZone ?? '',
        vmName: vm?.name ?? point.vmName,
        value: metric(point),
        unit: '%' as const,
      }
    })

  const gpuRankBase = (metric: (gpu: MockGpuUnit) => number, unit: '%' | 'GB'): TopRankItem[] =>
    gpus.map((gpu) => {
      const vm = vmById.get(gpu.vmId)
      return {
        id: gpu.id,
        name: gpu.name,
        type: gpu.type,
        role: vm?.role ?? '',
        deployZone: vm?.deployZone ?? '',
        vmName: vm?.name ?? gpu.vmId,
        value: round1(metric(gpu)),
        unit,
      }
    })

  const topRanks: Record<TopRankKind, TopRankCardData> = {
    vmGpuUtil: buildTopRank('vmGpuUtil', vmRankBase((p) => p.gpuUtil)),
    vmVramUtil: buildTopRank('vmVramUtil', vmRankBase((p) => p.vramUtil)),
    gpuGpuUtil: buildTopRank('gpuGpuUtil', gpuRankBase((g) => g.gpuUtil, '%')),
    gpuVramUtil: buildTopRank('gpuVramUtil', gpuRankBase((g) => g.vramUtil, '%')),
    gpuVramUsed: buildTopRank('gpuVramUsed', gpuRankBase((g) => (g.vramUtil / 100) * g.vramTotalGb, 'GB')),
    gpuPeakVram: buildTopRank('gpuPeakVram', gpuRankBase((g) => g.peakVramGb, 'GB')),
  }

  return { summary, vmDistribution, gpuDistribution, topRanks }
}

function buildSummary(
  gpus: MockGpuUnit[],
  vmById: Map<string, MockVm>,
  thresholds: ThresholdSettings,
): GpuSummaryMetrics {
  const usedGb = gpus.reduce((sum, gpu) => sum + (gpu.vramUtil / 100) * gpu.vramTotalGb, 0)
  const totalGb = gpus.reduce((sum, gpu) => sum + gpu.vramTotalGb, 0)
  const peak = gpus.reduce<MockGpuUnit | undefined>(
    (best, gpu) => (best === undefined || gpu.peakVramGb > best.peakVramGb ? gpu : best),
    undefined,
  )

  return {
    activeGpuCount: gpus.filter((gpu) => gpu.gpuUtil > thresholds.active.gpuUtil).length,
    idleGpuCount: gpus.filter((gpu) => gpu.gpuUtil < thresholds.idle.gpuUtil).length,
    highUsageGpuCount: gpus.filter(
      (gpu) =>
        gpu.gpuUtil > thresholds.highUsage.gpuUtil && gpu.vramUtil > thresholds.highUsage.vramUtil,
    ).length,
    vramUtilization: {
      percent: totalGb === 0 ? 0 : round1((usedGb / totalGb) * 100),
      usedGb: round1(usedGb),
      totalGb: round1(totalGb),
    },
    peakVram: {
      valueGb: peak?.peakVramGb ?? 0,
      vmName: peak === undefined ? '-' : (vmById.get(peak.vmId)?.name ?? '-'),
    },
  }
}

function buildVmDistribution(
  gpus: MockGpuUnit[],
  vmById: Map<string, MockVm>,
): VmDistributionPoint[] {
  const byVm = new Map<string, MockGpuUnit[]>()
  for (const gpu of gpus) {
    const list = byVm.get(gpu.vmId)
    if (list === undefined) byVm.set(gpu.vmId, [gpu])
    else list.push(gpu)
  }

  return [...byVm.entries()].map(([vmId, vmGpus]) => {
    const gpuCountByType: VmDistributionPoint['gpuCountByType'] = {}
    for (const gpu of vmGpus) {
      gpuCountByType[gpu.type] = (gpuCountByType[gpu.type] ?? 0) + 1
    }
    const avg = (metric: (gpu: MockGpuUnit) => number): number =>
      round1(vmGpus.reduce((sum, gpu) => sum + metric(gpu), 0) / vmGpus.length)

    return {
      vmId,
      vmName: vmById.get(vmId)?.name ?? vmId,
      gpuUtil: avg((gpu) => gpu.gpuUtil),
      vramUtil: avg((gpu) => gpu.vramUtil),
      gpuCount: vmGpus.length,
      gpuCountByType,
    }
  })
}
