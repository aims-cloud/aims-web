import { ApiError } from '../../../shared/api'
import type { ExplorerSelection } from '../model/explorerSelection'
import type { IntervalPreset, TrendRange } from '../model/period'
import type { ListQuery, StatusDistributionKind } from './resourceExplorerApi'
import { MappingError } from './resourceExplorerMapper'

/**
 * 자원 탐색기 query key·정렬 필드·metric 표·재시도·오류 분류 (query contract §3·§4·§7).
 *
 * key에 **조회 범위를 결정하는 식별자 전부**(roleName·mdcId·nodeId·mountPath·gpuId)와 필터(list·metric·interval·range)를 넣어
 * 자원 전환·필터 변경이 새 key가 되게 한다 — 이전 자원의 늦은 응답은 구 key에만 기록된다(FR-031).
 */
export const resourceExplorerKeys = {
  all: ['resource-explorer'] as const,
  tree: () => ['resource-explorer', 'tree'] as const,
  root: {
    summary: () => ['resource-explorer', 'root', 'summary'] as const,
    roles: (list: ListQuery) => ['resource-explorer', 'root', 'roles', list] as const,
    /** RESOURCE-EXPLORER-API-UI-DIFF-040 */
    statusDistribution: (kind: StatusDistributionKind) => ['resource-explorer', 'root', 'status', kind] as const,
  },
  role: {
    summary: (roleName: string) => ['resource-explorer', 'role', roleName, 'summary'] as const,
    areas: (roleName: string, list: ListQuery) => ['resource-explorer', 'role', roleName, 'areas', list] as const,
    statusDistribution: (roleName: string, kind: StatusDistributionKind) => ['resource-explorer', 'role', roleName, 'status', kind] as const,
  },
  mdc: {
    summary: (roleName: string, mdcId: string) => ['resource-explorer', 'mdc', roleName, mdcId, 'summary'] as const,
    top: (roleName: string, mdcId: string, metric: string, interval: IntervalPreset) =>
      ['resource-explorer', 'mdc', roleName, mdcId, 'top', metric, interval] as const,
    nodes: (roleName: string, mdcId: string, list: ListQuery) => ['resource-explorer', 'mdc', roleName, mdcId, 'nodes', list] as const,
  },
  node: {
    summary: (nodeId: string) => ['resource-explorer', 'node', nodeId, 'summary'] as const,
    trends: (nodeId: string, interval: IntervalPreset) => ['resource-explorer', 'node', nodeId, 'trends', interval] as const,
    info: (nodeId: string) => ['resource-explorer', 'node', nodeId, 'info'] as const,
    services: (nodeId: string, list: ListQuery) => ['resource-explorer', 'node', nodeId, 'services', list] as const,
    cpuSummary: (nodeId: string) => ['resource-explorer', 'node', nodeId, 'cpu', 'summary'] as const,
    cpuDevices: (nodeId: string, list: ListQuery) => ['resource-explorer', 'node', nodeId, 'cpu', 'devices', list] as const,
    cpuTrend: (nodeId: string, metric: string, range: TrendRange) =>
      ['resource-explorer', 'node', nodeId, 'cpu', 'trend', metric, range] as const,
    fsSummary: (nodeId: string) => ['resource-explorer', 'node', nodeId, 'fs', 'summary'] as const,
    fsMounts: (nodeId: string, list: ListQuery) => ['resource-explorer', 'node', nodeId, 'fs', 'mounts', list] as const,
    fsMountSummary: (nodeId: string, mountPath: string) => ['resource-explorer', 'node', nodeId, 'fs', 'mount', mountPath, 'summary'] as const,
    fsMountInfo: (nodeId: string, mountPath: string) => ['resource-explorer', 'node', nodeId, 'fs', 'mount', mountPath, 'info'] as const,
    gpuSummary: (nodeId: string) => ['resource-explorer', 'node', nodeId, 'gpu', 'summary'] as const,
    gpuHealth: (nodeId: string) => ['resource-explorer', 'node', nodeId, 'gpu', 'health'] as const,
    gpuDevices: (nodeId: string, list: ListQuery) => ['resource-explorer', 'node', nodeId, 'gpu', 'devices', list] as const,
    gpuDevice: (nodeId: string, gpuId: string, part: 'summary' | 'info' | 'health') =>
      ['resource-explorer', 'node', nodeId, 'gpu', 'device', gpuId, part] as const,
    // Phase 3 (DESIGN-006~009·패널)
    vms: (nodeId: string, list: ListQuery) => ['resource-explorer', 'node', nodeId, 'vms', list] as const,
    usage: (nodeId: string, interval: IntervalPreset, list: ListQuery) => ['resource-explorer', 'node', nodeId, 'usage', interval, list] as const,
    categoryTrend: (nodeId: string, category: string, metric: string, range: TrendRange) =>
      ['resource-explorer', 'node', nodeId, category, 'trend', metric, range] as const,
    mountTrend: (nodeId: string, mountPath: string, metric: string, range: TrendRange) =>
      ['resource-explorer', 'node', nodeId, 'fs', 'mount', mountPath, 'trend', metric, range] as const,
    gpuDeviceTrend: (nodeId: string, gpuId: string, metric: string, range: TrendRange) =>
      ['resource-explorer', 'node', nodeId, 'gpu', 'device', gpuId, 'trend', metric, range] as const,
    gpuPanel: (nodeId: string, panel: string, gpuId: string | null) => ['resource-explorer', 'node', nodeId, 'gpu', 'panel', panel, gpuId] as const,
    discovered: (nodeId: string) => ['resource-explorer', 'node', nodeId, 'services', 'discovered'] as const,
  },
  // Phase 3 가상머신 계열 (DESIGN-002~005) — 식별자 전부 key에 포함(RESOURCE-EXPLORER-API-UI-DIFF-031)
  ns: {
    summary: (nsId: string) => ['resource-explorer', 'ns', nsId, 'summary'] as const,
    infras: (nsId: string, list: ListQuery) => ['resource-explorer', 'ns', nsId, 'infras', list] as const,
    infraSummary: (nsId: string, infraId: string) => ['resource-explorer', 'ns', nsId, 'infra', infraId, 'summary'] as const,
    nodeGroups: (nsId: string, infraId: string) => ['resource-explorer', 'ns', nsId, 'infra', infraId, 'node-groups'] as const,
    ngSummary: (nsId: string, infraId: string, nodeGroupId: string) => ['resource-explorer', 'ns', nsId, 'infra', infraId, 'ng', nodeGroupId, 'summary'] as const,
    ngTop: (nsId: string, infraId: string, nodeGroupId: string, metric: string, interval: IntervalPreset) =>
      ['resource-explorer', 'ns', nsId, 'infra', infraId, 'ng', nodeGroupId, 'top', metric, interval] as const,
    ngVms: (nsId: string, infraId: string, nodeGroupId: string, list: ListQuery) =>
      ['resource-explorer', 'ns', nsId, 'infra', infraId, 'ng', nodeGroupId, 'vms', list] as const,
    vm: (nsId: string, infraId: string, vmId: string, part: string, ...rest: unknown[]) =>
      ['resource-explorer', 'ns', nsId, 'infra', infraId, 'vm', vmId, part, ...rest] as const,
  },
}

/** 자동 갱신·새로고침 invalidate용 — 현재 선택 자원의 key prefix */
export function selectionKeyPrefix(selection: ExplorerSelection): readonly unknown[] | null {
  switch (selection.kind) {
    case 'root':
      return ['resource-explorer', 'root']
    case 'role':
      return ['resource-explorer', 'role', selection.roleName]
    case 'mdc':
      return ['resource-explorer', 'mdc', selection.roleName, selection.mdcId]
    case 'physicalHost':
    case 'nodeCategory':
    case 'fsMount':
    case 'gpuDevice':
      return ['resource-explorer', 'node', selection.nodeId]
    case 'physicalRoot':
    case 'vmRoot':
      return ['resource-explorer', 'role', selection.roleName, 'areas']
    case 'namespace':
      return ['resource-explorer', 'ns', selection.nsId]
    case 'infra':
      return ['resource-explorer', 'ns', selection.nsId, 'infra', selection.infraId]
    case 'nodeGroup':
      return ['resource-explorer', 'ns', selection.nsId, 'infra', selection.infraId, 'ng', selection.nodeGroupId]
    case 'vm':
    case 'vmCategory':
      return ['resource-explorer', 'ns', selection.nsId, 'infra', selection.infraId, 'vm', selection.vmId]
    default:
      return null
  }
}

/** 컬럼 id → 서버 정렬 필드(계약 `sort` 허용 필드) — RESOURCE-EXPLORER-API-UI-DIFF-012·023 */
export const SORT_FIELDS = {
  nodes: {
    name: 'name',
    alias: 'alias',
    status: 'status',
    cpu: 'cpuUtilization',
    memory: 'memoryUtilization',
    fileSystem: 'fileSystemUtilization',
  },
  roles: { name: 'name' },
  areas: { name: 'name', kind: 'kind', nodeCount: 'nodeCount', vmCount: 'vmCount' },
  cpu: {
    cpuId: 'cpuId',
    socket: 'socket',
    vendor: 'vendor',
    model: 'model',
    coreCount: 'coreCount',
    threadCount: 'threadCount',
    baseClockGhz: 'baseClockGhz',
    collectStatus: 'collectStatus',
    lastCollectedAt: 'lastCollectedAt',
  },
  /** RESOURCE-EXPLORER-API-UI-DIFF-039: VM CPU 목록 정렬 필드(노드 CPU와 달리 cpuId·클럭·수집 시각 없음) */
  vmCpu: {
    socket: 'socket',
    vendor: 'vendor',
    model: 'model',
    coreCount: 'coreCount',
    threadCount: 'threadCount',
  },
  mounts: {
    mountPath: 'mountPath',
    fsType: 'fsType',
    totalGb: 'totalGb',
    usedPercent: 'usedPercent',
    usedGb: 'usedGb',
    freeGb: 'freeGb',
    inodeUsagePercent: 'inodeUsagePercent',
  },
  gpus: {
    gpuId: 'gpuId',
    model: 'model',
    temperatureC: 'temperatureCelsius',
    powerW: 'powerWatts',
    recentAlarmCount: 'recentAlarmCount',
  },
  services: { serviceName: 'serviceName', status: 'status', port: 'port', pid: 'pid' },
  // Phase 3 — 계약 설명의 허용 필드만(DESIGN-002·004·006·007)
  infras: { name: 'name', tumblebugStatus: 'tumblebugStatus', vmCount: 'vmCount' },
  vms: { name: 'name', status: 'status', cpu: 'cpuUtilization', memory: 'memoryUtilization', fileSystem: 'fileSystemUtilization' },
  nodeVms: { name: 'name', alias: 'alias', status: 'status', cpu: 'cpuUtilization', memory: 'memoryUtilization', disk: 'diskUtilization' },
  usage: { date: 'date' },
} satisfies Record<string, Record<string, string>>

/** RESOURCE-EXPLORER-API-UI-DIFF-011: Top 5 지표 탭 → metric enum */
export const TOP_METRICS: Record<'cpu' | 'memory' | 'fileSystem', string> = {
  cpu: 'CPU',
  memory: 'MEMORY',
  fileSystem: 'FILE_SYSTEM',
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-019: 노드 CPU 모니터링 차트 = 계약 enum(READINESS는 물리 노드 미지원 → 제외).
 * Figma 9종(Used·Idle·User·System…)과 다르며, VM CPU(`CPU_USED…` 9종)와도 코드가 다르다 — 대상별 표 분리.
 */
export const CPU_TREND_METRICS: { code: string; label: string }[] = [
  { code: 'CPU_USAGE', label: 'CPU Usage' },
  { code: 'CPU_UTILIZATION', label: 'CPU Utilization' },
  { code: 'CPU_USAGE_MHZ', label: 'CPU Usage (MHz)' },
  { code: 'CPU_USAGE_TIME', label: 'CPU Usage Time' },
  { code: 'CPU_IDLE_TIME', label: 'CPU Idle Time' },
  { code: 'CPU_WAIT_TIME', label: 'CPU Wait Time' },
]

export interface TrendMetricDef {
  code: string
  label: string
}

/**
 * Phase 3 모니터링 탭 metric 표 (DESIGN-008·009·005). API별 계약 enum 그대로 — 표에 없는 응답 metric은 카드를 만들지 않는다.
 * RESOURCE-EXPLORER-API-UI-DIFF-033: FS/GPU trend는 계약이 "지표 세트 변경 가능" 명시 → 이 표 1곳만 수정.
 */
export const MEMORY_TREND_METRICS: TrendMetricDef[] = [
  { code: 'MEMORY_USED', label: 'Memory Used' },
  { code: 'MEMORY_USED_PERCENT', label: 'Memory Used (%)' },
  // 계약 설명: Free 는 MemAvailable 기준(Used + Free = Total)
  { code: 'MEMORY_FREE', label: 'Memory Free (Available)' },
  { code: 'MEMORY_FREE_PERCENT', label: 'Memory Free (Available, %)' },
  { code: 'MEMORY_TOTAL', label: 'Memory Total' },
]

export const NETWORK_TREND_METRICS: TrendMetricDef[] = [
  { code: 'NETWORK_TOTAL', label: 'Network Total' },
  { code: 'NETWORK_RECV', label: 'Network Receive' },
  { code: 'NETWORK_SENT', label: 'Network Sent' },
  { code: 'NETWORK_PACKETS_RECV', label: 'Packets Receive' },
  { code: 'NETWORK_PACKETS_SENT', label: 'Packets Sent' },
  { code: 'NETWORK_ERROR_IN', label: 'Errors In' },
  { code: 'NETWORK_ERROR_OUT', label: 'Errors Out' },
  { code: 'NETWORK_DROP_IN', label: 'Drops In' },
  { code: 'NETWORK_DROP_OUT', label: 'Drops Out' },
]

export const FS_TREND_METRICS: TrendMetricDef[] = [
  { code: 'FS_USED', label: 'FS Used' },
  { code: 'FS_USED_PERCENT', label: 'FS Used (%)' },
  { code: 'FS_FREE', label: 'FS Free' },
  { code: 'FS_FREE_PERCENT', label: 'FS Free (%)' },
  { code: 'FS_TOTAL', label: 'FS Total' },
  { code: 'FS_INODE_USAGE_PERCENT', label: 'Inode Usage (%)' },
]

export const GPU_TREND_METRICS: TrendMetricDef[] = [
  { code: 'GPU_UTILIZATION', label: 'GPU Utilization' },
  { code: 'VRAM_UTILIZATION', label: 'VRAM Utilization' },
  { code: 'VRAM_USED', label: 'VRAM Used' },
  { code: 'GPU_POWER', label: 'GPU Power' },
  { code: 'GPU_TEMPERATURE', label: 'GPU Temperature' },
  { code: 'FAN_SPEED', label: 'Fan Speed' },
]

/** VM 계열(interval) — 노드 CPU 코드와 다름(DESIGN-005) */
export const VM_CPU_TREND_METRICS: TrendMetricDef[] = [
  { code: 'CPU_USED', label: 'CPU Used' },
  { code: 'CPU_IDLE', label: 'CPU Idle' },
  { code: 'CPU_USER', label: 'CPU User' },
  { code: 'CPU_SYSTEM', label: 'CPU System' },
  { code: 'CPU_IO_WAIT', label: 'CPU I/O Wait' },
  { code: 'CPU_NICE', label: 'CPU Nice' },
  { code: 'CPU_IRQ', label: 'CPU IRQ' },
  { code: 'CPU_SOFT_IRQ', label: 'CPU Soft IRQ' },
  { code: 'CPU_STEAL', label: 'CPU Steal' },
]

export const VM_MEMORY_TREND_METRICS: TrendMetricDef[] = [
  { code: 'MEMORY_USED', label: 'Memory Used' },
  { code: 'MEMORY_USED_PERCENT', label: 'Memory Used (%)' },
  // 계약 설명: Free = MemFree(순수 미사용), Available = MemAvailable(캐시 회수 가능분 포함)
  { code: 'MEMORY_FREE', label: 'Memory Free' },
  { code: 'MEMORY_AVAILABLE', label: 'Memory Available' },
  { code: 'MEMORY_AVAILABLE_PERCENT', label: 'Memory Available (%)' },
  { code: 'MEMORY_TOTAL', label: 'Memory Total' },
  { code: 'MEMORY_CACHED', label: 'Memory Cached' },
  { code: 'MEMORY_BUFFERED', label: 'Memory Buffered' },
  { code: 'MEMORY_SHARED', label: 'Memory Shared' },
]

export const VM_NETWORK_TREND_METRICS: TrendMetricDef[] = NETWORK_TREND_METRICS.filter((metric) => metric.code !== 'NETWORK_TOTAL')

/** RESOURCE-EXPLORER-API-UI-DIFF-020: 자동 갱신 주기 — Clarify 2026-09-15 60초. 페이지 타이머 1곳에서만 사용. */
export const AUTO_REFRESH_INTERVAL_MS = 60_000

const NO_RETRY = new Set([401, 403, 404, 501])
/** 인증·권한·부재·미구현·계약 위반은 재시도해도 같으므로 제외. 그 외 1회. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export type ExplorerErrorKind = 'forbidden' | 'notFound' | 'unsupported' | 'network' | 'contract' | 'server'

export function classifyExplorerError(error: unknown): ExplorerErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 403) return 'forbidden'
    if (error.status === 404) return 'notFound'
    if (error.status === 501) return 'unsupported'
    if (error.status === 0) return 'network'
  }
  return 'server'
}

export const isUnsupportedError = (error: unknown): boolean => classifyExplorerError(error) === 'unsupported'

const DEFAULT_MESSAGES: Record<ExplorerErrorKind, string> = {
  // 실측 2026-09-15: 요청 검증 실패·미구현(vm/gpu)도 403 빈 body로 올 수 있어 권한 외 원인일 수 있다(api-contract §5)
  forbidden: '권한이 없어 조회할 수 없습니다.',
  notFound: '권한 범위 밖이거나 존재하지 않는 자원입니다.',
  // RESOURCE-EXPLORER-API-UI-DIFF-030: 501 = 백엔드 구현 전 — 재시도 무의미
  unsupported: '구현 전 API입니다. 백엔드 제공 후 표시됩니다.',
  network: '네트워크 오류가 발생했습니다.',
  contract: '응답 형식을 해석할 수 없습니다.',
  server: '자원 정보를 불러오지 못했습니다.',
}

export function explorerErrorMessage(error: unknown): string {
  const kind = classifyExplorerError(error)
  if (kind === 'contract' && error instanceof MappingError) return `${DEFAULT_MESSAGES.contract} (${error.field})`
  if (
    (kind === 'server' || kind === 'notFound') &&
    error instanceof ApiError &&
    error.status >= 400 &&
    error.status < 500 &&
    error.message !== '' &&
    !error.message.startsWith('요청이 실패했습니다')
  ) {
    return error.message
  }
  return DEFAULT_MESSAGES[kind]
}
