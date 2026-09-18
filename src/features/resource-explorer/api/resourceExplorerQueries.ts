import { ApiError } from '../../../shared/api'
import type { CategoryScope } from './resourceExplorerApi'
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
  /**
   * 그룹 루트 — RESOURCE-EXPLORER-UI-DESIGN-031.
   * 둘 다 `roleName`만으로 식별되므로 **계층 리터럴(`physical-root`/`vm-root`)이 유일한 구분자**다.
   * 리터럴 없이 `['resource-explorer','role',roleName]`만 쓰면 역할·물리·가상 3화면이 같은 키로 충돌해
   * 물리 KPI 자리에 가상 KPI가 표시될 수 있다.
   */
  physicalRoot: (roleName: string, part: string, ...rest: unknown[]) =>
    ['resource-explorer', 'role', roleName, 'physical-root', part, ...rest] as const,
  vmRoot: (roleName: string, part: string, ...rest: unknown[]) =>
    ['resource-explorer', 'role', roleName, 'vm-root', part, ...rest] as const,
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

/**
 * 카테고리 조회 key — 스코프별 prefix를 그대로 이어붙인다(DESIGN-020).
 *   노드: ['resource-explorer','node',nodeId, category, part, …]
 *   VM  : ['resource-explorer','ns',nsId,'infra',infraId,'vm',vmId, category, part, …]
 * 기존 `selectionKeyPrefix`의 무효화 범위와 그대로 맞물린다.
 *
 * **가변 파라미터를 전부 key에 넣는다**(응답 역전 방지, plan R2):
 *   목록 `list`, trend `metric`·`interval`, Disk I/O `device`, Service Status `state`, 마운트 `mountPath`.
 */
export function categoryKey(scope: CategoryScope, category: string, part: string, ...rest: unknown[]): readonly unknown[] {
  return scope.kind === 'node'
    ? ['resource-explorer', 'node', scope.nodeId, category, part, ...rest]
    : ['resource-explorer', 'ns', scope.nsId, 'infra', scope.infraId, 'vm', scope.vmId, category, part, ...rest]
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
    // RESOURCE-EXPLORER-UI-DESIGN-031: 계층 리터럴까지 포함해야 자동 갱신이 세 화면을 함께 재요청하지 않는다
    case 'physicalRoot':
      return ['resource-explorer', 'role', selection.roleName, 'physical-root']
    case 'vmRoot':
      return ['resource-explorer', 'role', selection.roleName, 'vm-root']
    case 'namespace':
      return ['resource-explorer', 'ns', selection.nsId]
    case 'infra':
      return ['resource-explorer', 'ns', selection.nsId, 'infra', selection.infraId]
    case 'nodeGroup':
      return ['resource-explorer', 'ns', selection.nsId, 'infra', selection.infraId, 'ng', selection.nodeGroupId]
    case 'vm':
    case 'vmCategory':
    case 'vmFsMount':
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
  /** RESOURCE-EXPLORER-API-UI-DIFF-051·052: 계약 description 열거분만 — 노드·VM 공통 */
  diskIoDevices: {
    device: 'device',
    readBytesPerSec: 'readBytesPerSec',
    writeBytesPerSec: 'writeBytesPerSec',
    readIops: 'readIops',
    writeIops: 'writeIops',
    readLatencyMs: 'readLatencyMs',
    writeLatencyMs: 'writeLatencyMs',
    utilizationPercent: 'utilizationPercent',
  },
  serviceUnits: { name: 'name', type: 'type', state: 'state' },
  /** RESOURCE-EXPLORER-API-UI-DIFF-056·057: 그룹 루트 목록 */
  physicalRootMdcs: { name: 'name', nodeCount: 'nodeCount', vmCount: 'vmCount' },
  vmRootNamespaces: { name: 'name', infraCount: 'infraCount', vmCount: 'vmCount' },
} satisfies Record<string, Record<string, string>>

/** RESOURCE-EXPLORER-API-UI-DIFF-011: Top 5 지표 탭 → metric enum */
export const TOP_METRICS: Record<'cpu' | 'memory' | 'fileSystem', string> = {
  cpu: 'CPU',
  memory: 'MEMORY',
  fileSystem: 'FILE_SYSTEM',
}

export interface TrendMetricDef {
  code: string
  label: string
}

/**
 * CPU 모니터링 차트 metric — **노드·VM 공통 9종**.
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-049 (~~DIFF-019 폐기~~): 2026-09-17 Swagger에서 노드 CPU enum이
 *   `CPU_USAGE·CPU_UTILIZATION·CPU_USAGE_MHZ·CPU_USAGE_TIME·CPU_IDLE_TIME·CPU_WAIT_TIME`(+READINESS) **전부 삭제**되고
 *   VM과 동일한 `CPU_USED…CPU_STEAL` 9종으로 교체됐다. DIFF-019의 "노드와 VM은 코드가 다르다"는 전제가 소멸해 표를 통합한다.
 *   구 코드로 요청하면 서버가 받지 못한다(과도기 호환 여부는 백엔드 확인 B-6).
 */
export const CPU_TREND_METRICS: TrendMetricDef[] = [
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

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-049: 노드 CPU enum이 VM과 같아져 `CPU_TREND_METRICS`로 **통합**됐다.
 * 기존 호출부 호환을 위해 별칭만 남긴다 — 값을 따로 두면 다음 변경에서 한쪽만 갱신된다.
 */
export const VM_CPU_TREND_METRICS = CPU_TREND_METRICS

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

/**
 * 신규 카테고리 metric 표 5종 — RESOURCE-EXPLORER-API-UI-DIFF-051(노드)·052(VM).
 * RESOURCE-EXPLORER-API-UI-DIFF-055: 노드와 VM의 enum이 **동일**하므로 표를 하나만 둔다(Memory·Network만 예외).
 * 계약 description에 열거된 코드만 쓴다 — 추측 금지.
 */
export const DISK_IO_TREND_METRICS: TrendMetricDef[] = [
  { code: 'DISK_READ_BYTES', label: 'Disk Read' },
  { code: 'DISK_WRITE_BYTES', label: 'Disk Write' },
  { code: 'DISK_READ_IOPS', label: 'Read IOPS' },
  { code: 'DISK_WRITE_IOPS', label: 'Write IOPS' },
  { code: 'DISK_READ_LATENCY', label: 'Read Latency' },
  { code: 'DISK_WRITE_LATENCY', label: 'Write Latency' },
  { code: 'DISK_UTILIZATION', label: 'Disk Utilization' },
]

export const PROCESS_TREND_METRICS: TrendMetricDef[] = [
  { code: 'PROCS_RUNNING', label: 'Running Processes' },
  { code: 'PROCS_BLOCKED', label: 'Blocked Processes' },
  { code: 'PROCESSES_TOTAL', label: 'Total Processes' },
  { code: 'THREADS', label: 'Threads' },
  { code: 'FORKS_RATE', label: 'Forks Rate' },
]

export const SERVICE_STATUS_TREND_METRICS: TrendMetricDef[] = [
  { code: 'ACTIVE_UNITS', label: 'Active Units' },
  { code: 'FAILED_UNITS', label: 'Failed Units' },
  { code: 'INACTIVE_UNITS', label: 'Inactive Units' },
]

export const SWAP_TREND_METRICS: TrendMetricDef[] = [
  { code: 'SWAP_USED', label: 'Swap Used' },
  { code: 'SWAP_USED_PERCENT', label: 'Swap Used (%)' },
  { code: 'SWAP_FREE', label: 'Swap Free' },
  { code: 'SWAP_TOTAL', label: 'Swap Total' },
  { code: 'SWAP_IN', label: 'Swap In' },
  { code: 'SWAP_OUT', label: 'Swap Out' },
]

export const SYSTEM_TREND_METRICS: TrendMetricDef[] = [
  { code: 'LOAD_1', label: 'Load 1m' },
  { code: 'LOAD_5', label: 'Load 5m' },
  { code: 'LOAD_15', label: 'Load 15m' },
  { code: 'CONTEXT_SWITCHES', label: 'Context Switches' },
  { code: 'INTERRUPTS', label: 'Interrupts' },
]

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

/**
 * 그룹 루트 전용 오류 문구 — RESOURCE-EXPLORER-API-UI-DIFF-059 / FR-075.
 *
 * 계약: `physical-root/summary`·`vm-root/summary`는 "`roleName` 이 현재 사용자 토큰의 역할이 아니면 **404**".
 * 404를 **"권한 없음"으로 단정하지 않고** "역할 범위 밖"으로 표시한다 — 권한 규칙 자체는 계약에 없고 추측하지 않는다(Q-12 미해소).
 * 재시도해도 결과가 같으므로 재시도 버튼을 붙이지 않는다(`isUnsupportedError`와 같은 취급).
 */
export function groupRootErrorMessage(error: unknown): string {
  // 2026-09-18 실측: 서버가 `역할을 찾을 수 없습니다: NOPE` 처럼 더 구체적인 message를 준다.
  //   일반화된 문구로 덮어쓰지 않고 서버 문구를 우선한다(explorerErrorMessage의 4xx 규칙과 동일).
  if (error instanceof ApiError && error.status === 404 && error.message.trim() === '') {
    return '현재 사용자 역할의 범위를 벗어난 대상입니다.'
  }
  return explorerErrorMessage(error)
}

/** 그룹 루트 404는 재시도가 무의미하다(값이 아니라 범위 문제) — DIFF-059 */
export function isRoleOutOfScopeError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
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
