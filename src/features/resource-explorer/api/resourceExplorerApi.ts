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
  /**
   * RESOURCE-EXPLORER-API-UI-DIFF-048(←031): 2026-09-17 계약에서 4 필드가 정식 추가됐다(B-1 충족).
   * `vmId`는 `vm/*` API에 그대로 넘길 **순수 id**로 기대하나 **값 형식이 문서에 없다**(A-12).
   */
  nsId?: string | null
  infraId?: string | null
  nodeGroupId?: string | null
  vmId?: string | null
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

// ── E. 카테고리 공용 (RESOURCE-EXPLORER-UI-DESIGN-020) ──

/**
 * 카테고리 조회 스코프 — 물리 노드와 VM의 **유일한 차이**.
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-055: 신규 6 카테고리의 응답 schema·metric enum이 노드와 VM에서 동일 타입이라
 *   화면 컴포넌트를 공유한다. 화면은 이 타입만 알고 `nodeId`·`nsId`·`vmId` 같은 스코프 필드명을 몰라야 한다(DESIGN-020).
 * 어댑터로 흡수하지 않는 차이 3종은 타입·표로 따로 드러낸다:
 *   ① `cpu/devices` 정렬 필드(노드 9 / VM 5) ② Memory·Network metric enum ③ 기간 모드(DIFF-050, model/period.ts)
 */
export type CategoryScope = { kind: 'node'; nodeId: string } | { kind: 'vm'; roleName: string; nsId: string; infraId: string; vmId: string }

/** API path 세그먼트 = 계약 경로 그대로. 노드·VM이 같은 문자열을 쓴다(api-contract §14-1·§14-2). */
export type CategoryKey = 'cpu' | 'memory' | 'network' | 'file-system' | 'disk-io' | 'process' | 'service-status' | 'swap' | 'system'

/**
 * 카테고리 endpoint의 URL·파라미터를 만드는 **유일한 지점**.
 * RESOURCE-EXPLORER-API-UI-DIFF-047: VM 스코프는 `vmId`를 보낸다(구 `nodeId`). 노드는 path에 `nodeId`를 유지한다.
 */
function categoryRequest(scope: CategoryScope, category: CategoryKey, suffix: string): { url: string; params: QueryParams } {
  return scope.kind === 'node'
    ? { url: `${nodePath(scope.nodeId)}/${category}/${suffix}`, params: {} }
    : { url: `${BASE}/vm/${category}/${suffix}`, params: { roleName: scope.roleName, nsId: scope.nsId, infraId: scope.infraId, vmId: scope.vmId } }
}

/** 카테고리 개요 KPI — 응답 타입은 카테고리별로 호출부가 지정한다(schema는 노드·VM 공용) */
export function fetchCategorySummary<T>(scope: CategoryScope, category: CategoryKey, signal?: AbortSignal) {
  const { url, params } = categoryRequest(scope, category, 'summary')
  return apiClient.get<T>(url, { params, signal })
}

/** 카테고리 모니터링 차트 — RESOURCE-EXPLORER-API-UI-DIFF-050: 기간은 `interval`, `step`을 보내지 않는다 */
export function fetchCategoryTrend(scope: CategoryScope, category: CategoryKey, metric: string, interval: string, signal?: AbortSignal) {
  const { url, params } = categoryRequest(scope, category, 'metrics/trend')
  return apiClient.get<MetricTrendDto>(url, { params: { ...params, metric, interval }, signal })
}

/** 카테고리 목록(장치·마운트·유닛) — 서버 정렬·페이징. `extra`는 카테고리별 필터(state 등) */
export function fetchCategoryList<T>(scope: CategoryScope, category: CategoryKey, suffix: string, list: ListQuery, extra: QueryParams = {}, signal?: AbortSignal) {
  const { url, params } = categoryRequest(scope, category, suffix)
  return apiClient.get<PageResponse<T>>(url, { params: { ...params, ...extra, ...toListParams(list) }, signal })
}

// ── E. CPU ──

export function fetchCpuSummary(scope: CategoryScope, signal?: AbortSignal) {
  return fetchCategorySummary<CpuSummaryDto>(scope, 'cpu', signal)
}

/** RESOURCE-EXPLORER-API-UI-DIFF-055: 노드는 9 정렬필드, VM은 5 — 응답 폭이 다르다(sortFields 표로 분리) */
export function fetchCpuDevices(scope: CategoryScope, list: ListQuery, signal?: AbortSignal) {
  return fetchCategoryList<CpuDeviceListItemDto>(scope, 'cpu', 'devices', list, {}, signal)
}

/** RESOURCE-EXPLORER-API-UI-DIFF-049·050: metric 9종(노드·VM 공통) + `interval` */
export function fetchCpuTrend(scope: CategoryScope, metric: string, interval: string, signal?: AbortSignal) {
  return fetchCategoryTrend(scope, 'cpu', metric, interval, signal)
}

// ── E. Disk I/O (RESOURCE-EXPLORER-API-UI-DIFF-051·052 — 신규) ──

export function fetchDiskIoSummary(scope: CategoryScope, signal?: AbortSignal) {
  return fetchCategorySummary<DiskIoSummaryDto>(scope, 'disk-io', signal)
}

export function fetchDiskIoDevices(scope: CategoryScope, list: ListQuery, signal?: AbortSignal) {
  return fetchCategoryList<DiskIoDeviceListItemDto>(scope, 'disk-io', 'devices', list, {}, signal)
}

/** `device` 생략 시 전체 합산(지연은 IOPS 가중, 사용률은 평균 — 계약 설명) */
export function fetchDiskIoTrend(scope: CategoryScope, metric: string, interval: string, device: string | null, signal?: AbortSignal) {
  const { url, params } = categoryRequest(scope, 'disk-io', 'metrics/trend')
  return apiClient.get<MetricTrendDto>(url, { params: { ...params, metric, interval, device: device ?? undefined }, signal })
}

// ── E. Process · Service Status · Swap · System (신규) ──

export function fetchProcessSummary(scope: CategoryScope, signal?: AbortSignal) {
  return fetchCategorySummary<ProcessSummaryDto>(scope, 'process', signal)
}

export function fetchServiceStatusSummary(scope: CategoryScope, signal?: AbortSignal) {
  return fetchCategorySummary<ServiceStatusSummaryDto>(scope, 'service-status', signal)
}

/** 서버 `state` 필터(5종)·`keyword`(유닛명 부분일치) — 계약 열거값만 */
export function fetchServiceUnits(scope: CategoryScope, list: ListQuery, state: string | null, signal?: AbortSignal) {
  return fetchCategoryList<ServiceUnitListItemDto>(scope, 'service-status', 'units', list, { state: state ?? undefined }, signal)
}

export function fetchSwapSummary(scope: CategoryScope, signal?: AbortSignal) {
  return fetchCategorySummary<SwapSummaryDto>(scope, 'swap', signal)
}

export function fetchSystemSummary(scope: CategoryScope, signal?: AbortSignal) {
  return fetchCategorySummary<SystemSummaryDto>(scope, 'system', signal)
}

/** 게스트 OS 실측 정보 — Tumblebug 사양·이미지는 `vm/info`(별개, 계약 명시) */
export function fetchSystemInfo(scope: CategoryScope, signal?: AbortSignal) {
  const { url, params } = categoryRequest(scope, 'system', 'info')
  return apiClient.get<SystemInfoDto>(url, { params, signal })
}

// ── E. File system ──

export function fetchFsSummary(scope: CategoryScope, signal?: AbortSignal) {
  return fetchCategorySummary<FileSystemGroupSummaryDto>(scope, 'file-system', signal)
}

export function fetchFsMounts(scope: CategoryScope, list: ListQuery, signal?: AbortSignal) {
  return fetchCategoryList<FileSystemMountListItemDto>(scope, 'file-system', 'mounts', list, {}, signal)
}

/** 표본 없는 마운트는 **404** — 오류가 아니라 "표본 없음" 빈 상태로 처리한다(FR-068) */
export function fetchFsMountSummary(scope: CategoryScope, mountPath: string, signal?: AbortSignal) {
  const { url, params } = categoryRequest(scope, 'file-system', 'mount/summary')
  return apiClient.get<FileSystemMountSummaryDto>(url, { params: { ...params, mountPath }, signal })
}

export function fetchFsMountInfo(scope: CategoryScope, mountPath: string, signal?: AbortSignal) {
  const { url, params } = categoryRequest(scope, 'file-system', 'mount/info')
  return apiClient.get<FileSystemMountInfoDto>(url, { params: { ...params, mountPath }, signal })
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


// ── E. 신규 카테고리 DTO (RESOURCE-EXPLORER-API-UI-DIFF-051·052·055) ──
//
// 노드·VM이 **같은 schema를 공유**한다(DIFF-055). 전 필드 optional — mapper가 null을 보존해
// "미수집(null)"과 "값 0"을 서로 다르게 표시한다(FR-066).

export interface DiskIoSummaryDto {
  deviceCount?: number | null
  readBytesPerSec?: number | null
  writeBytesPerSec?: number | null
  readIops?: number | null
  writeIops?: number | null
  readLatencyMs?: number | null
  writeLatencyMs?: number | null
  utilizationPercent?: number | null
}

export interface DiskIoDeviceListItemDto {
  device?: string | null
  readBytesPerSec?: number | null
  writeBytesPerSec?: number | null
  readIops?: number | null
  writeIops?: number | null
  /** 구간에 I/O가 없는 장치의 지연은 null — 0으로 표기하지 않는다 */
  readLatencyMs?: number | null
  writeLatencyMs?: number | null
  utilizationPercent?: number | null
}

export interface StateCountDto {
  state?: string | null
  count?: number | null
}

export interface ProcessSummaryDto {
  runningCount?: number | null
  blockedCount?: number | null
  /** `--collector.processes` 없으면 null */
  processCount?: number | null
  threadCount?: number | null
  forksPerSec?: number | null
  /** 서버 코드 원값(R/S/D/Z/T…) — 한글 매핑을 만들지 않는다(research D-67) */
  processesByState?: StateCountDto[] | null
}

export interface ServiceStatusSummaryDto {
  /** `--collector.systemd` 없으면 **전 필드 null** */
  totalCount?: number | null
  activeCount?: number | null
  inactiveCount?: number | null
  failedCount?: number | null
  activatingCount?: number | null
  deactivatingCount?: number | null
}

export interface ServiceUnitListItemDto {
  name?: string | null
  type?: string | null
  /** ACTIVE|INACTIVE|FAILED|ACTIVATING|DEACTIVATING — systemd 표준 용어라 번역하지 않는다 */
  state?: string | null
}

export interface SwapSummaryDto {
  totalGb?: number | null
  usedGb?: number | null
  freeGb?: number | null
  /** 스왈이 없는 VM은 용량 0 + 사용률 null */
  usedPercent?: number | null
  swapInPerSec?: number | null
  swapOutPerSec?: number | null
}

export interface SystemSummaryDto {
  /** **초** — 일·시간 표기는 프론트(explorerFormat.formatUptime). 노드 정보의 `uptimeDays`와 다른 필드 */
  uptimeSeconds?: number | null
  load1?: number | null
  load5?: number | null
  load15?: number | null
  coreCount?: number | null
  contextSwitchesPerSec?: number | null
  interruptsPerSec?: number | null
}

export interface SystemInfoDto {
  hostname?: string | null
  osName?: string | null
  osVersion?: string | null
  kernelRelease?: string | null
  architecture?: string | null
  bootTime?: string | null
  /** 표본 없으면 UNAVAILABLE */
  collectStatus?: string | null
  lastCollectedAt?: string | null
}

// ── 그룹 루트 DTO (RESOURCE-EXPLORER-API-UI-DIFF-056·057) ──

/** 스택바 4버킷 + 총계 — 자원이 없으면 0/0/0/0 */
export interface ResourceStatusSummaryDto {
  total?: number | null
  running?: number | null
  error?: number | null
  pending?: number | null
  stop?: number | null
}

export interface PhysicalRootSummaryDto {
  mdcCount?: number | null
  nodeCount?: number | null
  /**
   * 호스트 위 **1세부 가상자원** 수 — Tumblebug VM이 아니다(research D-72).
   * 라벨을 "가상머신"으로 쓰면 가상머신 그룹 수치와 어긋난 것처럼 보인다.
   */
  vmCount?: number | null
  runningCount?: number | null
  pendingCount?: number | null
  stopCount?: number | null
  errorCount?: number | null
}

export interface PhysicalRootMdcListItemDto {
  mdcId?: string | null
  name?: string | null
  nodeCount?: number | null
  nodeStatus?: ResourceStatusSummaryDto | null
  vmCount?: number | null
  vmStatus?: ResourceStatusSummaryDto | null
}

export interface VmRootSummaryDto {
  namespaceCount?: number | null
  infraCount?: number | null
  /** **Tumblebug VM 수** — 물리 그룹의 vmCount와 모수가 다르다 */
  vmCount?: number | null
  runningCount?: number | null
  pendingCount?: number | null
  stopCount?: number | null
  errorCount?: number | null
  /** RESOURCE-EXPLORER-API-UI-DIFF-058: 부분 최신성 경고 — 오류가 아니다(DESIGN-029) */
  tumblebugUnavailable?: boolean | null
}

export interface VmRootNamespaceListItemDto {
  nsId?: string | null
  name?: string | null
  infraCount?: number | null
  vmCount?: number | null
  vmStatus?: ResourceStatusSummaryDto | null
  tumblebugUnavailable?: boolean | null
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
  /**
   * VM id — RESOURCE-EXPLORER-API-UI-DIFF-047: 계약 파라미터명이 `nodeId` → **`vmId`**로 개명됐다(2026-09-17 Swagger).
   * 값 체계는 그대로다: **순수 id**(`openstack-nodegroup-01-1`). 트리 `resourceId` 원형(`TB:ns/infra/vm`)을 넣으면 404(api-contract §13).
   * 물리 노드(`node/{nodeId}/**`)는 여전히 `nodeId`이므로 **문자열 전체 치환 금지**(api-contract §14-1 유지 예외 목록).
   */
  vmId: string
}

const vmParams = (scope: VmScope): QueryParams => ({ roleName: scope.roleName, nsId: scope.nsId, infraId: scope.infraId, vmId: scope.vmId })


// ── 그룹 루트 (RESOURCE-EXPLORER-API-UI-DIFF-056·057 — DESIGN-027·028) ──
//
// **기존 개념과 다른 계층이다**(research D-70):
//   물리 노드 그룹(PHYSICAL_ROOT) = MDC의 **부모**  ≠  "노드 그룹"(=MDC, US2)
//   가상머신 그룹(VM_ROOT)      = Namespace의 **부모**  ≠  Tumblebug NodeGroup(Infra 하위)
// 둘 다 `roleName`만으로 식별되므로 query key에 계층 리터럴을 넣어 캐시를 분리한다(DESIGN-031).
// `roleName`이 토큰 역할이 아니면 **404** — 권한으로 단정하지 않는다(DIFF-059, Q-12 미해소).

const physicalRootPath = (roleName: string) => `${BASE}/role/${encodeURIComponent(roleName)}/physical-root`
const vmRootPath = (roleName: string) => `${BASE}/role/${encodeURIComponent(roleName)}/vm-root`

export function fetchPhysicalRootSummary(roleName: string, signal?: AbortSignal) {
  return apiClient.get<PhysicalRootSummaryDto>(`${physicalRootPath(roleName)}/summary`, { signal })
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-060: 계약 설명상 역할 패널 `node-status`와 **같은 값**이지만 계층 전용 endpoint를 쓴다.
 * 두 화면은 독립적으로 열리고 캐시 키가 다르며, 같다는 보장이 계약 설명뿐이라 화면 간 값을 옮겨 쓰지 않는다.
 * 기존 역할·MDC·Namespace·Infra·NodeGroup 화면은 **어느 것도 대체되지 않는다**(FR-074).
 */
export function fetchPhysicalRootNodeStatus(roleName: string, signal?: AbortSignal) {
  return apiClient.get<ResourceStatusDistributionDto>(`${physicalRootPath(roleName)}/node-status`, { signal })
}

export function fetchPhysicalRootMdcs(roleName: string, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<PhysicalRootMdcListItemDto>>(`${physicalRootPath(roleName)}/mdcs`, { params: toListParams(list), signal })
}

export function fetchVmRootSummary(roleName: string, signal?: AbortSignal) {
  return apiClient.get<VmRootSummaryDto>(`${vmRootPath(roleName)}/summary`, { signal })
}

export function fetchVmRootVmStatus(roleName: string, signal?: AbortSignal) {
  return apiClient.get<ResourceStatusDistributionDto>(`${vmRootPath(roleName)}/vm-status`, { signal })
}

/** `keyword`는 **이름·nsId 양쪽**을 검색한다(계약 명시) */
export function fetchVmRootNamespaces(roleName: string, list: ListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<VmRootNamespaceListItemDto>>(`${vmRootPath(roleName)}/namespaces`, { params: toListParams(list), signal })
}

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

export function fetchMemoryTrend(scope: CategoryScope, metric: string, interval: string, signal?: AbortSignal) {
  return fetchCategoryTrend(scope, 'memory', metric, interval, signal)
}

export function fetchNetworkTrend(scope: CategoryScope, metric: string, interval: string, signal?: AbortSignal) {
  return fetchCategoryTrend(scope, 'network', metric, interval, signal)
}

export function fetchFsTrend(scope: CategoryScope, metric: string, interval: string, signal?: AbortSignal) {
  return fetchCategoryTrend(scope, 'file-system', metric, interval, signal)
}

export function fetchFsMountTrend(scope: CategoryScope, mountPath: string, metric: string, interval: string, signal?: AbortSignal) {
  const { url, params } = categoryRequest(scope, 'file-system', 'mount/metrics/trend')
  return apiClient.get<MetricTrendDto>(url, { params: { ...params, mountPath, metric, interval }, signal })
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-033: GPU별 분해 시리즈 — 지표 세트는 계약이 "변경 가능" 명시.
 * RESOURCE-EXPLORER-API-UI-DIFF-050: 노드 GPU(그룹·장치) **2종만** `from/to/step`을 유지한다.
 *   나머지 노드·VM trend는 전부 `interval`로 바뀌었다 — 이 비대칭이 `TrendPeriod` 유니언의 존재 이유다(model/period.ts).
 */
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
