import { useQuery } from '@tanstack/react-query'
import type { ExplorerSelection } from '../model/explorerSelection'
import type { GpuMetric } from '../../gpu-dashboard/api/gpuDashboardApi'
import {
  fetchVmGpuAggregate,
  fetchVmGpuRankings,
  fetchVmGpuTrends,
  mapVmGpuTrend,
  vmGpuMetricUnit,
  type IsoRange,
  type VmGpuScope,
} from '../api/vmGpuAggregateApi'
import type { IntervalPreset, TrendRange } from '../model/period'
import {
  fetchCpuDevices,
  fetchCpuSummary,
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
  fetchGpuTrend,
  fetchGpuDeviceTrend,
  fetchGpuCollectStatus,
  fetchGpuDeviceCollectStatus,
  fetchGpuPcieReplay,
  fetchGpuClocksEvents,
  fetchGpuXidErrors,
  fetchVmSummary,
  fetchVmInfo,
  fetchVmTrends,
  fetchDiscoveredServices,
  type ListQuery,
  type MdcScope,
  type NamespaceScope,
  type InfraScope,
  type NodeGroupScope,
  type VmScope,
  type CategoryScope,
  type PageResponse,
  type VmCpuListItemDto,
  type CategoryKey,
  type StatusDistributionKind,
  type TrendRangeParams,
  fetchCategoryTrend,
  fetchDiskIoTrend,
  fetchFsMountTrend,
  fetchDiskIoSummary,
  fetchDiskIoDevices,
  fetchProcessSummary,
  fetchServiceStatusSummary,
  fetchServiceUnits,
  fetchSwapSummary,
  fetchSystemSummary,
  fetchSystemInfo,
  fetchPhysicalRootSummary,
  fetchPhysicalRootNodeStatus,
  fetchPhysicalRootMdcs,
  fetchVmRootSummary,
  fetchVmRootVmStatus,
  fetchVmRootNamespaces,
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
  mapDiskIoSummary,
  mapDiskIoDevice,
  mapProcessSummary,
  mapServiceStatusSummary,
  mapServiceUnit,
  mapSwapSummary,
  mapSystemSummary,
  mapSystemInfo,
  mapPhysicalRootSummary,
  mapPhysicalRootMdc,
  mapVmRootSummary,
  mapVmRootNamespace,
} from '../api/resourceExplorerMapper'
import { categoryKey, resourceExplorerKeys, shouldRetry } from '../api/resourceExplorerQueries'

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

// ── E. 카테고리 공용 훅 (RESOURCE-EXPLORER-UI-DESIGN-020) ──
//
// 전부 `CategoryScope`를 받는다 — 물리 노드와 VM이 같은 훅·같은 화면을 쓴다(DIFF-055).
// key는 `categoryKey(scope, …)`가 스코프별 prefix를 붙여 두 계열이 섞이지 않는다.

export function useCpuSummaryQuery(scope: CategoryScope, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'cpu', 'summary'),
    queryFn: ({ signal }) => fetchCpuSummary(scope, signal).then(mapCpuSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-055: 응답 폭이 유일하게 다른 카테고리 — 노드는 `cpuId`·클록·수집시각까지,
 * VM은 6필드만 내려온다. 그래서 여기만 mapper를 스코프로 분기하고 ViewModel을 유니온으로 둠(DESIGN-020 예외 ①).
 */
export function useCpuDevicesQuery(scope: CategoryScope, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'cpu', 'devices', list),
    queryFn: ({ signal }) =>
      fetchCpuDevices(scope, list, signal).then((page) =>
        scope.kind === 'vm'
          ? mapPage(page as PageResponse<VmCpuListItemDto>, pageFallback(list), mapVmCpuItem)
          : mapPage(page, pageFallback(list), mapCpuItem),
      ),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

// ── E. File system ──

export function useFsSummaryQuery(scope: CategoryScope, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'file-system', 'summary'),
    queryFn: ({ signal }) => fetchFsSummary(scope, signal).then(mapFsSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useFsMountsQuery(scope: CategoryScope, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'file-system', 'mounts', list),
    queryFn: ({ signal }) => fetchFsMounts(scope, list, signal).then((page) => mapPage(page, pageFallback(list), mapFsItem)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useFsMountSummaryQuery(scope: CategoryScope, mountPath: string, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'file-system', 'mount', mountPath, 'summary'),
    queryFn: ({ signal }) => fetchFsMountSummary(scope, mountPath, signal).then(mapFsMountSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useFsMountInfoQuery(scope: CategoryScope, mountPath: string, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'file-system', 'mount', mountPath, 'info'),
    queryFn: ({ signal }) => fetchFsMountInfo(scope, mountPath, signal).then(mapFsMountInfo),
    enabled,
    staleTime: 60 * 1000,
    ...COMMON,
  })
}

// ── E. 신규 카테고리 (RESOURCE-EXPLORER-API-UI-DIFF-051·052) ──

export function useDiskIoSummaryQuery(scope: CategoryScope, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'disk-io', 'summary'),
    queryFn: ({ signal }) => fetchDiskIoSummary(scope, signal).then(mapDiskIoSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useDiskIoDevicesQuery(scope: CategoryScope, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'disk-io', 'devices', list),
    queryFn: ({ signal }) => fetchDiskIoDevices(scope, list, signal).then((page) => mapPage(page, pageFallback(list), mapDiskIoDevice)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useProcessSummaryQuery(scope: CategoryScope, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'process', 'summary'),
    queryFn: ({ signal }) => fetchProcessSummary(scope, signal).then(mapProcessSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useServiceStatusSummaryQuery(scope: CategoryScope, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'service-status', 'summary'),
    queryFn: ({ signal }) => fetchServiceStatusSummary(scope, signal).then(mapServiceStatusSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

/** `state`는 계약 enum 5종 — key에 포함해야 필터 전환 시 응답 역전이 없다 */
export function useServiceUnitsQuery(scope: CategoryScope, list: ListQuery, state: string | null, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'service-status', 'units', list, state),
    queryFn: ({ signal }) => fetchServiceUnits(scope, list, state, signal).then((page) => mapPage(page, pageFallback(list), mapServiceUnit)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useSwapSummaryQuery(scope: CategoryScope, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'swap', 'summary'),
    queryFn: ({ signal }) => fetchSwapSummary(scope, signal).then(mapSwapSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useSystemSummaryQuery(scope: CategoryScope, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'system', 'summary'),
    queryFn: ({ signal }) => fetchSystemSummary(scope, signal).then(mapSystemSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useSystemInfoQuery(scope: CategoryScope, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'system', 'info'),
    queryFn: ({ signal }) => fetchSystemInfo(scope, signal).then(mapSystemInfo),
    enabled,
    staleTime: 60 * 1000,
    ...COMMON,
  })
}

/**
 * 카테고리 모니터링 차트 — RESOURCE-EXPLORER-API-UI-DIFF-050: 기간은 `interval`.
 * `device`(Disk I/O 전용)도 key에 넣는다 — 빠른 필터 전환 시 응답 역전 방지(plan R2).
 */
export function useCategoryTrendQuery(
  scope: CategoryScope,
  category: CategoryKey,
  metric: string,
  label: string,
  interval: IntervalPreset,
  enabled: boolean,
  device: string | null = null,
) {
  return useQuery({
    queryKey: categoryKey(scope, category, 'trend', metric, interval, device),
    queryFn: ({ signal }) =>
      (category === 'disk-io' ? fetchDiskIoTrend(scope, metric, interval, device, signal) : fetchCategoryTrend(scope, category, metric, interval, signal)).then(
        (dto) => mapMetricTrend(dto, label),
      ),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

/** 마운트 trend — 노드·VM 공용(DESIGN-026) */
export function useMountTrendQuery(scope: CategoryScope, mountPath: string, metric: string, label: string, interval: IntervalPreset, enabled: boolean) {
  return useQuery({
    queryKey: categoryKey(scope, 'file-system', 'mount', mountPath, 'trend', metric, interval),
    queryFn: ({ signal }) => fetchFsMountTrend(scope, mountPath, metric, interval, signal).then((dto) => mapMetricTrend(dto, label)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

// ── 그룹 루트 (RESOURCE-EXPLORER-API-UI-DIFF-056·057 — DESIGN-027·028·031) ──

export function usePhysicalRootSummaryQuery(roleName: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.physicalRoot(roleName, 'summary'),
    queryFn: ({ signal }) => fetchPhysicalRootSummary(roleName, signal).then(mapPhysicalRootSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function usePhysicalRootNodeStatusQuery(roleName: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.physicalRoot(roleName, 'node-status'),
    queryFn: ({ signal }) => fetchPhysicalRootNodeStatus(roleName, signal).then(mapResourceStatusDistribution),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function usePhysicalRootMdcsQuery(roleName: string, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.physicalRoot(roleName, 'mdcs', list),
    queryFn: ({ signal }) => fetchPhysicalRootMdcs(roleName, list, signal).then((page) => mapPage(page, pageFallback(list), mapPhysicalRootMdc)),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useVmRootSummaryQuery(roleName: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.vmRoot(roleName, 'summary'),
    queryFn: ({ signal }) => fetchVmRootSummary(roleName, signal).then(mapVmRootSummary),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useVmRootVmStatusQuery(roleName: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.vmRoot(roleName, 'vm-status'),
    queryFn: ({ signal }) => fetchVmRootVmStatus(roleName, signal).then(mapResourceStatusDistribution),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useVmRootNamespacesQuery(roleName: string, list: ListQuery, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.vmRoot(roleName, 'namespaces', list),
    queryFn: ({ signal }) => fetchVmRootNamespaces(roleName, list, signal).then((page) => mapPage(page, pageFallback(list), mapVmRootNamespace)),
    enabled,
    staleTime: 0,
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

/**
 * `from/to/step` 기간을 쓰는 대상 — RESOURCE-EXPLORER-API-UI-DIFF-050 이후 **노드 GPU 2종뿐**이다.
 * CPU·Memory·Network·File system·마운트는 `interval`로 바끌어 `useCategoryTrendQuery`로 이관했다.
 */
export type TrendTarget = { kind: 'gpu'; nodeId: string } | { kind: 'gpuDevice'; nodeId: string; gpuId: string }

function trendKey(target: TrendTarget, metric: string, range: TrendRange) {
  return target.kind === 'gpuDevice'
    ? resourceExplorerKeys.node.gpuDeviceTrend(target.nodeId, target.gpuId, metric, range)
    : resourceExplorerKeys.node.categoryTrend(target.nodeId, target.kind, metric, range)
}

function fetchTrend(target: TrendTarget, metric: string, range: TrendRangeParams, signal?: AbortSignal) {
  return target.kind === 'gpuDevice'
    ? fetchGpuDeviceTrend(target.nodeId, target.gpuId, metric, range, signal)
    : fetchGpuTrend(target.nodeId, metric, range, signal)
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

/**
 * RESOURCE-EXPLORER-UI-DESIGN-020: VM CPU 전용 훅(`useVmCpuSummaryQuery`·`useVmCpuDevicesQuery`)은
 * `useCpuSummaryQuery(scope)`·`useCpuDevicesQuery(scope)`로 통합됐다 — 응답 schema가 동형이라 둘로 남길 이유가 없다(DIFF-055).
 */

/** @deprecated RESOURCE-EXPLORER-UI-DESIGN-020 — `useCategoryTrendQuery(scope, …)`로 통합됨. VM 전용 경로를 남기지 않는다. */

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

// ── VM GPU 집계 (RESOURCE-EXPLORER-API-UI-DIFF-061 — DESIGN-032, 003 API 차용) ──
//
// `vm/gpu/**`가 미매핑(403)이라 GPU 대시보드 집계 API를 차용한다. 한계·근거는 `api/vmGpuAggregateApi.ts` 참조.
// query key는 VM prefix 아래 `gpu-aggregate`로 분리해 `vm/gpu/*`가 열렸을 때 캐시가 섞이지 않게 한다.

export function useVmGpuAggregateQuery(scope: VmGpuScope, range: IsoRange, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.vm(scope.nsId, scope.infraId, scope.vmId, 'gpu-aggregate', 'summary', range.from, range.to),
    queryFn: ({ signal }) => fetchVmGpuAggregate(scope, range, signal),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useVmGpuRankingsQuery(scope: VmGpuScope, range: IsoRange, metric: GpuMetric, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.vm(scope.nsId, scope.infraId, scope.vmId, 'gpu-aggregate', 'rankings', metric, range.from, range.to),
    queryFn: ({ signal }) => fetchVmGpuRankings(scope, range, metric, signal),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}

export function useVmGpuTrendQuery(scope: VmGpuScope, range: IsoRange, metric: GpuMetric, label: string, enabled: boolean) {
  return useQuery({
    queryKey: resourceExplorerKeys.ns.vm(scope.nsId, scope.infraId, scope.vmId, 'gpu-aggregate', 'trend', metric, range.from, range.to),
    queryFn: ({ signal }) => fetchVmGpuTrends(scope, range, metric, signal).then((dtos) => mapVmGpuTrend(dtos, metric, label, vmGpuMetricUnit(metric))),
    enabled,
    staleTime: 0,
    ...COMMON,
  })
}
