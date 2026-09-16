import { apiClient, type QueryParams } from '../../../shared/api'

/** 서버 페이지 응답 공통 형태(011·017·021과 동일 — feature 간 import 금지로 여기서 선언) */
export interface PageResponse<T> {
  items?: T[] | null
  page?: number | null
  size?: number | null
  totalElements?: number | null
  totalPages?: number | null
}

/**
 * 자원 탐색기 API (태그 `관측 > 자원 탐색기 (…)`, specs/008-resource-explorer/contracts/api-contract.md).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-001: 표시용 fixture 단일 집합 ↔ 화면 단위별 endpoint(008 범위 ~28종) → 공통 apiClient만 사용,
 *   API 실패 시 fixture fallback 없음. Bearer 주입·envelope 해제·인증 실패 재시도는 공통 client 책임.
 * RESOURCE-EXPLORER-API-UI-DIFF-003: 트리는 `GET /tree` 전체 1회 — lazy(`/tree/roots`·`/{id}/children`)·`/tree/search`는 함수를 만들지 않는다.
 * RESOURCE-EXPLORER-API-UI-DIFF-012·023: 목록은 서버 `page(1-based)/size/sort`(+노드 `status/searchField/keyword`) — UI 0-based pageIndex를
 *   여기서 +1 변환한다.
 * 미사용(함수 없음) — 2026-09-16 Swagger 전수 재대조 기준(api-contract §8):
 *   · `vm/gpu/*` **8종**: 문서에 "(구현 전 — 501)" 명시(DIFF-030·044). 무인증 실측은 403이라 501/403 구분은 미확정(A-9).
 *   · `node/{id}/services/{serviceId}/logs|traces` 12종: API·Figma 모두 존재하나 Clarify Q-6 사용자 범위 결정으로 별도 feature(DIFF-043).
 *   · `tree/roots`·`tree/{id}/children`·`tree/search`: 존재하지만 전체 1회 + 내장 검색 결정으로 의도적 미사용(DIFF-003).
 *   · VM 하위 Disk·Process·Swap·System·HW_*: 전 태그 재검색 결과 대응 endpoint 없음(DIFF-045).
 */
const BASE = '/api/v1/monitoring/resource-explorer'

// ── DTO (Swagger 스키마 그대로, required·nullable 선언 없음 → 전 필드 optional) ──

export interface ResourceTreeNodeDto {
  id?: string | null
  parentId?: string | null
  name?: string | null
  type?: string | null
  resourceId?: string | null
  roleName?: string | null
  mdcId?: string | null
  /** RESOURCE-EXPLORER-API-UI-DIFF-031: 계약 미기재 optional — 백엔드 제공 시 사용(B-1) */
  nsId?: string | null
  infraId?: string | null
  nodeGroupId?: string | null
  provider?: string | null
  status?: string | null
  monitoringStatus?: string | null
  leaf?: boolean | null
  childCount?: number | null
  children?: ResourceTreeNodeDto[] | null
}

/** `ResourceStatusDistributionResponse` — RESOURCE-EXPLORER-API-UI-DIFF-040 */
export interface ResourceStatusDistributionDto {
  resourceKind?: string | null
  totalCount?: number | null
  statusCounts?: { status?: string | null; count?: number | null }[] | null
}

export interface StatusSummaryDto {
  total?: number | null
  running?: number | null
  error?: number | null
  pending?: number | null
  stop?: number | null
}

export interface RootSummaryDto {
  roleCount?: number | null
  mdcCount?: number | null
  nodeCount?: number | null
  vmCount?: number | null
  runningCount?: number | null
  errorCount?: number | null
  pendingCount?: number | null
  stopCount?: number | null
}

export interface RoleListItemDto {
  roleName?: string | null
  name?: string | null
  managerName?: string | null
  memberCount?: number | null
  mdcCount?: number | null
  nodeCount?: number | null
  nodeStatus?: StatusSummaryDto | null
  vmCount?: number | null
  vmStatus?: StatusSummaryDto | null
}

export interface RoleSummaryDto {
  memberCount?: number | null
  mdcCount?: number | null
  namespaceCount?: number | null
  nodeCount?: number | null
  vmCount?: number | null
  runningCount?: number | null
  pendingCount?: number | null
  stopCount?: number | null
  errorCount?: number | null
}

export interface RoleAreaListItemDto {
  areaId?: string | null
  kind?: string | null
  name?: string | null
  nodeCount?: number | null
  nodeStatus?: StatusSummaryDto | null
  vmCount?: number | null
  vmStatus?: StatusSummaryDto | null
}

export interface MdcSummaryDto {
  totalCount?: number | null
  runningCount?: number | null
  pendingCount?: number | null
  stopCount?: number | null
  errorCount?: number | null
}

export interface NodeTopDto {
  nodeId?: string | null
  name?: string | null
  alias?: string | null
  status?: string | null
  value?: number | null
  cpuUtilization?: number | null
  memoryUtilization?: number | null
  fileSystemUtilization?: number | null
  fileSystemFreeGb?: number | null
  fileSystemTotalGb?: number | null
}

export interface NodeListItemDto {
  nodeId?: string | null
  name?: string | null
  alias?: string | null
  status?: string | null
  ipAddresses?: string[] | null
  cpuUtilization?: number | null
  memoryUtilization?: number | null
  fileSystemUtilization?: number | null
}

export interface CpuCardDto {
  utilizationPercent?: number | null
  coreCount?: number | null
}
export interface CapacityMetricCardDto {
  utilizationPercent?: number | null
  freeGb?: number | null
  totalGb?: number | null
}
export interface NetworkTrafficCardDto {
  receiveBytesPerSec?: number | null
  transmitBytesPerSec?: number | null
}
export interface GpuCardDto {
  utilizationPercent?: number | null
  gpuCount?: number | null
}

export interface NodeSummaryDto {
  lastUpdatedAt?: string | null
  cpu?: CpuCardDto | null
  memory?: CapacityMetricCardDto | null
  fileSystem?: CapacityMetricCardDto | null
  networkTraffic?: NetworkTrafficCardDto | null
  gpu?: GpuCardDto | null
  vram?: CapacityMetricCardDto | null
}

export interface DataPointDto {
  /** Unix 초 */
  timestamp?: number | null
  value?: number | null
}
export interface SeriesDto {
  name?: string | null
  dataPoints?: DataPointDto[] | null
}
/** NodeMetricTrend·CpuMetricTrend 등 시계열 응답 공통 형태 */
export interface MetricTrendDto {
  metric?: string | null
  unit?: string | null
  from?: number | null
  to?: number | null
  step?: string | null
  series?: SeriesDto[] | null
}

export interface NodeInfoDto {
  nodeId?: string | null
  name?: string | null
  ip?: string | null
  uptimeDays?: number | null
  type?: string | null
  vmCount?: number | null
  cpuAllocatedCores?: number | null
  memoryAllocatedGb?: number | null
  storage?: string | null
  provider?: string | null
  platformType?: string | null
}

export interface CollectServiceDto {
  serviceId?: string | null
  serviceName?: string | null
  status?: string | null
  logStatus?: string | null
  port?: number | null
  pid?: number | null
  description?: string | null
  capabilities?: string[] | null
}

export interface CpuSummaryDto {
  usedPercent?: number | null
  ioWaitPercent?: number | null
  systemPercent?: number | null
  stealPercent?: number | null
}

export interface CpuDeviceListItemDto {
  cpuId?: string | null
  socket?: number | null
  vendor?: string | null
  model?: string | null
  coreCount?: number | null
  threadCount?: number | null
  baseClockGhz?: number | null
  collectStatus?: string | null
  lastCollectedAt?: string | null
}

/** `VmCpuListItemResponse` — RESOURCE-EXPLORER-API-UI-DIFF-039 */
export interface VmCpuListItemDto {
  socket?: number | null
  vendor?: string | null
  model?: string | null
  coreCount?: number | null
  threadCount?: number | null
  collectStatus?: string | null
}

export interface FileSystemGroupSummaryDto {
  totalMountCount?: number | null
  nearFullCount?: number | null
  maxUsedPercent?: number | null
  maxUsedPercentMountPath?: string | null
  maxUsedGb?: number | null
  maxUsedGbMountPath?: string | null
  totalSizeGb?: number | null
  totalUsedGb?: number | null
  totalFreeGb?: number | null
  maxInodeUsagePercent?: number | null
}

export interface FileSystemMountListItemDto {
  mountPath?: string | null
  fsType?: string | null
  totalGb?: number | null
  usedPercent?: number | null
  usedGb?: number | null
  freeGb?: number | null
  inodeUsagePercent?: number | null
}

export interface FileSystemMountSummaryDto {
  totalGb?: number | null
  usedPercent?: number | null
  usedGb?: number | null
  freeGb?: number | null
  growth24hGb?: number | null
  inodeUsagePercent?: number | null
}

export interface FileSystemMountInfoDto {
  mountPath?: string | null
  fsType?: string | null
  collectStatus?: string | null
  lastCollectedAt?: string | null
}

export interface GpuGroupSummaryDto {
  totalGpuCount?: number | null
  vramUtilizationPercent?: number | null
  vramUsedGb?: number | null
  vramTotalGb?: number | null
  totalPowerWatts?: number | null
  peakPowerWatts?: number | null
  maxTemperatureCelsius?: number | null
}

export interface HealthCardDto {
  level?: string | null
  count?: number | null
}

export interface GpuHealthSummaryDto {
  anomalyLevel?: string | null
  anomalyGpuCount?: number | null
  anomalyMessage?: string | null
  collectStatus?: HealthCardDto | null
  eccDbeErrors?: HealthCardDto | null
  pcieReplayCounter?: HealthCardDto | null
  clocksEventReasons?: HealthCardDto | null
}

export interface GpuDeviceListItemDto {
  gpuId?: string | null
  model?: string | null
  gpuUtilCurrentPercent?: number | null
  gpuUtilAvgPercent?: number | null
  vramUtilCurrentPercent?: number | null
  vramUtilAvgPercent?: number | null
  vramUsedGb?: number | null
  vramTotalGb?: number | null
  temperatureCelsius?: number | null
  powerWatts?: number | null
  recentAlarmCount?: number | null
}

export interface GpuDeviceSummaryDto {
  gpuUtilizationPercent?: number | null
  vramUtilizationPercent?: number | null
  vramUsedGb?: number | null
  vramTotalGb?: number | null
  powerWatts?: number | null
  temperatureCelsius?: number | null
  fanSpeedPercent?: number | null
}

export interface GpuDeviceInfoDto {
  model?: string | null
  uuid?: string | null
  pciBusId?: string | null
  cudaVersion?: string | null
  driverVersion?: string | null
  nvmlVersion?: string | null
  vbiosVersion?: string | null
  pState?: string | null
  collectStatus?: string | null
  lastCollectedAt?: string | null
}

// ── 요청 파라미터 ──

/** 목록 조회 조건(화면 정규형) — page는 UI 0-based pageIndex, 서버 전송 시 +1 */
export interface ListQuery {
  pageIndex: number
  pageSize: number
  /** `{serverField},{asc|desc}` — null이면 서버 기본 정렬 */
  sort: string | null
  status?: string | null
  searchField?: string | null
  keyword?: string | null
}

/** RESOURCE-EXPLORER-API-UI-DIFF-012·023: UI 0-based → API 1-based, 빈 값 생략 */
export function toListParams(list: ListQuery): QueryParams {
  return {
    page: list.pageIndex + 1,
    size: list.pageSize,
    sort: list.sort ?? undefined,
    status: list.status ?? undefined,
    searchField: list.searchField ?? undefined,
    keyword: list.keyword === null || list.keyword === undefined || list.keyword.trim() === '' ? undefined : list.keyword.trim(),
  }
}

export interface MdcScope {
  roleName: string
  mdcId: string
}

export interface TrendRangeParams {
  from: string
  to: string
  step: string
}

// ── A. 트리 ──

export function fetchTree(signal?: AbortSignal) {
  return apiClient.get<ResourceTreeNodeDto>(`${BASE}/tree`, { signal })
}

// ── B. 전체 자원 · 역할 ──

export function fetchRootSummary(signal?: AbortSignal) {
  return apiClient.get<RootSummaryDto>(`${BASE}/root/summary`, { signal })
}

export function fetchRoles(list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<RoleListItemDto>>(`${BASE}/root/roles`, { params: toListParams(list), signal })
}

export function fetchRoleSummary(roleName: string, signal?: AbortSignal) {
  return apiClient.get<RoleSummaryDto>(`${BASE}/role/${encodeURIComponent(roleName)}/summary`, { signal })
}

export function fetchRoleAreas(roleName: string, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<RoleAreaListItemDto>>(`${BASE}/role/${encodeURIComponent(roleName)}/areas`, {
    params: toListParams(list),
    signal,
  })
}

/**
 * B7·B8 노드·가상머신 상태 도넛 — RESOURCE-EXPLORER-API-UI-DIFF-040 / RESOURCE-EXPLORER-UI-DESIGN-016.
 * 종전 "분리 카운트 API 없음"(DIFF-038) 판단은 2026-09-16 Swagger 전수 재대조에서 오판정으로 확인됐다(api-contract §8-1).
 * 총계 정의는 서버 설명 그대로 — 루트 노드=하이퍼바이저 수, 역할 노드=물리 호스트 수, 역할 VM=1세부 가상자원+Tumblebug VM.
 */
export type StatusDistributionKind = 'node' | 'vm'

export function fetchRootStatusDistribution(kind: StatusDistributionKind, signal?: AbortSignal) {
  return apiClient.get<ResourceStatusDistributionDto>(`${BASE}/root/${kind}-status`, { signal })
}

export function fetchRoleStatusDistribution(roleName: string, kind: StatusDistributionKind, signal?: AbortSignal) {
  return apiClient.get<ResourceStatusDistributionDto>(`${BASE}/role/${encodeURIComponent(roleName)}/${kind}-status`, { signal })
}

// ── C. 노드 그룹(MDC) ──

export function fetchMdcSummary(scope: MdcScope, signal?: AbortSignal) {
  return apiClient.get<MdcSummaryDto>(`${BASE}/mdc/summary`, { params: { ...scope }, signal })
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-011: 순위는 요청 `metric` 기준 — 지표 탭 전환 시 metric을 바꿔 재조회한다
 * (계약 설명 "3지표 포함으로 재조회 불필요"는 다른 지표 Top-5를 보장하지 않아 미채택).
 */
export function fetchMdcTop(scope: MdcScope, metric: string, interval: string, signal?: AbortSignal) {
  return apiClient.get<NodeTopDto[]>(`${BASE}/mdc/top`, { params: { ...scope, metric, interval, limit: 5 }, signal })
}

export function fetchMdcNodes(scope: MdcScope, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<NodeListItemDto>>(`${BASE}/mdc/nodes`, {
    params: { ...scope, ...toListParams(list) },
    signal,
  })
}

// ── D. 개별 노드 ──

const nodePath = (nodeId: string) => `${BASE}/node/${encodeURIComponent(nodeId)}`

export function fetchNodeSummary(nodeId: string, signal?: AbortSignal) {
  return apiClient.get<NodeSummaryDto>(`${nodePath(nodeId)}/summary`, { signal })
}

/** metric 생략 → 6종 배열(NETWORK는 receive/transmit 2시리즈) */
export function fetchNodeTrends(nodeId: string, interval: string, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto[]>(`${nodePath(nodeId)}/metrics/trend`, { params: { interval }, signal })
}

export function fetchNodeInfo(nodeId: string, signal?: AbortSignal) {
  return apiClient.get<NodeInfoDto>(`${nodePath(nodeId)}/info`, { signal })
}

/** RESOURCE-EXPLORER-API-UI-DIFF-018: 수집 서비스 목록. Phase 3(DESIGN-013)에서 추가·편집·삭제·검증·탐지 연동, 로그·트레이스 조회는 별도 feature */
export function fetchNodeServices(nodeId: string, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<CollectServiceDto>>(`${nodePath(nodeId)}/services`, {
    params: toListParams(list),
    signal,
  })
}

// ── E. CPU ──

export function fetchCpuSummary(nodeId: string, signal?: AbortSignal) {
  return apiClient.get<CpuSummaryDto>(`${nodePath(nodeId)}/cpu/summary`, { signal })
}

export function fetchCpuDevices(nodeId: string, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<CpuDeviceListItemDto>>(`${nodePath(nodeId)}/cpu/devices`, {
    params: toListParams(list),
    signal,
  })
}

/** RESOURCE-EXPLORER-API-UI-DIFF-019: 1 metric = 1 요청, `from/to/step` */
export function fetchCpuTrend(nodeId: string, metric: string, range: TrendRangeParams, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto>(`${nodePath(nodeId)}/cpu/metrics/trend`, {
    params: { metric, ...range },
    signal,
  })
}

// ── E. File system ──

export function fetchFsSummary(nodeId: string, signal?: AbortSignal) {
  return apiClient.get<FileSystemGroupSummaryDto>(`${nodePath(nodeId)}/file-system/summary`, { signal })
}

export function fetchFsMounts(nodeId: string, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<FileSystemMountListItemDto>>(`${nodePath(nodeId)}/file-system/mounts`, {
    params: toListParams(list),
    signal,
  })
}

export function fetchFsMountSummary(nodeId: string, mountPath: string, signal?: AbortSignal) {
  return apiClient.get<FileSystemMountSummaryDto>(`${nodePath(nodeId)}/file-system/mount/summary`, {
    params: { mountPath },
    signal,
  })
}

export function fetchFsMountInfo(nodeId: string, mountPath: string, signal?: AbortSignal) {
  return apiClient.get<FileSystemMountInfoDto>(`${nodePath(nodeId)}/file-system/mount/info`, {
    params: { mountPath },
    signal,
  })
}

// ── E. GPU ──

export function fetchGpuSummary(nodeId: string, signal?: AbortSignal) {
  return apiClient.get<GpuGroupSummaryDto>(`${nodePath(nodeId)}/gpu/summary`, { signal })
}

export function fetchGpuHealth(nodeId: string, signal?: AbortSignal) {
  return apiClient.get<GpuHealthSummaryDto>(`${nodePath(nodeId)}/gpu/health`, { signal })
}

export function fetchGpuDevices(nodeId: string, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<GpuDeviceListItemDto>>(`${nodePath(nodeId)}/gpu/devices`, {
    params: toListParams(list),
    signal,
  })
}

const gpuPath = (nodeId: string, gpuId: string) => `${nodePath(nodeId)}/gpu/devices/${encodeURIComponent(gpuId)}`

export function fetchGpuDeviceSummary(nodeId: string, gpuId: string, signal?: AbortSignal) {
  return apiClient.get<GpuDeviceSummaryDto>(`${gpuPath(nodeId, gpuId)}/summary`, { signal })
}

export function fetchGpuDeviceInfo(nodeId: string, gpuId: string, signal?: AbortSignal) {
  return apiClient.get<GpuDeviceInfoDto>(`${gpuPath(nodeId, gpuId)}/info`, { signal })
}

export function fetchGpuDeviceHealth(nodeId: string, gpuId: string, signal?: AbortSignal) {
  return apiClient.get<GpuHealthSummaryDto>(`${gpuPath(nodeId, gpuId)}/health`, { signal })
}


// ═══════════ Phase 3 (ui-design-decisions.md DESIGN-002~013) ═══════════

// ── C. Namespace · Infra · NodeGroup DTO ──

export interface NamespaceSummaryDto {
  nsId?: string | null
  name?: string | null
  infraCount?: number | null
  vmCount?: number | null
  runningCount?: number | null
  pendingCount?: number | null
  stopCount?: number | null
  errorCount?: number | null
  tumblebugUnavailable?: boolean | null
}

export interface InfraListItemDto {
  infraId?: string | null
  name?: string | null
  tumblebugStatus?: string | null
  vmCount?: number | null
  vmStatus?: StatusSummaryDto | null
}

export interface InfraSummaryDto {
  infraId?: string | null
  name?: string | null
  tumblebugStatus?: string | null
  vmCount?: number | null
  runningCount?: number | null
  pendingCount?: number | null
  stopCount?: number | null
  errorCount?: number | null
  nodeGroupCount?: number | null
  unclassifiedCount?: number | null
}

export interface NodeGroupListItemDto {
  nodeGroupId?: string | null
  name?: string | null
  unclassified?: boolean | null
  vmCount?: number | null
  vmStatus?: StatusSummaryDto | null
}

export interface NodeGroupSummaryDto {
  totalCount?: number | null
  runningCount?: number | null
  pendingCount?: number | null
  stopCount?: number | null
  errorCount?: number | null
}

export interface VmTopDto {
  vmId?: string | null
  name?: string | null
  status?: string | null
  tumblebugStatus?: string | null
  value?: number | null
  cpuUtilization?: number | null
  memoryUtilization?: number | null
  fileSystemUtilization?: number | null
  fileSystemFreeGb?: number | null
  fileSystemTotalGb?: number | null
}

export interface VmListItemDto extends VmTopDto {
  provider?: string | null
  ipAddresses?: string[] | null
}

// ── D. 노드 탭 DTO ──

export interface NodeVmListItemDto {
  vmId?: string | null
  name?: string | null
  alias?: string | null
  status?: string | null
  ipAddresses?: string[] | null
  cpuUtilization?: number | null
  memoryUtilization?: number | null
  diskUtilization?: number | null
}

export interface NodeDailyUsageDto {
  date?: string | null
  maxCpuUtilization?: number | null
  maxMemoryUtilization?: number | null
  maxFileSystemUtilization?: number | null
  maxVmCount?: number | null
}

// ── G. VM DTO ──

export interface GpuVramCardDto {
  utilizationPercent?: number | null
  vramFreeGb?: number | null
  vramTotalGb?: number | null
}

export interface VmSummaryDto {
  lastUpdatedAt?: string | null
  cpu?: CpuCardDto | null
  memory?: CapacityMetricCardDto | null
  fileSystem?: CapacityMetricCardDto | null
  networkTraffic?: NetworkTrafficCardDto | null
  gpu?: GpuVramCardDto | null
}

export interface VmInfoDto {
  vmId?: string | null
  name?: string | null
  nsId?: string | null
  infraId?: string | null
  nodeGroupId?: string | null
  tumblebugStatus?: string | null
  provider?: string | null
  connectionName?: string | null
  region?: string | null
  zone?: string | null
  cspResourceId?: string | null
  ipAddresses?: string[] | null
  specName?: string | null
  vCpu?: number | null
  memoryGiB?: number | null
  rootDiskGb?: number | null
  rootDiskType?: string | null
  osType?: string | null
  createdTime?: string | null
}

// ── F. 수집 서비스 변경 DTO ──

export interface LogCollectionDto {
  enabled?: boolean | null
  syslogEnabled?: boolean | null
  logPaths?: string[] | null
}

export interface TraceCollectionDto {
  enabled?: boolean | null
  ports?: number[] | null
}

/** POST/PUT body — 계약 `CollectServiceRequest` 그대로(필드 추가 없음) */
export interface CollectServiceRequestDto {
  serviceName: string
  description?: string
  logCollection: { enabled: boolean; syslogEnabled: boolean; logPaths: string[] }
  traceCollection: { enabled: boolean; ports: number[] }
}

export interface CollectServiceDetailDto extends CollectServiceDto {
  logCollection?: LogCollectionDto | null
  traceCollection?: TraceCollectionDto | null
}

export interface DiscoveredServiceDto {
  serviceName?: string | null
  description?: string | null
  pid?: number | null
  port?: number | null
  capabilities?: string[] | null
}

export interface ValidationIssueDto {
  field?: string | null
  message?: string | null
}

export interface CollectServiceValidationDto {
  valid?: boolean | null
  issues?: ValidationIssueDto[] | null
}

// ── E. GPU 상태 패널 DTO (E20~E24) ──

export interface GpuCollectStatusItemDto {
  gpuId?: string | null
  model?: string | null
  state?: string | null
  lastCollectedAt?: string | null
  collectedMetricCount?: number | null
  totalMetricCount?: number | null
}

export interface GpuCollectStatusDto {
  targetGpuCount?: number | null
  healthyGpuCount?: number | null
  failedGpuCount?: number | null
  lastCollectedAt?: string | null
  collectIntervalSeconds?: number | null
  gpus?: GpuCollectStatusItemDto[] | null
}

export interface GpuDeviceCollectStatusDto extends GpuCollectStatusItemDto {
  gpuName?: string | null
  collectIntervalSeconds?: number | null
  metrics?: { metricName?: string | null; collected?: boolean | null }[] | null
}

export interface GpuPcieReplayDto {
  counters?: { gpuId?: string | null; cumulative?: number | null; delta1h?: number | null; delta24h?: number | null }[] | null
  trend24h?: { gpuId?: string | null; dataPoints?: DataPointDto[] | null }[] | null
}

export interface GpuClocksEventsDto {
  gpus?: { gpuId?: string | null; model?: string | null; activeReasons?: string[] | null; guide?: string | null }[] | null
}

export interface XidInterpretationDto {
  title?: string | null
  titleEn?: string | null
  causeTags?: string[] | null
  reason?: string | null
  immediateAction?: string | null
  investigation?: string | null
  deepDiagnosisGuide?: string | null
}

export interface GpuXidErrorsDto {
  totalCount?: number | null
  lastOccurredAt?: string | null
  errors?:
    | {
        xid?: number | null
        gpuId?: string | null
        occurredAt?: string | null
        recurrence24h?: number | null
        workloadUtilPercent?: number | null
        workloadVramPercent?: number | null
        interpretations?: XidInterpretationDto[] | null
      }[]
    | null
}

// ── 스코프 ──

/** 가상머신 계열 공통 스코프 — 값은 트리 필드(nsId·infraId·nodeGroupId)에서만(DIFF-031) */
export interface NamespaceScope {
  roleName: string
  nsId: string
}
export interface InfraScope extends NamespaceScope {
  infraId: string
}
export interface NodeGroupScope extends InfraScope {
  /** 미분류 = `@unclassified`(계약 C7 설명) */
  nodeGroupId: string
}
export interface VmScope extends InfraScope {
  /** VM id — 계약 파라미터명은 nodeId */
  vmId: string
}

const vmParams = (scope: VmScope): QueryParams => ({ roleName: scope.roleName, nsId: scope.nsId, infraId: scope.infraId, nodeId: scope.vmId })

// ── C. Namespace · Infra · NodeGroup (DESIGN-002~004) ──

export function fetchNamespaceSummary(scope: NamespaceScope, signal?: AbortSignal) {
  return apiClient.get<NamespaceSummaryDto>(`${BASE}/namespace/summary`, { params: { ...scope }, signal })
}

export function fetchNamespaceInfras(scope: NamespaceScope, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<InfraListItemDto>>(`${BASE}/namespace/infras`, { params: { ...scope, ...toListParams(list) }, signal })
}

export function fetchInfraSummary(scope: InfraScope, signal?: AbortSignal) {
  return apiClient.get<InfraSummaryDto>(`${BASE}/infra/summary`, { params: { ...scope }, signal })
}

/** 배열 응답(페이지 아님) — 미분류 행이 마지막에 붙는다 */
export function fetchInfraNodeGroups(scope: InfraScope, signal?: AbortSignal) {
  return apiClient.get<NodeGroupListItemDto[]>(`${BASE}/infra/node-groups`, { params: { ...scope }, signal })
}

export function fetchNodeGroupSummary(scope: NodeGroupScope, signal?: AbortSignal) {
  return apiClient.get<NodeGroupSummaryDto>(`${BASE}/node-group/summary`, { params: { ...scope }, signal })
}

/** RESOURCE-EXPLORER-API-UI-DIFF-032: 순위는 요청 metric 기준 — 지표 탭 전환 시 재조회(DIFF-011과 동일) */
export function fetchNodeGroupTop(scope: NodeGroupScope, metric: string, interval: string, signal?: AbortSignal) {
  return apiClient.get<VmTopDto[]>(`${BASE}/node-group/top`, { params: { ...scope, metric, interval, limit: 5 }, signal })
}

export function fetchNodeGroupVms(scope: NodeGroupScope, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<VmListItemDto>>(`${BASE}/node-group/vms`, { params: { ...scope, ...toListParams(list) }, signal })
}

// ── D. 노드 가상머신 · 자원 사용 현황 탭 (DESIGN-006·007) ──

export function fetchNodeVms(nodeId: string, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<NodeVmListItemDto>>(`${nodePath(nodeId)}/vms`, { params: toListParams(list), signal })
}

export function fetchNodeUsage(nodeId: string, interval: string, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<NodeDailyUsageDto>>(`${nodePath(nodeId)}/usage`, { params: { interval, ...toListParams(list) }, signal })
}

// ── E. Memory · Network · FS · GPU 모니터링 trend (DESIGN-008·009) — 전부 `from/to/step`, 1 metric = 1 요청 ──

export function fetchMemoryTrend(nodeId: string, metric: string, range: TrendRangeParams, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto>(`${nodePath(nodeId)}/memory/metrics/trend`, { params: { metric, ...range }, signal })
}

export function fetchNetworkTrend(nodeId: string, metric: string, range: TrendRangeParams, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto>(`${nodePath(nodeId)}/network/metrics/trend`, { params: { metric, ...range }, signal })
}

export function fetchFsTrend(nodeId: string, metric: string, range: TrendRangeParams, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto>(`${nodePath(nodeId)}/file-system/metrics/trend`, { params: { metric, ...range }, signal })
}

export function fetchFsMountTrend(nodeId: string, mountPath: string, metric: string, range: TrendRangeParams, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto>(`${nodePath(nodeId)}/file-system/mount/metrics/trend`, { params: { mountPath, metric, ...range }, signal })
}

/** RESOURCE-EXPLORER-API-UI-DIFF-033: GPU별 분해 시리즈 — 지표 세트는 계약이 "변경 가능" 명시 */
export function fetchGpuTrend(nodeId: string, metric: string, range: TrendRangeParams, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto>(`${nodePath(nodeId)}/gpu/metrics/trend`, { params: { metric, ...range }, signal })
}

export function fetchGpuDeviceTrend(nodeId: string, gpuId: string, metric: string, range: TrendRangeParams, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto>(`${gpuPath(nodeId, gpuId)}/metrics/trend`, { params: { metric, ...range }, signal })
}

// ── E. GPU 상태 패널 (E20~E24) ──

export function fetchGpuCollectStatus(nodeId: string, signal?: AbortSignal) {
  return apiClient.get<GpuCollectStatusDto>(`${nodePath(nodeId)}/gpu/health/collect-status`, { signal })
}

export function fetchGpuDeviceCollectStatus(nodeId: string, gpuId: string, signal?: AbortSignal) {
  return apiClient.get<GpuDeviceCollectStatusDto>(`${gpuPath(nodeId, gpuId)}/health/collect-status`, { signal })
}

export function fetchGpuPcieReplay(nodeId: string, gpuId: string | null, signal?: AbortSignal) {
  return apiClient.get<GpuPcieReplayDto>(`${nodePath(nodeId)}/gpu/health/pcie-replay`, { params: { gpuId: gpuId ?? undefined }, signal })
}

export function fetchGpuClocksEvents(nodeId: string, gpuId: string | null, signal?: AbortSignal) {
  return apiClient.get<GpuClocksEventsDto>(`${nodePath(nodeId)}/gpu/health/clocks-events`, { params: { gpuId: gpuId ?? undefined }, signal })
}

export function fetchGpuXidErrors(nodeId: string, gpuId: string | null, signal?: AbortSignal) {
  return apiClient.get<GpuXidErrorsDto>(`${nodePath(nodeId)}/gpu/health/xid-errors`, { params: { gpuId: gpuId ?? undefined }, signal })
}

/**
 * ── G. VM (DESIGN-005) — 시계열은 전부 `interval`(from/to 없음, DIFF-014 준용) ──
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-039 / RESOURCE-EXPLORER-UI-DESIGN-015: `vm/cpu/summary`·`vm/cpu/devices`를
 *   "빈 스키마(`VmCpuSummaryResponse {}`)라 미사용"으로 본 DIFF-037은 오판정이었다 — 2026-09-16 재대조 결과
 *   `CpuSummaryResponse`(4지표)·`PageResponse<VmCpuListItemResponse>`(6필드)로 확인되어 CPU 개요 탭에 연동한다(api-contract §8-1).
 */

export function fetchVmSummary(scope: VmScope, signal?: AbortSignal) {
  return apiClient.get<VmSummaryDto>(`${BASE}/vm/summary`, { params: vmParams(scope), signal })
}

export function fetchVmInfo(scope: VmScope, signal?: AbortSignal) {
  return apiClient.get<VmInfoDto>(`${BASE}/vm/info`, { params: vmParams(scope), signal })
}

/** metric 생략 → 6종 배열(NETWORK 2시리즈) */
export function fetchVmTrends(scope: VmScope, interval: string, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto[]>(`${BASE}/vm/metrics/trend`, { params: { ...vmParams(scope), interval }, signal })
}

/** VM CPU 개요 — 노드 CPU(E1)와 같은 `CpuSummaryResponse` (DIFF-039) */
export function fetchVmCpuSummary(scope: VmScope, signal?: AbortSignal) {
  return apiClient.get<CpuSummaryDto>(`${BASE}/vm/cpu/summary`, { params: vmParams(scope), signal })
}

/** VM CPU 목록 — 서버 `page(1-based)/size/sort`. 노드 CPU 목록과 컬럼 집합이 다르다(cpuId·클럭·수집 시각 없음) */
export function fetchVmCpuDevices(scope: VmScope, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<VmCpuListItemDto>>(`${BASE}/vm/cpu/devices`, {
    params: { ...vmParams(scope), ...toListParams(list) },
    signal,
  })
}

export type VmCategory = 'cpu' | 'memory' | 'network'

export function fetchVmCategoryTrend(scope: VmScope, category: VmCategory, metric: string, interval: string, signal?: AbortSignal) {
  return apiClient.get<MetricTrendDto>(`${BASE}/vm/${category}/metrics/trend`, { params: { ...vmParams(scope), metric, interval }, signal })
}

// ── F. 수집 서비스 변경 (DESIGN-013) — RESOURCE-EXPLORER-API-UI-DIFF-034: 저장 ≠ 수집 시작 ──

export function fetchDiscoveredServices(nodeId: string, signal?: AbortSignal) {
  return apiClient.get<DiscoveredServiceDto[]>(`${nodePath(nodeId)}/services/discovered`, { signal })
}

/** 위저드 2단계 "다음" — 검증 성공은 단계 진행만(저장 아님) */
export function validateCollectService(nodeId: string, body: CollectServiceRequestDto) {
  return apiClient.post<CollectServiceValidationDto>(`${nodePath(nodeId)}/services/validate`, { body })
}

export function createCollectService(nodeId: string, body: CollectServiceRequestDto) {
  return apiClient.post<CollectServiceDetailDto>(`${nodePath(nodeId)}/services`, { body })
}

export function updateCollectService(nodeId: string, serviceId: string, body: CollectServiceRequestDto) {
  return apiClient.put<CollectServiceDetailDto>(`${nodePath(nodeId)}/services/${encodeURIComponent(serviceId)}`, { body })
}

export function deleteCollectService(nodeId: string, serviceId: string) {
  return apiClient.delete<void>(`${nodePath(nodeId)}/services/${encodeURIComponent(serviceId)}`)
}
