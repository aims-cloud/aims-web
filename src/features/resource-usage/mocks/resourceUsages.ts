import type { ResourceUsageItem, ResourceUsageKind, UsageMetric } from '../types/resourceUsage'

/**
 * 탭별 목록 fixture (specs/013 T003) — 결정적 생성(난수 금지).
 * 정렬 검증용 9%<10% 케이스, gpuMax null 행, total 0 행, 파드 disk/gpu null 포함.
 * 전체 건수는 배열 길이에서만 파생한다(326 하드코딩 금지 — FR-017).
 */

/** 결정적 사용률 — index에 따라 완만히 변하는 used/total */
function metric(total: number, basePct: number, step: number, index: number): UsageMetric {
  const pct = Math.min(Math.max(basePct + Math.round(Math.sin(index * 1.3) * step), 0), 100)
  return { used: Math.round((total * pct) / 100), total }
}

interface BuildOptions {
  kind: ResourceUsageKind
  namePrefix: (index: number) => string
  resourceTypes: string[]
  zones: string[]
  tags?: string[][]
  count: number
  /** 파드: disk/gpu 제외(FR-006) */
  withDisk: boolean
  withGpu: boolean
}

function buildItems(options: BuildOptions): ResourceUsageItem[] {
  const dates = ['2025-07-01', '2025-07-02', '2025-07-03']
  return Array.from({ length: options.count }, (_, i) => {
    const hasGpu = options.withGpu && i % 3 !== 2 // 일부 행은 GPU 없음("-" 검증)
    return {
      id: `${options.kind}-${String(i + 1).padStart(2, '0')}`,
      kind: options.kind,
      resourceType: options.resourceTypes[i % options.resourceTypes.length],
      displayName: options.namePrefix(i),
      deploymentZone: options.zones[i % options.zones.length],
      tags: options.tags ? options.tags[i % options.tags.length] : [],
      observedDate: dates[i % dates.length],
      // i=0: 9%, i=1: 10% — 수치 정렬 검증 케이스(quickstart US6)
      cpuMax: i === 0 ? { used: 9, total: 100 } : i === 1 ? { used: 10, total: 100 } : metric(254, 45, 30, i),
      cpuAvg: metric(254, 25, 15, i + 1),
      cpuMin: metric(254, 8, 6, i + 2),
      memMax: metric(512, 60, 25, i + 3),
      memAvg: metric(512, 40, 18, i + 4),
      memMin: metric(512, 15, 10, i + 5),
      diskMax: options.withDisk ? metric(1024, 70, 20, i + 6) : null,
      diskAvg: options.withDisk ? metric(1024, 50, 15, i + 7) : null,
      diskMin: options.withDisk ? metric(1024, 30, 10, i + 8) : null,
      // i=2: total 0 안전 처리 검증 행(FR-007)
      gpuMax: hasGpu ? (i === 3 ? { used: 0, total: 0 } : metric(8, 55, 35, i + 9)) : null,
    }
  })
}

export const NODE_USAGES: ResourceUsageItem[] = buildItems({
  kind: 'node',
  namePrefix: (i) => `192.168.173.${41 + i}`,
  resourceTypes: ['VMWARE', 'OPENSTACK'],
  zones: ['zone-a', 'zone-b', 'zone-c'],
  count: 13,
  withDisk: true,
  withGpu: true,
})

export const VIRTUAL_SERVER_USAGES: ResourceUsageItem[] = buildItems({
  kind: 'virtual-server',
  namePrefix: (i) => `test-vm-${String(i + 1).padStart(2, '0')}`,
  resourceTypes: ['VMWARE', 'OPENSTACK'],
  zones: ['zone-a', 'zone-b'],
  tags: [['web'], ['db'], ['web', 'gpu'], ['batch']],
  count: 12,
  withDisk: true,
  withGpu: true,
})

export const POD_USAGES: ResourceUsageItem[] = buildItems({
  kind: 'pod',
  namePrefix: (i) => `cm-pod-${String(i + 1).padStart(2, '0')}`,
  resourceTypes: ['OPENSTACK', 'VMWARE'],
  zones: ['zone-a', 'zone-b', 'zone-c'],
  count: 12,
  withDisk: false,
  withGpu: false,
})

export const USAGES_BY_KIND: Record<ResourceUsageKind, ResourceUsageItem[]> = {
  node: NODE_USAGES,
  'virtual-server': VIRTUAL_SERVER_USAGES,
  pod: POD_USAGES,
}
