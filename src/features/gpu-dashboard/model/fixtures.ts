import type { GpuAllocationType, GpuDashboardFilterOptions } from '../types/dashboard'

/**
 * GPU 대시보드 원시 mock 데이터.
 *
 * UI 컴포넌트·페이지에서 직접 import하지 않는다 — 반드시
 * `getGpuDashboardData` / `getFilterOptions`를 통해 소비한다(FR-014, research D-5).
 * API 연동 시 이 파일과 provider만 adapter로 교체한다.
 *
 * 값은 Figma 예시(1:14127)를 참고한 가상 데이터다. 결정적(deterministic)으로
 * 전개하며 난수를 쓰지 않으므로 재실행해도 화면이 흔들리지 않는다.
 */

export interface MockVm {
  id: string
  name: string
  role: string
  deployZone: string
  /** false = 미수집. 순위·분포·집계에서 제외된다(FR-013, spec Edge Case). */
  collected: boolean
}

export interface MockGpuUnit {
  id: string
  name: string
  type: GpuAllocationType
  vmId: string
  gpuUtil: number
  vramUtil: number
  vramTotalGb: number
  peakVramGb: number
}

export const MOCK_VMS: MockVm[] = [
  { id: 'vm-01', name: 'vm 01', role: 'projectA', deployZone: 'credentialA', collected: true },
  { id: 'vm-02', name: 'vm 02', role: 'projectA', deployZone: 'credentialA', collected: true },
  { id: 'vm-03', name: 'vm 03', role: 'projectA', deployZone: 'credentialA', collected: true },
  { id: 'vm-04', name: 'vm 04', role: 'projectB', deployZone: 'credentialB', collected: true },
  // Figma 1:14127의 "미수집" 행 재현용 — 순위 카드에서 5번째 자리가 미수집으로 채워진다.
  { id: 'vm-05', name: 'vm 05', role: 'projectA', deployZone: 'credentialB', collected: false },
]

/** [count]개의 GPU를 [min,max] 구간에 선형 전개해 만든다. */
interface GpuSegment {
  vmId: string
  type: GpuAllocationType
  count: number
  gpuUtil: [number, number]
  vramUtil: [number, number]
  vramTotalGb: number
}

const spread = (i: number, count: number, [min, max]: [number, number]): number => {
  if (count <= 1) return min
  return Math.round((min + ((max - min) * i) / (count - 1)) * 10) / 10
}

/**
 * Figma Top5 예시값(92%, 94.2GB 등)을 그대로 갖는 "대표" GPU들.
 * 순위 카드 상단이 디자인 예시와 같은 값으로 보이도록 한다.
 */
const HERO_GPUS: MockGpuUnit[] = [
  { id: 'gpu-01', name: 'gpu 01', type: 'PassThrough', vmId: 'vm-01', gpuUtil: 92, vramUtil: 92, vramTotalGb: 96, peakVramGb: 94.2 },
  { id: 'gpu-02', name: 'gpu 02', type: 'MIG', vmId: 'vm-01', gpuUtil: 92, vramUtil: 91, vramTotalGb: 96, peakVramGb: 60.5 },
  { id: 'gpu-03', name: 'gpu 03', type: 'vGPU', vmId: 'vm-02', gpuUtil: 92, vramUtil: 90, vramTotalGb: 96, peakVramGb: 54.5 },
  { id: 'gpu-44', name: 'gpu 44', type: 'MIG', vmId: 'vm-02', gpuUtil: 91, vramUtil: 89, vramTotalGb: 96, peakVramGb: 90 },
  { id: 'gpu-06', name: 'gpu 06', type: 'vGPU', vmId: 'vm-03', gpuUtil: 90, vramUtil: 88, vramTotalGb: 96, peakVramGb: 88 },
]

const SEGMENTS: GpuSegment[] = [
  // 활성·고활용 구간
  { vmId: 'vm-01', type: 'PassThrough', count: 8, gpuUtil: [62, 88], vramUtil: [63, 86], vramTotalGb: 24 },
  { vmId: 'vm-01', type: 'MIG', count: 6, gpuUtil: [25, 55], vramUtil: [30, 58], vramTotalGb: 12 },
  { vmId: 'vm-02', type: 'PassThrough', count: 7, gpuUtil: [65, 85], vramUtil: [66, 84], vramTotalGb: 24 },
  { vmId: 'vm-02', type: 'vGPU', count: 6, gpuUtil: [15, 45], vramUtil: [20, 50], vramTotalGb: 12 },
  { vmId: 'vm-03', type: 'MIG', count: 8, gpuUtil: [63, 82], vramUtil: [64, 80], vramTotalGb: 12 },
  { vmId: 'vm-03', type: 'vGPU', count: 6, gpuUtil: [12, 40], vramUtil: [18, 44], vramTotalGb: 8 },
  { vmId: 'vm-04', type: 'PassThrough', count: 6, gpuUtil: [61, 78], vramUtil: [62, 76], vramTotalGb: 24 },
  { vmId: 'vm-04', type: 'MIG', count: 5, gpuUtil: [20, 50], vramUtil: [24, 52], vramTotalGb: 12 },
  // 유휴 구간 (GPU Util < 10)
  { vmId: 'vm-01', type: 'MIG', count: 10, gpuUtil: [1, 9], vramUtil: [2, 12], vramTotalGb: 12 },
  { vmId: 'vm-02', type: 'MIG', count: 9, gpuUtil: [1, 8], vramUtil: [2, 10], vramTotalGb: 12 },
  { vmId: 'vm-03', type: 'vGPU', count: 9, gpuUtil: [0, 9], vramUtil: [1, 9], vramTotalGb: 8 },
  { vmId: 'vm-04', type: 'vGPU', count: 8, gpuUtil: [1, 9], vramUtil: [2, 11], vramTotalGb: 8 },
]

const SEGMENT_GPUS: MockGpuUnit[] = SEGMENTS.flatMap((segment, segmentIndex) =>
  Array.from({ length: segment.count }, (_, i): MockGpuUnit => {
    const gpuUtil = spread(i, segment.count, segment.gpuUtil)
    const vramUtil = spread(i, segment.count, segment.vramUtil)
    return {
      id: `gpu-s${segmentIndex}-${i}`,
      name: `gpu ${String(segmentIndex * 10 + i + 10).padStart(2, '0')}`,
      type: segment.type,
      vmId: segment.vmId,
      gpuUtil,
      vramUtil,
      vramTotalGb: segment.vramTotalGb,
      peakVramGb: Math.round(((vramUtil / 100) * segment.vramTotalGb + 2) * 10) / 10,
    }
  }),
)

export const MOCK_GPU_UNITS: MockGpuUnit[] = [...HERO_GPUS, ...SEGMENT_GPUS]

/** 차트 보기 시계열의 시각 축. Figma 1:19119의 예시 축을 따른다. */
export const MOCK_TIME_LABELS = ['12:08', '12:09', '12:10', '12:11', '12:12', '12:13']

export const MOCK_FILTER_OPTIONS: GpuDashboardFilterOptions = {
  roles: [
    { value: 'projectA', label: 'projectA' },
    { value: 'projectB', label: 'projectB' },
  ],
  deployZones: [
    { value: 'credentialA', label: 'credentialA' },
    { value: 'credentialB', label: 'credentialB' },
  ],
  vms: MOCK_VMS.map((vm) => ({ value: vm.id, label: vm.name })),
  gpuTypes: [
    { value: 'PassThrough', label: 'PassThrough' },
    { value: 'MIG', label: 'MIG' },
    { value: 'vGPU', label: 'vGPU' },
  ],
  // 기간 프리셋은 mock 전용 정의다. API 연동 시 서버 명세로 재정의한다(clarify Deferred).
  periods: [
    { value: '1h', label: '최근 1시간' },
    { value: '6h', label: '최근 6시간' },
    { value: '24h', label: '최근 24시간' },
    { value: '7d', label: '최근 7일' },
  ],
}
