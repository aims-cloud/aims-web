import type {
  CpuItemViewModel,
  CpuSummaryViewModel,
  ResourceStatusDistributionViewModel,
  ResourceStatusKind,
  VmCpuItemViewModel,
  ExplorerTreeItem,
  FileSystemGroupSummaryViewModel,
  FileSystemItemViewModel,
  FileSystemMountInfoViewModel,
  FileSystemMountSummaryViewModel,
  GpuDeviceInfoViewModel,
  GpuDeviceSummaryViewModel,
  GpuGroupSummaryViewModel,
  GpuHealthSummaryViewModel,
  GpuItemViewModel,
  GroupStatusSummaryViewModel,
  HealthCardKind,
  HealthCardStatus,
  HealthCardViewModel,
  HealthLevel,
  MetricSeriesViewModel,
  NodeInfoViewModel,
  NodeStatus,
  NodeSummaryCardsViewModel,
  NodeSummaryViewModel,
  PagedResult,
  RoleAreaItemViewModel,
  RoleListItemViewModel,
  RoleSummaryViewModel,
  RootSummaryViewModel,
  ServiceItemViewModel,
  StatusSummaryVM,
  NamespaceSummaryViewModel,
  InfraSummaryViewModel,
  InfraListItemViewModel,
  NodeGroupListItemViewModel,
  VmListItemViewModel,
  VmInfoViewModel,
  NodeVmListItemViewModel,
  DailyUsageViewModel,
  DiscoveredServiceViewModel,
  CollectServiceValidationViewModel,
  ServiceDetailViewModel,
  CollectOverviewViewModel,
  GpuCollectStatusViewModel,
  GpuCollectHealth,
  PcieReplayViewModel,
  ClocksEventViewModel,
  XidSummaryViewModel,
  XidErrorEntryViewModel,
  DiskIoSummaryViewModel,
  DiskIoDeviceViewModel,
  ProcessSummaryViewModel,
  ServiceStatusSummaryViewModel,
  ServiceUnitViewModel,
  SwapSummaryViewModel,
  SystemSummaryViewModel,
  SystemInfoViewModel,
  ResourceStatusSummaryViewModel,
  PhysicalRootSummaryViewModel,
  PhysicalRootMdcViewModel,
  VmRootSummaryViewModel,
  VmRootNamespaceViewModel,
} from '../types/explorer'
import type {
  CollectServiceDto,
  CpuDeviceListItemDto,
  CpuSummaryDto,
  ResourceStatusDistributionDto,
  VmCpuListItemDto,
  FileSystemGroupSummaryDto,
  FileSystemMountInfoDto,
  FileSystemMountListItemDto,
  FileSystemMountSummaryDto,
  GpuDeviceInfoDto,
  GpuDeviceListItemDto,
  GpuDeviceSummaryDto,
  GpuGroupSummaryDto,
  GpuHealthSummaryDto,
  HealthCardDto,
  MdcSummaryDto,
  MetricTrendDto,
  NodeInfoDto,
  NodeListItemDto,
  NodeSummaryDto,
  NodeTopDto,
  PageResponse,
  ResourceTreeNodeDto,
  RoleAreaListItemDto,
  RoleListItemDto,
  RoleSummaryDto,
  RootSummaryDto,
  StatusSummaryDto,
  NamespaceSummaryDto,
  InfraSummaryDto,
  InfraListItemDto,
  NodeGroupListItemDto,
  NodeGroupSummaryDto,
  VmTopDto,
  VmListItemDto,
  VmSummaryDto,
  VmInfoDto,
  NodeVmListItemDto,
  NodeDailyUsageDto,
  DiscoveredServiceDto,
  CollectServiceValidationDto,
  CollectServiceDetailDto,
  GpuCollectStatusDto,
  GpuDeviceCollectStatusDto,
  GpuPcieReplayDto,
  GpuClocksEventsDto,
  GpuXidErrorsDto,
  DiskIoDeviceListItemDto,
  DiskIoSummaryDto,
  PhysicalRootMdcListItemDto,
  PhysicalRootSummaryDto,
  ProcessSummaryDto,
  ResourceStatusSummaryDto,
  ServiceStatusSummaryDto,
  ServiceUnitListItemDto,
  SwapSummaryDto,
  SystemInfoDto,
  SystemSummaryDto,
  VmRootNamespaceListItemDto,
  VmRootSummaryDto,
} from './resourceExplorerApi'

/**
 * 서버 DTO → 화면 모델 (query contract §1). null 보존, 단위 변환 없음(표시 계층 `model/explorerFormat.ts`).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-029: 숫자가 아니면 null(미수집), 0은 0. 미지 enum 문자열(status·collectStatus·kind)은 원값 보존.
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`자원 탐색기 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null
const str = (value: unknown): string | null => (typeof value === 'string' && value !== '' ? value : null)
const strList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []

function requireArray<T>(value: T[] | null | undefined, field: string): T[] {
  if (value === null || value === undefined) return []
  if (!Array.isArray(value)) throw new MappingError(field, '배열이 아님')
  return value
}

function requireObject<T extends object>(value: T | null | undefined, field: string): T {
  if (value === null || value === undefined || typeof value !== 'object') throw new MappingError(field, '객체가 아님')
  return value
}

/** RESOURCE-EXPLORER-API-UI-DIFF-028: RUNNING|PENDING|STOP|ERROR → 소문자, 미지 값은 null(원값은 statusRaw) */
export function mapStatus(value: unknown): NodeStatus | null {
  if (value === 'RUNNING') return 'running'
  if (value === 'PENDING') return 'pending'
  if (value === 'STOP') return 'stop'
  if (value === 'ERROR') return 'error'
  return null
}

export function mapPage<TDto, TVm>(
  page: PageResponse<TDto>,
  fallback: { pageIndex: number; pageSize: number },
  mapItem: (dto: TDto, index: number) => TVm,
): PagedResult<TVm> {
  const source = requireObject(page, 'page')
  return {
    items: requireArray(source.items, 'items').map(mapItem),
    page: num(source.page) ?? fallback.pageIndex + 1,
    size: num(source.size) ?? fallback.pageSize,
    totalElements: num(source.totalElements) ?? 0,
    totalPages: num(source.totalPages) ?? 0,
  }
}

// ── A. 트리 ──

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-002·003: 중첩 `children` → parentId 평면 배열. 라벨 = `name`.
 * id 중복은 첫 항목 유지(방어 — 서버가 고유 id를 부여). 식별자 필드(resourceId·roleName·mdcId)를 그대로 보존한다.
 */
export function flattenTree(root: ResourceTreeNodeDto | null | undefined): ExplorerTreeItem[] {
  const source = requireObject(root, 'tree')
  const items: ExplorerTreeItem[] = []
  const seen = new Set<string>()
  const walk = (node: ResourceTreeNodeDto, parentId: string | null) => {
    const id = str(node.id)
    if (id === null) throw new MappingError('tree.id', '누락')
    if (!seen.has(id)) {
      seen.add(id)
      items.push({
        id,
        parentId,
        name: str(node.name) ?? id,
        type: str(node.type) ?? 'UNKNOWN',
        resourceId: str(node.resourceId),
        roleName: str(node.roleName),
        mdcId: str(node.mdcId),
        nsId: str(node.nsId),
        infraId: str(node.infraId),
        nodeGroupId: str(node.nodeGroupId),
        // RESOURCE-EXPLORER-API-UI-DIFF-048: 신규 필드 — 값 형식 미확인(A-12)이라 파싱 fallback을 함께 유지한다
        vmId: str(node.vmId),
        provider: str(node.provider),
        status: str(node.status),
        monitoringStatus: str(node.monitoringStatus),
        leaf: node.leaf === true,
        childCount: num(node.childCount),
      })
    }
    for (const child of requireArray(node.children, 'tree.children')) walk(child, id)
  }
  walk(source, null)
  return items
}

// ── B. 전체 자원 · 역할 ──

export function mapStatusSummary(dto: StatusSummaryDto | null | undefined): StatusSummaryVM | null {
  if (dto === null || dto === undefined) return null
  return { total: num(dto.total), running: num(dto.running), error: num(dto.error), pending: num(dto.pending), stop: num(dto.stop) }
}

export function mapRootSummary(dto: RootSummaryDto | null | undefined): RootSummaryViewModel {
  const s = requireObject(dto, 'root/summary')
  return {
    roleCount: num(s.roleCount),
    mdcCount: num(s.mdcCount),
    nodeCount: num(s.nodeCount),
    vmCount: num(s.vmCount),
    runningCount: num(s.runningCount),
    pendingCount: num(s.pendingCount),
    stopCount: num(s.stopCount),
    errorCount: num(s.errorCount),
  }
}

export function mapRoleListItem(dto: RoleListItemDto, index: number): RoleListItemViewModel {
  return {
    roleName: str(dto.roleName) ?? `role-${index}`,
    name: str(dto.name),
    managerName: str(dto.managerName),
    memberCount: num(dto.memberCount),
    mdcCount: num(dto.mdcCount),
    nodeCount: num(dto.nodeCount),
    nodeStatus: mapStatusSummary(dto.nodeStatus),
    vmCount: num(dto.vmCount),
    vmStatus: mapStatusSummary(dto.vmStatus),
  }
}

/** RESOURCE-EXPLORER-API-UI-DIFF-007: 배포영역 수 1장 ↔ mdcCount·namespaceCount 2값 → 합산 없이 분리 보존 */
export function mapRoleSummary(dto: RoleSummaryDto | null | undefined): RoleSummaryViewModel {
  const s = requireObject(dto, 'role/summary')
  return {
    memberCount: num(s.memberCount),
    mdcCount: num(s.mdcCount),
    namespaceCount: num(s.namespaceCount),
    nodeCount: num(s.nodeCount),
    vmCount: num(s.vmCount),
    runningCount: num(s.runningCount),
    pendingCount: num(s.pendingCount),
    stopCount: num(s.stopCount),
    errorCount: num(s.errorCount),
  }
}

export function mapRoleArea(dto: RoleAreaListItemDto, index: number): RoleAreaItemViewModel {
  return {
    areaId: str(dto.areaId) ?? `area-${index}`,
    kind: str(dto.kind),
    name: str(dto.name),
    nodeCount: num(dto.nodeCount),
    nodeStatus: mapStatusSummary(dto.nodeStatus),
    vmCount: num(dto.vmCount),
    vmStatus: mapStatusSummary(dto.vmStatus),
  }
}

// ── C. 노드 그룹 ──

/** RESOURCE-EXPLORER-API-UI-DIFF-010: 카드는 서버 집계값 — 클라이언트 재집계 없음 */
export function mapGroupStatusSummary(dto: MdcSummaryDto | null | undefined): GroupStatusSummaryViewModel {
  const s = requireObject(dto, 'mdc/summary')
  return {
    totalCount: num(s.totalCount),
    runningCount: num(s.runningCount),
    pendingCount: num(s.pendingCount),
    stopCount: num(s.stopCount),
    errorCount: num(s.errorCount),
  }
}

/** RESOURCE-EXPLORER-API-UI-DIFF-011: Top 5 행 — 서버가 미수집 대상을 제외하므로 행 수 < 5는 "-" 빈 행(UI 책임) */
export function mapNodeTop(dto: NodeTopDto, index: number): NodeSummaryViewModel {
  return {
    id: str(dto.nodeId) ?? `top-${index}`,
    name: str(dto.name),
    alias: str(dto.alias),
    status: mapStatus(dto.status),
    statusRaw: str(dto.status),
    ipAddresses: [],
    cpuPercent: num(dto.cpuUtilization),
    memoryPercent: num(dto.memoryUtilization),
    fileSystemPercent: num(dto.fileSystemUtilization),
    value: num(dto.value),
    fileSystemFreeGb: num(dto.fileSystemFreeGb),
    fileSystemTotalGb: num(dto.fileSystemTotalGb),
  }
}

/** RESOURCE-EXPLORER-API-UI-DIFF-012: ipAddresses 배열 보존, 사용률 %만(사용/전체 없음), null = 미수집 */
export function mapNodeListItem(dto: NodeListItemDto, index: number): NodeSummaryViewModel {
  return {
    id: str(dto.nodeId) ?? `node-${index}`,
    name: str(dto.name),
    alias: str(dto.alias),
    status: mapStatus(dto.status),
    statusRaw: str(dto.status),
    ipAddresses: strList(dto.ipAddresses),
    cpuPercent: num(dto.cpuUtilization),
    memoryPercent: num(dto.memoryUtilization),
    fileSystemPercent: num(dto.fileSystemUtilization),
    value: null,
    fileSystemFreeGb: null,
    fileSystemTotalGb: null,
  }
}

// ── D. 개별 노드 ──

/** RESOURCE-EXPLORER-API-UI-DIFF-013: network B/s 원값 보존(단위 변환은 표시 계층) */
export function mapNodeSummaryCards(dto: NodeSummaryDto | null | undefined): NodeSummaryCardsViewModel {
  const s = requireObject(dto, 'node/summary')
  return {
    lastUpdatedAt: str(s.lastUpdatedAt),
    cpuPercent: num(s.cpu?.utilizationPercent),
    cpuCoreCount: num(s.cpu?.coreCount),
    memoryPercent: num(s.memory?.utilizationPercent),
    memoryFreeGb: num(s.memory?.freeGb),
    memoryTotalGb: num(s.memory?.totalGb),
    fsPercent: num(s.fileSystem?.utilizationPercent),
    fsFreeGb: num(s.fileSystem?.freeGb),
    fsTotalGb: num(s.fileSystem?.totalGb),
    networkReceiveBytesPerSec: num(s.networkTraffic?.receiveBytesPerSec),
    networkTransmitBytesPerSec: num(s.networkTraffic?.transmitBytesPerSec),
    gpuPercent: num(s.gpu?.utilizationPercent),
    gpuCount: num(s.gpu?.gpuCount),
    vramPercent: num(s.vram?.utilizationPercent),
    vramFreeGb: num(s.vram?.freeGb),
    vramTotalGb: num(s.vram?.totalGb),
  }
}

/**
 * 시계열 1건 — `dataPoints`를 timestamp 오름차순으로 정렬하고 value null을 보존한다(보간·생성 금지).
 * timestamp가 없는 포인트는 버린다. `name`(카드 제목)은 호출자가 metric 코드로 정한다.
 */
export function mapMetricTrend(dto: MetricTrendDto | null | undefined, name: string): MetricSeriesViewModel {
  const s = requireObject(dto, 'metrics/trend')
  return {
    metric: str(s.metric),
    name,
    unit: str(s.unit),
    series: requireArray(s.series, 'metrics/trend.series').map((series) => ({
      name: str(series.name),
      points: requireArray(series.dataPoints, 'metrics/trend.dataPoints')
        .flatMap((point) => {
          const timestamp = num(point.timestamp)
          return timestamp === null ? [] : [{ timestamp, value: num(point.value) }]
        })
        .sort((a, b) => a.timestamp - b.timestamp),
    })),
  }
}

/** RESOURCE-EXPLORER-API-UI-DIFF-014: metric 생략 응답(6종 배열) → 카드 제목 표 */
export const NODE_TREND_TITLES: Record<string, string> = {
  CPU: 'CPU',
  MEMORY: 'Memory',
  FILE_SYSTEM: 'File System',
  NETWORK: 'Network Traffic',
  GPU: 'GPU',
  VRAM: 'VRAM',
}

export function mapNodeTrends(list: MetricTrendDto[] | null | undefined): MetricSeriesViewModel[] {
  return requireArray(list, 'node/metrics/trend').map((dto) => {
    const metric = str(dto.metric) ?? ''
    return mapMetricTrend(dto, NODE_TREND_TITLES[metric] ?? metric)
  })
}

/** RESOURCE-EXPLORER-API-UI-DIFF-015: provider·platformType 배지 */
export function mapNodeInfo(dto: NodeInfoDto | null | undefined): NodeInfoViewModel {
  const s = requireObject(dto, 'node/info')
  return {
    nodeId: str(s.nodeId),
    name: str(s.name),
    ip: str(s.ip),
    uptimeDays: num(s.uptimeDays),
    type: str(s.type),
    vmCount: num(s.vmCount),
    cpuAllocatedCores: num(s.cpuAllocatedCores),
    memoryAllocatedGb: num(s.memoryAllocatedGb),
    storage: str(s.storage),
    provider: str(s.provider),
    platformType: str(s.platformType),
  }
}

/** RESOURCE-EXPLORER-API-UI-DIFF-018: status(수집 상태)와 logStatus(로그 유무)를 분리 보존 — 설정 저장 ≠ 실제 수집 */
export function mapService(dto: CollectServiceDto, index: number): ServiceItemViewModel {
  return {
    serviceId: str(dto.serviceId) ?? `service-${index}`,
    serviceName: str(dto.serviceName),
    status: str(dto.status),
    logStatus: str(dto.logStatus),
    port: num(dto.port),
    pid: num(dto.pid),
    description: str(dto.description),
    capabilities: strList(dto.capabilities),
  }
}

// ── E. CPU ──

export function mapCpuSummary(dto: CpuSummaryDto | null | undefined): CpuSummaryViewModel {
  const s = requireObject(dto, 'cpu/summary')
  return {
    usedPercent: num(s.usedPercent),
    ioWaitPercent: num(s.ioWaitPercent),
    systemPercent: num(s.systemPercent),
    stealPercent: num(s.stealPercent),
  }
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-040 / RESOURCE-EXPLORER-UI-DESIGN-016 — 노드·가상머신 상태 도넛.
 * 계약 enum(RUNNING|ERROR|PENDING|STOP) 밖의 버킷은 버리고, 누락 버킷을 0으로 만들지 않는다(없는 데이터 생성 금지).
 */
const STATUS_KINDS: readonly ResourceStatusKind[] = ['RUNNING', 'ERROR', 'PENDING', 'STOP']

export function mapResourceStatusDistribution(dto: ResourceStatusDistributionDto | null | undefined): ResourceStatusDistributionViewModel {
  const d = requireObject(dto, 'status-distribution')
  const buckets = Array.isArray(d.statusCounts) ? d.statusCounts : []
  return {
    resourceKind: str(d.resourceKind),
    totalCount: num(d.totalCount),
    statusCounts: buckets.flatMap((bucket) => {
      const status = str(bucket?.status)
      return status !== null && (STATUS_KINDS as readonly string[]).includes(status)
        ? [{ status: status as ResourceStatusKind, count: num(bucket?.count) }]
        : []
    }),
  }
}

/** RESOURCE-EXPLORER-API-UI-DIFF-039 — VM CPU 목록. 서버가 소켓 식별자를 주지 않아 행 key는 socket+index로 합성한다. */
export function mapVmCpuItem(dto: VmCpuListItemDto, index: number): VmCpuItemViewModel {
  return {
    rowId: `vm-cpu-${dto?.socket ?? index}-${index}`,
    socket: num(dto?.socket),
    vendor: str(dto?.vendor),
    model: str(dto?.model),
    coreCount: num(dto?.coreCount),
    threadCount: num(dto?.threadCount),
    collectStatus: str(dto?.collectStatus),
  }
}

export function mapCpuItem(dto: CpuDeviceListItemDto, index: number): CpuItemViewModel {
  return {
    cpuId: str(dto.cpuId) ?? `cpu-${index}`,
    socket: num(dto.socket),
    vendor: str(dto.vendor),
    model: str(dto.model),
    coreCount: num(dto.coreCount),
    threadCount: num(dto.threadCount),
    baseClockGhz: num(dto.baseClockGhz),
    collectStatus: str(dto.collectStatus),
    lastCollectedAt: str(dto.lastCollectedAt),
  }
}

// ── E. File system ──

/** RESOURCE-EXPLORER-API-UI-DIFF-024: 필드 1:1, "수집 불가 값 null" 보존 */
export function mapFsSummary(dto: FileSystemGroupSummaryDto | null | undefined): FileSystemGroupSummaryViewModel {
  const s = requireObject(dto, 'file-system/summary')
  return {
    totalMountCount: num(s.totalMountCount),
    nearFullCount: num(s.nearFullCount),
    maxUsedPercent: num(s.maxUsedPercent),
    maxUsedPercentMountPath: str(s.maxUsedPercentMountPath),
    maxUsedGb: num(s.maxUsedGb),
    maxUsedGbMountPath: str(s.maxUsedGbMountPath),
    totalSizeGb: num(s.totalSizeGb),
    totalUsedGb: num(s.totalUsedGb),
    totalFreeGb: num(s.totalFreeGb),
    maxInodeUsagePercent: num(s.maxInodeUsagePercent),
  }
}

export function mapFsItem(dto: FileSystemMountListItemDto, index: number): FileSystemItemViewModel {
  return {
    mountPath: str(dto.mountPath) ?? `mount-${index}`,
    fsType: str(dto.fsType),
    totalGb: num(dto.totalGb),
    usedPercent: num(dto.usedPercent),
    usedGb: num(dto.usedGb),
    freeGb: num(dto.freeGb),
    inodeUsagePercent: num(dto.inodeUsagePercent),
  }
}

export function mapFsMountSummary(dto: FileSystemMountSummaryDto | null | undefined): FileSystemMountSummaryViewModel {
  const s = requireObject(dto, 'file-system/mount/summary')
  return {
    totalGb: num(s.totalGb),
    usedPercent: num(s.usedPercent),
    usedGb: num(s.usedGb),
    freeGb: num(s.freeGb),
    growth24hGb: num(s.growth24hGb),
    inodeUsagePercent: num(s.inodeUsagePercent),
  }
}

export function mapFsMountInfo(dto: FileSystemMountInfoDto | null | undefined): FileSystemMountInfoViewModel {
  const s = requireObject(dto, 'file-system/mount/info')
  return { mountPath: str(s.mountPath), fsType: str(s.fsType), collectStatus: str(s.collectStatus), lastCollectedAt: str(s.lastCollectedAt) }
}

// ── E. GPU ──

export function mapGpuGroupSummary(dto: GpuGroupSummaryDto | null | undefined): GpuGroupSummaryViewModel {
  const s = requireObject(dto, 'gpu/summary')
  return {
    totalGpuCount: num(s.totalGpuCount),
    vramPercent: num(s.vramUtilizationPercent),
    vramUsedGb: num(s.vramUsedGb),
    vramTotalGb: num(s.vramTotalGb),
    totalPowerW: num(s.totalPowerWatts),
    peakPowerW: num(s.peakPowerWatts),
    maxTemperatureC: num(s.maxTemperatureCelsius),
  }
}

function mapHealthLevel(value: unknown): HealthLevel {
  if (value === 'CRITICAL') return 'critical'
  if (value === 'WARNING') return 'partial'
  return 'normal'
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-022: `HealthCard{level,count}` → 카드 상태. count 0·NORMAL → "정상",
 * count>0 → "N개"(level 색), "중지"(stopped)는 계약에 없어 생성하지 않는다.
 */
function mapHealthCard(kind: HealthCardKind, label: string, dto: HealthCardDto | null | undefined): HealthCardViewModel {
  const count = num(dto?.count)
  const level = str(dto?.level)
  let status: HealthCardStatus = 'normal'
  if (level === 'CRITICAL') status = 'critical'
  else if (level === 'WARNING') status = 'warning'
  else if (count !== null && count > 0) status = 'count'
  const value = count !== null && count > 0 ? `${count}개` : status === 'normal' ? '정상' : level === null ? '-' : '이상'
  return { kind, label, status, value }
}

export function mapGpuHealth(dto: GpuHealthSummaryDto | null | undefined): GpuHealthSummaryViewModel {
  const s = requireObject(dto, 'gpu/health')
  return {
    level: mapHealthLevel(s.anomalyLevel),
    message: str(s.anomalyMessage),
    anomalyGpuCount: num(s.anomalyGpuCount),
    cards: [
      mapHealthCard('collect', '수집 상태', s.collectStatus),
      mapHealthCard('ecc', 'ECC DBE Errors', s.eccDbeErrors),
      mapHealthCard('pcie', 'PCIe Replay Counter', s.pcieReplayCounter),
      mapHealthCard('clocks', 'Clocks Event Reasons', s.clocksEventReasons),
    ],
  }
}

export function mapGpuItem(dto: GpuDeviceListItemDto, index: number): GpuItemViewModel {
  return {
    gpuId: str(dto.gpuId) ?? `gpu-${index}`,
    model: str(dto.model),
    utilCurrent: num(dto.gpuUtilCurrentPercent),
    utilAvg: num(dto.gpuUtilAvgPercent),
    vramUtilCurrent: num(dto.vramUtilCurrentPercent),
    vramUtilAvg: num(dto.vramUtilAvgPercent),
    vramUsedGb: num(dto.vramUsedGb),
    vramTotalGb: num(dto.vramTotalGb),
    temperatureC: num(dto.temperatureCelsius),
    powerW: num(dto.powerWatts),
    recentAlarmCount: num(dto.recentAlarmCount),
  }
}

export function mapGpuDeviceSummary(dto: GpuDeviceSummaryDto | null | undefined): GpuDeviceSummaryViewModel {
  const s = requireObject(dto, 'gpu/devices/summary')
  return {
    utilizationPercent: num(s.gpuUtilizationPercent),
    vramPercent: num(s.vramUtilizationPercent),
    vramUsedGb: num(s.vramUsedGb),
    vramTotalGb: num(s.vramTotalGb),
    powerW: num(s.powerWatts),
    temperatureC: num(s.temperatureCelsius),
    fanSpeedPercent: num(s.fanSpeedPercent),
  }
}

export function mapGpuDeviceInfo(dto: GpuDeviceInfoDto | null | undefined): GpuDeviceInfoViewModel {
  const s = requireObject(dto, 'gpu/devices/info')
  return {
    model: str(s.model),
    uuid: str(s.uuid),
    pciBusId: str(s.pciBusId),
    cudaVersion: str(s.cudaVersion),
    driverVersion: str(s.driverVersion),
    nvmlVersion: str(s.nvmlVersion),
    vbiosVersion: str(s.vbiosVersion),
    pState: str(s.pState),
    collectStatus: str(s.collectStatus),
    lastCollectedAt: str(s.lastCollectedAt),
  }
}


// ═══════════ Phase 3 (ui-design-decisions.md DESIGN-002~013) ═══════════

// ── C. Namespace · Infra · NodeGroup ──

export function mapNamespaceSummary(dto: NamespaceSummaryDto | null | undefined): NamespaceSummaryViewModel {
  const s = requireObject(dto, 'namespace/summary')
  return {
    nsId: str(s.nsId),
    name: str(s.name),
    infraCount: num(s.infraCount),
    totalCount: num(s.vmCount),
    runningCount: num(s.runningCount),
    pendingCount: num(s.pendingCount),
    stopCount: num(s.stopCount),
    errorCount: num(s.errorCount),
    tumblebugUnavailable: s.tumblebugUnavailable === true,
  }
}

export function mapInfraListItem(dto: InfraListItemDto, index: number): InfraListItemViewModel {
  return {
    infraId: str(dto.infraId) ?? `infra-${index}`,
    name: str(dto.name),
    tumblebugStatus: str(dto.tumblebugStatus),
    vmCount: num(dto.vmCount),
    vmStatus: mapStatusSummary(dto.vmStatus),
  }
}

export function mapInfraSummary(dto: InfraSummaryDto | null | undefined): InfraSummaryViewModel {
  const s = requireObject(dto, 'infra/summary')
  return {
    infraId: str(s.infraId),
    name: str(s.name),
    tumblebugStatus: str(s.tumblebugStatus),
    totalCount: num(s.vmCount),
    runningCount: num(s.runningCount),
    pendingCount: num(s.pendingCount),
    stopCount: num(s.stopCount),
    errorCount: num(s.errorCount),
    nodeGroupCount: num(s.nodeGroupCount),
    unclassifiedCount: num(s.unclassifiedCount),
  }
}

/** 배열 응답 — 미분류 행(`@unclassified`, unclassified=true)은 서버가 마지막에 붙인다 */
export function mapNodeGroupList(list: NodeGroupListItemDto[] | null | undefined): NodeGroupListItemViewModel[] {
  return requireArray(list, 'infra/node-groups').map((dto, index) => ({
    nodeGroupId: str(dto.nodeGroupId) ?? `node-group-${index}`,
    name: str(dto.name),
    unclassified: dto.unclassified === true,
    vmCount: num(dto.vmCount),
    vmStatus: mapStatusSummary(dto.vmStatus),
  }))
}

export function mapNodeGroupSummary(dto: NodeGroupSummaryDto | null | undefined): GroupStatusSummaryViewModel {
  const s = requireObject(dto, 'node-group/summary')
  return {
    totalCount: num(s.totalCount),
    runningCount: num(s.runningCount),
    pendingCount: num(s.pendingCount),
    stopCount: num(s.stopCount),
    errorCount: num(s.errorCount),
  }
}

/** VM Top 5·목록 행 — RESOURCE-EXPLORER-API-UI-DIFF-032: 값은 요청 metric 기준 */
export function mapVmListItem(dto: VmListItemDto | VmTopDto, index: number): VmListItemViewModel {
  return {
    id: str(dto.vmId) ?? `vm-${index}`,
    name: str(dto.name),
    alias: null,
    status: mapStatus(dto.status),
    statusRaw: str(dto.status),
    ipAddresses: 'ipAddresses' in dto ? strList(dto.ipAddresses) : [],
    cpuPercent: num(dto.cpuUtilization),
    memoryPercent: num(dto.memoryUtilization),
    fileSystemPercent: num(dto.fileSystemUtilization),
    value: num(dto.value),
    fileSystemFreeGb: num(dto.fileSystemFreeGb),
    fileSystemTotalGb: num(dto.fileSystemTotalGb),
    tumblebugStatus: str(dto.tumblebugStatus),
    provider: 'provider' in dto ? str(dto.provider) : null,
  }
}

// ── D. 노드 탭 ──

/** RESOURCE-EXPLORER-API-UI-DIFF-035: diskUtilization은 Disk 라벨로 표시(File system 아님) */
export function mapNodeVmListItem(dto: NodeVmListItemDto, index: number): NodeVmListItemViewModel {
  return {
    vmId: str(dto.vmId) ?? `vm-${index}`,
    name: str(dto.name),
    alias: str(dto.alias),
    status: mapStatus(dto.status),
    statusRaw: str(dto.status),
    ipAddresses: strList(dto.ipAddresses),
    cpuPercent: num(dto.cpuUtilization),
    memoryPercent: num(dto.memoryUtilization),
    diskPercent: num(dto.diskUtilization),
  }
}

export function mapDailyUsage(dto: NodeDailyUsageDto, index: number): DailyUsageViewModel {
  return {
    date: str(dto.date) ?? `row-${index}`,
    maxCpuPercent: num(dto.maxCpuUtilization),
    maxMemoryPercent: num(dto.maxMemoryUtilization),
    maxFsPercent: num(dto.maxFileSystemUtilization),
    maxVmCount: num(dto.maxVmCount),
  }
}

// ── G. VM ──

/** VM 카드 5 — 노드 카드 모델을 재사용(VRAM 카드 없음 → GPU 카드에 vramFree/Total 병기, Figma 10:46612) */
export function mapVmSummaryCards(dto: VmSummaryDto | null | undefined): NodeSummaryCardsViewModel {
  const s = requireObject(dto, 'vm/summary')
  return {
    lastUpdatedAt: str(s.lastUpdatedAt),
    cpuPercent: num(s.cpu?.utilizationPercent),
    cpuCoreCount: num(s.cpu?.coreCount),
    memoryPercent: num(s.memory?.utilizationPercent),
    memoryFreeGb: num(s.memory?.freeGb),
    memoryTotalGb: num(s.memory?.totalGb),
    fsPercent: num(s.fileSystem?.utilizationPercent),
    fsFreeGb: num(s.fileSystem?.freeGb),
    fsTotalGb: num(s.fileSystem?.totalGb),
    networkReceiveBytesPerSec: num(s.networkTraffic?.receiveBytesPerSec),
    networkTransmitBytesPerSec: num(s.networkTraffic?.transmitBytesPerSec),
    gpuPercent: num(s.gpu?.utilizationPercent),
    gpuCount: null,
    vramPercent: null,
    vramFreeGb: num(s.gpu?.vramFreeGb),
    vramTotalGb: num(s.gpu?.vramTotalGb),
  }
}

export function mapVmInfo(dto: VmInfoDto | null | undefined): VmInfoViewModel {
  const s = requireObject(dto, 'vm/info')
  return {
    vmId: str(s.vmId),
    name: str(s.name),
    nsId: str(s.nsId),
    infraId: str(s.infraId),
    nodeGroupId: str(s.nodeGroupId),
    tumblebugStatus: str(s.tumblebugStatus),
    provider: str(s.provider),
    connectionName: str(s.connectionName),
    region: str(s.region),
    zone: str(s.zone),
    cspResourceId: str(s.cspResourceId),
    ipAddresses: strList(s.ipAddresses),
    specName: str(s.specName),
    vCpu: num(s.vCpu),
    memoryGiB: num(s.memoryGiB),
    rootDiskGb: num(s.rootDiskGb),
    rootDiskType: str(s.rootDiskType),
    osType: str(s.osType),
    createdTime: str(s.createdTime),
  }
}

// ── F. 수집 서비스 변경 ──

export function mapDiscoveredServices(list: DiscoveredServiceDto[] | null | undefined): DiscoveredServiceViewModel[] {
  return requireArray(list, 'services/discovered').flatMap((dto) => {
    const serviceName = str(dto.serviceName)
    if (serviceName === null) return []
    return [{ serviceName, description: str(dto.description), pid: num(dto.pid), port: num(dto.port), capabilities: strList(dto.capabilities) }]
  })
}

export function mapValidation(dto: CollectServiceValidationDto | null | undefined): CollectServiceValidationViewModel {
  const s = requireObject(dto, 'services/validate')
  return {
    valid: s.valid === true,
    issues: requireArray(s.issues, 'services/validate.issues').map((issue) => ({
      field: str(issue.field),
      message: str(issue.message) ?? '입력값을 확인해주세요.',
    })),
  }
}

/** 목록 행 + 편집 프리필 설정(logCollection·traceCollection) */
export function mapServiceDetail(dto: CollectServiceDetailDto, index: number): ServiceDetailViewModel {
  return {
    ...mapService(dto, index),
    logEnabled: dto.logCollection?.enabled === true,
    syslogEnabled: dto.logCollection?.syslogEnabled === true,
    logPaths: strList(dto.logCollection?.logPaths),
    traceEnabled: dto.traceCollection?.enabled === true,
    tracePorts: Array.isArray(dto.traceCollection?.ports) ? dto.traceCollection.ports.filter((port): port is number => typeof port === 'number') : [],
  }
}

// ── E. GPU 상태 패널 (E20~E24) — 009 패널 ViewModel에 서버 값을 채운다(표시 문자열은 여기서 생성, fixture 없음) ──

const collectHealth = (state: unknown): GpuCollectHealth => (state === 'HEALTHY' ? 'healthy' : state === 'FAILED' ? 'failed' : 'no-data')
const HEALTH_CHIP: Record<GpuCollectHealth, string> = { healthy: '정상', failed: '실패', 'no-data': 'NO DATA' }
const timeText = (value: string | null): string => {
  if (value === null) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}
const intervalText = (seconds: number | null): string => (seconds === null ? '-' : `${seconds}초`)

export function mapGpuCollectStatus(dto: GpuCollectStatusDto | null | undefined): { overview: CollectOverviewViewModel; statuses: GpuCollectStatusViewModel[] } {
  const s = requireObject(dto, 'gpu/health/collect-status')
  return {
    overview: {
      targetGpuCount: num(s.targetGpuCount) ?? 0,
      healthyGpuCount: num(s.healthyGpuCount) ?? 0,
      failedGpuCount: num(s.failedGpuCount) ?? 0,
      lastCollectedAt: timeText(str(s.lastCollectedAt)),
      intervalText: intervalText(num(s.collectIntervalSeconds)),
    },
    statuses: requireArray(s.gpus, 'gpu/health/collect-status.gpus').map((gpu, index) => {
      const health = collectHealth(gpu.state)
      const gpuId = str(gpu.gpuId) ?? `gpu-${index}`
      return {
        gpuId,
        gpuName: gpuId,
        model: str(gpu.model) ?? '-',
        health,
        statusChipLabel: HEALTH_CHIP[health],
        lastCollectedText: timeText(str(gpu.lastCollectedAt)),
        collectedCount: num(gpu.collectedMetricCount),
        totalCount: num(gpu.totalMetricCount),
        metrics: [],
      }
    }),
  }
}

export function mapGpuDeviceCollectStatus(dto: GpuDeviceCollectStatusDto | null | undefined): { overview: CollectOverviewViewModel; statuses: GpuCollectStatusViewModel[] } {
  const s = requireObject(dto, 'gpu/devices/health/collect-status')
  const health = collectHealth(s.state)
  const gpuId = str(s.gpuId) ?? '-'
  return {
    overview: {
      targetGpuCount: 1,
      healthyGpuCount: health === 'healthy' ? 1 : 0,
      failedGpuCount: health === 'failed' ? 1 : 0,
      lastCollectedAt: timeText(str(s.lastCollectedAt)),
      intervalText: intervalText(num(s.collectIntervalSeconds)),
    },
    statuses: [
      {
        gpuId,
        gpuName: str(s.gpuName) ?? gpuId,
        model: str(s.model) ?? '-',
        health,
        statusChipLabel: HEALTH_CHIP[health],
        lastCollectedText: timeText(str(s.lastCollectedAt)),
        collectedCount: num(s.collectedMetricCount),
        totalCount: num(s.totalMetricCount),
        metrics: requireArray(s.metrics, 'collect-status.metrics').map((metric) => ({ name: str(metric.metricName) ?? '-', collected: metric.collected === true })),
      },
    ],
  }
}

const signed = (value: number | null): string => (value === null ? '-' : value > 0 ? `+${value}` : String(value))

export function mapGpuPcieReplay(dto: GpuPcieReplayDto | null | undefined): PcieReplayViewModel {
  const s = requireObject(dto, 'gpu/health/pcie-replay')
  return {
    perGpu: requireArray(s.counters, 'pcie-replay.counters').map((counter, index) => {
      const gpuId = str(counter.gpuId) ?? `gpu-${index}`
      return { gpuId, gpuLabel: gpuId, cumulative: num(counter.cumulative) ?? 0, lastHourDelta: signed(num(counter.delta1h)), lastDayDelta: signed(num(counter.delta24h)) }
    }),
    trendSeries: requireArray(s.trend24h, 'pcie-replay.trend24h').map((series, index) => {
      const gpuId = str(series.gpuId) ?? `gpu-${index}`
      return {
        gpuId,
        gpuLabel: gpuId,
        points: requireArray(series.dataPoints, 'pcie-replay.dataPoints').flatMap((point) => {
          const timestamp = num(point.timestamp)
          const value = num(point.value)
          return timestamp === null || value === null ? [] : [{ time: timeText(new Date(timestamp * 1000).toISOString()).slice(11, 16), value }]
        }),
      }
    }),
  }
}

/** 계약 enum 9종 순서 고정(Figma 순서와 동일 이름) */
const CLOCKS_EVENT_NAMES = ['DISPLAY_CLK', 'HW_PWR_BRAKE', 'HW_THERMAL', 'SW_THERMAL', 'SYNC_BOOST', 'HW_SLOWDOWN', 'SW_POWER_CAP', 'APP_CLOCKS', 'GPU_IDLE']

export function mapGpuClocksEvents(dto: GpuClocksEventsDto | null | undefined): ClocksEventViewModel {
  const s = requireObject(dto, 'gpu/health/clocks-events')
  const gpus = requireArray(s.gpus, 'clocks-events.gpus')
  return {
    eventNames: CLOCKS_EVENT_NAMES,
    perGpu: gpus.map((gpu, index) => {
      const gpuId = str(gpu.gpuId) ?? `gpu-${index}`
      return { gpuId, gpuLabel: gpuId, activeEvents: strList(gpu.activeReasons) }
    }),
    guides: gpus.flatMap((gpu, index) => {
      const guide = str(gpu.guide)
      if (guide === null) return []
      const gpuId = str(gpu.gpuId) ?? `gpu-${index}`
      return [{ gpuId, gpuLabel: gpuId, model: str(gpu.model) ?? '-', reasons: strList(gpu.activeReasons), guideText: guide }]
    }),
  }
}

export function mapGpuXidErrors(dto: GpuXidErrorsDto | null | undefined): XidSummaryViewModel {
  const s = requireObject(dto, 'gpu/health/xid-errors')
  const entries: XidErrorEntryViewModel[] = requireArray(s.errors, 'xid-errors.errors').map((error, index) => {
    const gpuId = str(error.gpuId) ?? `gpu-${index}`
    const interpretations = requireArray(error.interpretations, 'xid-errors.interpretations')
    const single = interpretations.length === 1 ? interpretations[0] : null
    const recurrence = num(error.recurrence24h)
    return {
      id: `${gpuId}-${num(error.xid) ?? index}-${str(error.occurredAt) ?? index}`,
      xidCode: `XID ${num(error.xid) ?? '-'}`,
      gpuId,
      gpuLabel: gpuId,
      occurredText: timeText(str(error.occurredAt)),
      recurrence24hText: recurrence === null ? '-' : `${recurrence}회`,
      workloadUtilPercent: num(error.workloadUtilPercent) ?? 0,
      workloadVramPercent: num(error.workloadVramPercent) ?? 0,
      interpretation:
        single !== null
          ? {
              kind: 'single',
              reason: str(single.reason) ?? '-',
              immediateAction: str(single.immediateAction) ?? '-',
              investigation: str(single.investigation) ?? '-',
              precisionGuide: str(single.deepDiagnosisGuide) ?? '-',
            }
          : {
              kind: 'candidates',
              noticeText: `해석 후보 ${interpretations.length}건 — 원인 태그와 조치를 확인해주세요.`,
              candidates: interpretations.map((item) => ({ title: str(item.title) ?? '-', subtitle: str(item.titleEn) ?? '', causeTags: strList(item.causeTags) })),
            },
    }
  })
  return { totalCount: num(s.totalCount) ?? entries.length, lastOccurredText: timeText(str(s.lastOccurredAt)), entries }
}


// ── Phase 6 — 신규 카테고리 mapper (RESOURCE-EXPLORER-API-UI-DIFF-051·052·055) ──
//
// 공통 규칙: `null`을 0으로 바꾸지 않는다. 서버가 주지 않은 값을 만들지 않는다(FR-066·SC-011).

export function mapDiskIoSummary(dto: DiskIoSummaryDto | null | undefined): DiskIoSummaryViewModel {
  const s = requireObject(dto, 'disk-io/summary')
  return {
    deviceCount: num(s.deviceCount),
    readBytesPerSec: num(s.readBytesPerSec),
    writeBytesPerSec: num(s.writeBytesPerSec),
    readIops: num(s.readIops),
    writeIops: num(s.writeIops),
    readLatencyMs: num(s.readLatencyMs),
    writeLatencyMs: num(s.writeLatencyMs),
    utilizationPercent: num(s.utilizationPercent),
  }
}

export function mapDiskIoDevice(dto: DiskIoDeviceListItemDto, index: number): DiskIoDeviceViewModel {
  const device = str(dto.device) ?? ''
  return {
    id: device !== '' ? device : `disk-io-${index}`,
    device,
    readBytesPerSec: num(dto.readBytesPerSec),
    writeBytesPerSec: num(dto.writeBytesPerSec),
    readIops: num(dto.readIops),
    writeIops: num(dto.writeIops),
    // 구간에 I/O가 없으면 null — 0과 다른 의미라 그대로 보존한다
    readLatencyMs: num(dto.readLatencyMs),
    writeLatencyMs: num(dto.writeLatencyMs),
    utilizationPercent: num(dto.utilizationPercent),
  }
}

export function mapProcessSummary(dto: ProcessSummaryDto | null | undefined): ProcessSummaryViewModel {
  const s = requireObject(dto, 'process/summary')
  const byState = (s.processesByState ?? [])
    .map((entry) => ({ state: str(entry.state) ?? '', count: num(entry.count) }))
    .filter((entry) => entry.state !== '')
  const processCount = num(s.processCount)
  const threadCount = num(s.threadCount)
  return {
    runningCount: num(s.runningCount),
    blockedCount: num(s.blockedCount),
    processCount,
    threadCount,
    forksPerSec: num(s.forksPerSec),
    byState,
    // 계약: 전체·스레드·상태별은 `--collector.processes` 있는 VM에서만 값이 있다
    processCollectorMissing: processCount === null && threadCount === null && byState.length === 0,
  }
}

export function mapServiceStatusSummary(dto: ServiceStatusSummaryDto | null | undefined): ServiceStatusSummaryViewModel {
  const s = requireObject(dto, 'service-status/summary')
  const counts = [s.totalCount, s.activeCount, s.inactiveCount, s.failedCount, s.activatingCount, s.deactivatingCount].map(num)
  return {
    totalCount: counts[0],
    activeCount: counts[1],
    inactiveCount: counts[2],
    failedCount: counts[3],
    activatingCount: counts[4],
    deactivatingCount: counts[5],
    // 계약: `--collector.systemd` 없는 VM은 **전 필드 null**
    systemdMissing: counts.every((value) => value === null),
  }
}

export function mapServiceUnit(dto: ServiceUnitListItemDto, index: number): ServiceUnitViewModel {
  const name = str(dto.name) ?? ''
  return { id: name !== '' ? name : `unit-${index}`, name, type: str(dto.type) ?? '', state: str(dto.state) ?? '' }
}

export function mapSwapSummary(dto: SwapSummaryDto | null | undefined): SwapSummaryViewModel {
  const s = requireObject(dto, 'swap/summary')
  const totalGb = num(s.totalGb)
  const usedPercent = num(s.usedPercent)
  return {
    totalGb,
    usedGb: num(s.usedGb),
    freeGb: num(s.freeGb),
    usedPercent,
    swapInPerSec: num(s.swapInPerSec),
    swapOutPerSec: num(s.swapOutPerSec),
    // 계약: 스왈이 없는 VM은 용량 0 + 사용률 null. 전체 미수집(totalGb null)과 구분한다
    swapAbsent: totalGb === 0 && usedPercent === null,
  }
}

export function mapSystemSummary(dto: SystemSummaryDto | null | undefined): SystemSummaryViewModel {
  const s = requireObject(dto, 'system/summary')
  return {
    uptimeSeconds: num(s.uptimeSeconds),
    load1: num(s.load1),
    load5: num(s.load5),
    load15: num(s.load15),
    coreCount: num(s.coreCount),
    contextSwitchesPerSec: num(s.contextSwitchesPerSec),
    interruptsPerSec: num(s.interruptsPerSec),
  }
}

export function mapSystemInfo(dto: SystemInfoDto | null | undefined): SystemInfoViewModel {
  const s = requireObject(dto, 'system/info')
  return {
    hostname: str(s.hostname),
    osName: str(s.osName),
    osVersion: str(s.osVersion),
    kernelRelease: str(s.kernelRelease),
    architecture: str(s.architecture),
    bootTime: str(s.bootTime),
    collectStatus: str(s.collectStatus),
    lastCollectedAt: str(s.lastCollectedAt),
  }
}

// ── Phase 6 — 그룹 루트 mapper (RESOURCE-EXPLORER-API-UI-DIFF-056·057·058) ──

function mapResourceStatusSummary(dto: ResourceStatusSummaryDto | null | undefined): ResourceStatusSummaryViewModel {
  return {
    total: num(dto?.total),
    running: num(dto?.running),
    error: num(dto?.error),
    pending: num(dto?.pending),
    stop: num(dto?.stop),
  }
}

export function mapPhysicalRootSummary(dto: PhysicalRootSummaryDto | null | undefined): PhysicalRootSummaryViewModel {
  const s = requireObject(dto, 'physical-root/summary')
  return {
    mdcCount: num(s.mdcCount),
    nodeCount: num(s.nodeCount),
    vmCount: num(s.vmCount),
    runningCount: num(s.runningCount),
    pendingCount: num(s.pendingCount),
    stopCount: num(s.stopCount),
    errorCount: num(s.errorCount),
  }
}

export function mapPhysicalRootMdc(dto: PhysicalRootMdcListItemDto, index: number): PhysicalRootMdcViewModel {
  const mdcId = str(dto.mdcId) ?? ''
  return {
    id: mdcId !== '' ? mdcId : `mdc-${index}`,
    mdcId,
    name: str(dto.name) ?? mdcId,
    nodeCount: num(dto.nodeCount),
    nodeStatus: mapResourceStatusSummary(dto.nodeStatus),
    vmCount: num(dto.vmCount),
    vmStatus: mapResourceStatusSummary(dto.vmStatus),
  }
}

export function mapVmRootSummary(dto: VmRootSummaryDto | null | undefined): VmRootSummaryViewModel {
  const s = requireObject(dto, 'vm-root/summary')
  return {
    namespaceCount: num(s.namespaceCount),
    infraCount: num(s.infraCount),
    vmCount: num(s.vmCount),
    runningCount: num(s.runningCount),
    pendingCount: num(s.pendingCount),
    stopCount: num(s.stopCount),
    errorCount: num(s.errorCount),
    tumblebugUnavailable: s.tumblebugUnavailable === true,
  }
}

export function mapVmRootNamespace(dto: VmRootNamespaceListItemDto, index: number): VmRootNamespaceViewModel {
  const nsId = str(dto.nsId) ?? ''
  return {
    id: nsId !== '' ? nsId : `ns-${index}`,
    nsId,
    name: str(dto.name) ?? nsId,
    infraCount: num(dto.infraCount),
    vmCount: num(dto.vmCount),
    vmStatus: mapResourceStatusSummary(dto.vmStatus),
    tumblebugUnavailable: dto.tumblebugUnavailable === true,
  }
}
