import { useQuery } from '@tanstack/react-query'
import type { ExplorerSelection } from '../model/explorerSelection'
import type { IntervalPreset, TrendRange } from '../model/period'
import {
  fetchCpuDevices,
  fetchCpuSummary,
  fetchCpuTrend,
  fetchFsMountInfo,
  fetchFsMountSummary,
  fetchFsMounts,
  fetchFsSummary,
  fetchGpuDeviceHealth,
  fetchGpuDeviceInfo,
  fetchGpuDeviceSummary,
  fetchGpuDevices,
  fetchGpuHealth,
  fetchGpuSummary,
  fetchMdcNodes,
  fetchMdcSummary,
  fetchMdcTop,
  fetchNodeInfo,
  fetchNodeServices,
  fetchNodeSummary,
  fetchNodeTrends,
  fetchRoleAreas,
  fetchRoleSummary,
  fetchRoles,
  fetchRootStatusDistribution,
  fetchRoleStatusDistribution,
  fetchRootSummary,
  fetchTree,
  fetchNamespaceSummary,
  fetchNamespaceInfras,
  fetchInfraSummary,
  fetchInfraNodeGroups,
  fetchNodeGroupSummary,
  fetchNodeGroupTop,
  fetchNodeGroupVms,
  fetchNodeVms,
  fetchNodeUsage,
  fetchMemoryTrend,
  fetchNetworkTrend,
  fetchFsTrend,
  fetchFsMountTrend,
  fetchGpuTrend,
  fetchGpuDeviceTrend,
  fetchGpuCollectStatus,
  fetchGpuDeviceCollectStatus,
  fetchGpuPcieReplay,
  fetchGpuClocksEvents,
  fetchGpuXidErrors,
  fetchVmCpuDevices,
  fetchVmCpuSummary,
  fetchVmSummary,
  fetchVmInfo,
  fetchVmTrends,
  fetchVmCategoryTrend,
  fetchDiscoveredServices,
  type ListQuery,
  type MdcScope,
  type NamespaceScope,
  type InfraScope,
  type NodeGroupScope,
  type VmScope,
  type VmCategory,
  type StatusDistributionKind,
  type TrendRangeParams,
} from '../api/resourceExplorerApi'
import {
  flattenTree,
  mapCpuItem,
  mapCpuSummary,
  mapFsItem,
  mapFsMountInfo,
  mapFsMountSummary,
  mapFsSummary,
  mapGpuDeviceInfo,
  mapGpuDeviceSummary,
  mapGpuGroupSummary,
  mapGpuHealth,
  mapGpuItem,
  mapGroupStatusSummary,
  mapMetricTrend,
  mapNodeInfo,
  mapNodeListItem,
  mapNodeSummaryCards,
  mapNodeTop,
  mapNodeTrends,
  mapPage,
  mapRoleArea,
  mapRoleListItem,
  mapRoleSummary,
  mapResourceStatusDistribution,
  mapRootSummary,
  mapVmCpuItem,
  mapService,
  mapServiceDetail,
  mapNamespaceSummary,
  mapInfraListItem,
  mapInfraSummary,
  mapNodeGroupList,
  mapNodeGroupSummary,
  mapVmListItem,
  mapNodeVmListItem,
  mapDailyUsage,
  mapVmSummaryCards,
  mapVmInfo,
  mapDiscoveredServices,
  mapGpuCollectStatus,
  mapGpuDeviceCollectStatus,
  mapGpuPcieReplay,
  mapGpuClocksEvents,
  mapGpuXidErrors,
} from '../api/resourceExplorerMapper'
import { resourceExplorerKeys, shouldRetry } from '../api/resourceExplorerQueries'

/**
 * 자원 탐색기 조회 훅 (query contract §5).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-001: 서버 데이터는 Query 캐시가 단일 출처. fixture fallback 없음.
 * RESOURCE-EXPLORER-API-UI-DIFF-020: TanStack 쿼리 자체 주기 갱신 옵션 미사용 — 자동 갱신은 페이지 타이머가 selection prefix를 invalidate한다.
 * 모든 훅은 `enabled`로 현재 kind·탭에 필요한 조회만 활성화하고, queryFn에 `signal`을 전달해 관찰자 해제 시 요청을 취소한다.
 */
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

const pageFallback = (list: ListQuery) => ({ pageIndex: list.pageIndex, pageSize: list.pageSize })

// ── A. 트리 ──

export function useTreeQuery() {
  return useQuery({
    queryKey: resourceExplorerKeys.tree(),
    queryFn: ({ signal }) => fetchTree(signal).then(flattenTree),
    staleTime: 5 * 60 * 1000,
    ...COMMON,
  })
}

// ── B. 전체 자원 · 역할 ──

export function useRootSummaryQuery(enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.root.summary(),
    queryFn: ({ signal }) => fetchRootSummary(signal).then(mapRootSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useRolesQuery(list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.root.roles(list),
    queryFn: ({ signal }) => fetchRoles(list, signal).then((page) => mapPage(page, pageFallback(list), mapRoleListItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useRoleSummaryQuery(roleName: string | null, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.role.summary(roleName ?? ''),
    queryFn: ({ signal }) => fetchRoleSummary(roleName ?? '', signal).then(mapRoleSummary),
    enabled: enabled && roleName !== null,
    staleTime: 0,
    ...COMMON,
  })
}

export function useRoleAreasQuery(roleName: string | null, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.role.areas(roleName ?? '', list),
    queryFn: ({ signal }) => fetchRoleAreas(roleName ?? '', list, signal).then((page) => mapPage(page, pageFallback(list), mapRoleArea)),
    enabled: enabled && roleName !== null,
    staleTime: 0,
    ...COMMON,
  })
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-040 / RESOURCE-EXPLORER-UI-DESIGN-016 — 노드·가상머신 상태 도넛(분리 API).
 * 요약 카드 쿼리와 분리해 카드별 독립 로딩·오류·재시도가 가능하게 한다.
 */
export function useRootStatusDistributionQuery(kind: StatusDistributionKind, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.root.statusDistribution(kind),
    queryFn: ({ signal }) => fetchRootStatusDistribution(kind, signal).then(mapResourceStatusDistribution),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useRoleStatusDistributionQuery(roleName: string | null, kind: StatusDistributionKind, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.role.statusDistribution(roleName ?? '', kind),
    queryFn: ({ signal }) => fetchRoleStatusDistribution(roleName ?? '', kind, signal).then(mapResourceStatusDistribution),
    enabled: enabled && roleName !== null,
    staleTime: 0,
    ...COMMON,
  })
}

// ── C. 노드 그룹(MDC) ──

type MdcSelection = Extract<ExplorerSelection, { kind: 'mdc' }>
// query param은 계약의 roleName·mdcId만 보낸다(selection 객체를 spread하면 `kind`가 함께 전송됨)
const toMdcScope = (selection: MdcSelection): MdcScope => ({ roleName: selection.roleName, mdcId: selection.mdcId })

export function useMdcSummaryQuery(selection: MdcSelection, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.mdc.summary(selection.roleName, selection.mdcId),
    queryFn: ({ signal }) => fetchMdcSummary(toMdcScope(selection), signal).then(mapGroupStatusSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useMdcTopQuery(selection: MdcSelection, metric: string, interval: IntervalPreset, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.mdc.top(selection.roleName, selection.mdcId, metric, interval),
    queryFn: ({ signal }) => fetchMdcTop(toMdcScope(selection), metric, interval, signal).then((list) => (Array.isArray(list) ? list.map(mapNodeTop) : [])),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useMdcNodesQuery(selection: MdcSelection, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.mdc.nodes(selection.roleName, selection.mdcId, list),
    queryFn: ({ signal }) => fetchMdcNodes(toMdcScope(selection), list, signal).then((page) => mapPage(page, pageFallback(list), mapNodeListItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

// ── D. 개별 노드 ──

export function useNodeSummaryQuery(nodeId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.summary(nodeId),
    queryFn: ({ signal }) => fetchNodeSummary(nodeId, signal).then(mapNodeSummaryCards),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useNodeTrendsQuery(nodeId: string, interval: IntervalPreset, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.trends(nodeId, interval),
    queryFn: ({ signal }) => fetchNodeTrends(nodeId, interval, signal).then(mapNodeTrends),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useNodeInfoQuery(nodeId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.info(nodeId),
    queryFn: ({ signal }) => fetchNodeInfo(nodeId, signal).then(mapNodeInfo),
    enabled,
    staleTime: 60 * 1000,
    ...COMMON,
  })
}

export function useNodeServicesQuery(nodeId: string, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.services(nodeId, list),
    queryFn: ({ signal }) => fetchNodeServices(nodeId, list, signal).then((page) => mapPage(page, pageFallback(list), mapService)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

// ── E. CPU ──

export function useCpuSummaryQuery(nodeId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.cpuSummary(nodeId),
    queryFn: ({ signal }) => fetchCpuSummary(nodeId, signal).then(mapCpuSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useCpuDevicesQuery(nodeId: string, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.cpuDevices(nodeId, list),
    queryFn: ({ signal }) => fetchCpuDevices(nodeId, list, signal).then((page) => mapPage(page, pageFallback(list), mapCpuItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

/** RESOURCE-EXPLORER-API-UI-DIFF-019: 카드별 독립 쿼리(1 metric = 1 요청). range가 null(무효 기간)이면 요청하지 않는다. */
export function useCpuTrendQuery(nodeId: string, metric: string, label: string, range: TrendRange | null, enabled: boolean) {
  const safeRange: TrendRange = range ?? { from: '', to: '', step: '' }
  return useQuery({
    queryKey: resourceExplorerKeys.node.cpuTrend(nodeId, metric, safeRange),
    queryFn: ({ signal }) => fetchCpuTrend(nodeId, metric, safeRange, signal).then((dto) => mapMetricTrend(dto, label)),
    enabled: enabled && range !== null,
    staleTime: 0,
    ...COMMON,
  })
}

// ── E. File system ──

export function useFsSummaryQuery(nodeId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.fsSummary(nodeId),
    queryFn: ({ signal }) => fetchFsSummary(nodeId, signal).then(mapFsSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useFsMountsQuery(nodeId: string, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.fsMounts(nodeId, list),
    queryFn: ({ signal }) => fetchFsMounts(nodeId, list, signal).then((page) => mapPage(page, pageFallback(list), mapFsItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useFsMountSummaryQuery(nodeId: string, mountPath: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.fsMountSummary(nodeId, mountPath),
    queryFn: ({ signal }) => fetchFsMountSummary(nodeId, mountPath, signal).then(mapFsMountSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useFsMountInfoQuery(nodeId: string, mountPath: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.fsMountInfo(nodeId, mountPath),
    queryFn: ({ signal }) => fetchFsMountInfo(nodeId, mountPath, signal).then(mapFsMountInfo),
    enabled,
    staleTime: 60 * 1000,
    ...COMMON,
  })
}

// ── E. GPU ──

export function useGpuSummaryQuery(nodeId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuSummary(nodeId),
    queryFn: ({ signal }) => fetchGpuSummary(nodeId, signal).then(mapGpuGroupSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useGpuHealthQuery(nodeId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuHealth(nodeId),
    queryFn: ({ signal }) => fetchGpuHealth(nodeId, signal).then(mapGpuHealth),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useGpuDevicesQuery(nodeId: string, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuDevices(nodeId, list),
    queryFn: ({ signal }) => fetchGpuDevices(nodeId, list, signal).then((page) => mapPage(page, pageFallback(list), mapGpuItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useGpuDeviceSummaryQuery(nodeId: string, gpuId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuDevice(nodeId, gpuId, 'summary'),
    queryFn: ({ signal }) => fetchGpuDeviceSummary(nodeId, gpuId, signal).then(mapGpuDeviceSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useGpuDeviceInfoQuery(nodeId: string, gpuId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuDevice(nodeId, gpuId, 'info'),
    queryFn: ({ signal }) => fetchGpuDeviceInfo(nodeId, gpuId, signal).then(mapGpuDeviceInfo),
    enabled,
    staleTime: 60 * 1000,
    ...COMMON,
  })
}

export function useGpuDeviceHealthQuery(nodeId: string, gpuId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuDevice(nodeId, gpuId, 'health'),
    queryFn: ({ signal }) => fetchGpuDeviceHealth(nodeId, gpuId, signal).then(mapGpuHealth),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}


// ═══════════ Phase 3 (ui-design-decisions.md DESIGN-002~013) ═══════════
// 가상머신 계열 스코프 값은 트리 필드에서만 온다(RESOURCE-EXPLORER-API-UI-DIFF-031).
// query param은 계약 필드만 보낸다 — selection 객체를 spread하면 `kind`·`areaId`·`unclassified`가 함께 전송된다(MDC와 동일한 교훈).
const nsScope = (s: NamespaceScope): NamespaceScope => ({ roleName: s.roleName, nsId: s.nsId })
const infraScope = (s: InfraScope): InfraScope => ({ ...nsScope(s), infraId: s.infraId })
const ngScope = (s: NodeGroupScope): NodeGroupScope => ({ ...infraScope(s), nodeGroupId: s.nodeGroupId })

export function useNamespaceSummaryQuery(scope: NamespaceScope, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.summary(scope.nsId),
    queryFn: ({ signal }) => fetchNamespaceSummary(nsScope(scope), signal).then(mapNamespaceSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useNamespaceInfrasQuery(scope: NamespaceScope, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.infras(scope.nsId, list),
    queryFn: ({ signal }) => fetchNamespaceInfras(nsScope(scope), list, signal).then((page) => mapPage(page, pageFallback(list), mapInfraListItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useInfraSummaryQuery(scope: InfraScope, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.infraSummary(scope.nsId, scope.infraId),
    queryFn: ({ signal }) => fetchInfraSummary(infraScope(scope), signal).then(mapInfraSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useInfraNodeGroupsQuery(scope: InfraScope, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.nodeGroups(scope.nsId, scope.infraId),
    queryFn: ({ signal }) => fetchInfraNodeGroups(infraScope(scope), signal).then(mapNodeGroupList),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useNodeGroupSummaryQuery(scope: NodeGroupScope, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.ngSummary(scope.nsId, scope.infraId, scope.nodeGroupId),
    queryFn: ({ signal }) => fetchNodeGroupSummary(ngScope(scope), signal).then(mapNodeGroupSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useNodeGroupTopQuery(scope: NodeGroupScope, metric: string, interval: IntervalPreset, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.ngTop(scope.nsId, scope.infraId, scope.nodeGroupId, metric, interval),
    queryFn: ({ signal }) => fetchNodeGroupTop(ngScope(scope), metric, interval, signal).then((list) => (Array.isArray(list) ? list.map(mapVmListItem) : [])),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useNodeGroupVmsQuery(scope: NodeGroupScope, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.ngVms(scope.nsId, scope.infraId, scope.nodeGroupId, list),
    queryFn: ({ signal }) => fetchNodeGroupVms(ngScope(scope), list, signal).then((page) => mapPage(page, pageFallback(list), mapVmListItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

// ── D. 노드 탭 ──

export function useNodeVmsQuery(nodeId: string, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.vms(nodeId, list),
    queryFn: ({ signal }) => fetchNodeVms(nodeId, list, signal).then((page) => mapPage(page, pageFallback(list), mapNodeVmListItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useNodeUsageQuery(nodeId: string, interval: IntervalPreset, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.usage(nodeId, interval, list),
    queryFn: ({ signal }) => fetchNodeUsage(nodeId, interval, list, signal).then((page) => mapPage(page, pageFallback(list), mapDailyUsage)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

// ── E. 모니터링 trend 일반화 (DESIGN-008·009) — 카드별 독립 쿼리, range null이면 요청 없음 ──

export type TrendTarget =
  | { kind: 'cpu'; nodeId: string }
  | { kind: 'memory'; nodeId: string }
  | { kind: 'network'; nodeId: string }
  | { kind: 'fs'; nodeId: string }
  | { kind: 'fsMount'; nodeId: string; mountPath: string }
  | { kind: 'gpu'; nodeId: string }
  | { kind: 'gpuDevice'; nodeId: string; gpuId: string }

function trendKey(target: TrendTarget, metric: string, range: TrendRange) {
  switch (target.kind) {
    case 'cpu':
      return resourceExplorerKeys.node.cpuTrend(target.nodeId, metric, range)
    case 'fsMount':
      return resourceExplorerKeys.node.mountTrend(target.nodeId, target.mountPath, metric, range)
    case 'gpuDevice':
      return resourceExplorerKeys.node.gpuDeviceTrend(target.nodeId, target.gpuId, metric, range)
    default:
      return resourceExplorerKeys.node.categoryTrend(target.nodeId, target.kind, metric, range)
  }
}

function fetchTrend(target: TrendTarget, metric: string, range: TrendRangeParams, signal?: AbortSignal) {
  switch (target.kind) {
    case 'cpu':
      return fetchCpuTrend(target.nodeId, metric, range, signal)
    case 'memory':
      return fetchMemoryTrend(target.nodeId, metric, range, signal)
    case 'network':
      return fetchNetworkTrend(target.nodeId, metric, range, signal)
    case 'fs':
      return fetchFsTrend(target.nodeId, metric, range, signal)
    case 'fsMount':
      return fetchFsMountTrend(target.nodeId, target.mountPath, metric, range, signal)
    case 'gpu':
      return fetchGpuTrend(target.nodeId, metric, range, signal)
    case 'gpuDevice':
      return fetchGpuDeviceTrend(target.nodeId, target.gpuId, metric, range, signal)
  }
}

export function useTrendQuery(target: TrendTarget, metric: string, label: string, range: TrendRange | null, enabled: boolean) {
  const safeRange: TrendRange = range ?? { from: '', to: '', step: '' }
  return useQuery({
    queryKey: trendKey(target, metric, safeRange),
    queryFn: ({ signal }) => fetchTrend(target, metric, safeRange, signal).then((dto) => mapMetricTrend(dto, label)),
    enabled: enabled && range !== null,
    staleTime: 0,
    ...COMMON,
  })
}

// ── E. GPU 상태 패널 (E20~E24) ──

export function useGpuCollectStatusQuery(nodeId: string, gpuId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuPanel(nodeId, 'collect', gpuId),
    queryFn: ({ signal }) =>
      gpuId === null ? fetchGpuCollectStatus(nodeId, signal).then(mapGpuCollectStatus) : fetchGpuDeviceCollectStatus(nodeId, gpuId, signal).then(mapGpuDeviceCollectStatus),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useGpuPcieReplayQuery(nodeId: string, gpuId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuPanel(nodeId, 'pcie', gpuId),
    queryFn: ({ signal }) => fetchGpuPcieReplay(nodeId, gpuId, signal).then(mapGpuPcieReplay),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useGpuClocksEventsQuery(nodeId: string, gpuId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuPanel(nodeId, 'clocks', gpuId),
    queryFn: ({ signal }) => fetchGpuClocksEvents(nodeId, gpuId, signal).then(mapGpuClocksEvents),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useGpuXidErrorsQuery(nodeId: string, gpuId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.gpuPanel(nodeId, 'xid', gpuId),
    queryFn: ({ signal }) => fetchGpuXidErrors(nodeId, gpuId, signal).then(mapGpuXidErrors),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

// ── G. VM (DESIGN-005) — interval만 ──

export function useVmSummaryQuery(scope: VmScope, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.vm(scope.nsId, scope.infraId, scope.vmId, 'summary'),
    queryFn: ({ signal }) => fetchVmSummary(scope, signal).then(mapVmSummaryCards),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useVmInfoQuery(scope: VmScope, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.vm(scope.nsId, scope.infraId, scope.vmId, 'info'),
    queryFn: ({ signal }) => fetchVmInfo(scope, signal).then(mapVmInfo),
    enabled,
    staleTime: 60 * 1000,
    ...COMMON,
  })
}

export function useVmTrendsQuery(scope: VmScope, interval: IntervalPreset, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.vm(scope.nsId, scope.infraId, scope.vmId, 'trends', interval),
    queryFn: ({ signal }) => fetchVmTrends(scope, interval, signal).then(mapNodeTrends),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

/** RESOURCE-EXPLORER-API-UI-DIFF-039 / RESOURCE-EXPLORER-UI-DESIGN-015 — VM CPU 개요 탭 */
export function useVmCpuSummaryQuery(scope: VmScope, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.vm(scope.nsId, scope.infraId, scope.vmId, 'cpu-summary'),
    queryFn: ({ signal }) => fetchVmCpuSummary(scope, signal).then(mapCpuSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useVmCpuDevicesQuery(scope: VmScope, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.vm(scope.nsId, scope.infraId, scope.vmId, 'cpu-devices', list),
    queryFn: ({ signal }) => fetchVmCpuDevices(scope, list, signal).then((page) => mapPage(page, pageFallback(list), mapVmCpuItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useVmCategoryTrendQuery(scope: VmScope, category: VmCategory, metric: string, label: string, interval: IntervalPreset, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.vm(scope.nsId, scope.infraId, scope.vmId, category, metric, interval),
    queryFn: ({ signal }) => fetchVmCategoryTrend(scope, category, metric, interval, signal).then((dto) => mapMetricTrend(dto, label)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

// ── F. 위저드 1단계 옵션 ──

export function useDiscoveredServicesQuery(nodeId: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.node.discovered(nodeId),
    queryFn: ({ signal }) => fetchDiscoveredServices(nodeId, signal).then(mapDiscoveredServices),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

/** 편집 프리필용 — 목록 응답의 logCollection·traceCollection까지 매핑(상세 단건 API 없음, 계약 F) */
export function useNodeServiceDetailsQuery(nodeId: string, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: [...resourceExplorerKeys.node.services(nodeId, list), 'detail'] as const,
    queryFn: ({ signal }) => fetchNodeServices(nodeId, list, signal).then((page) => mapPage(page, pageFallback(list), mapServiceDetail)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}
