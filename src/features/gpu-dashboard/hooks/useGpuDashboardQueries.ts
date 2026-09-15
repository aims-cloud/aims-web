import { useMemo } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fetchDashboard,
  fetchFilterOptions,
  fetchGpuRankings,
  fetchThresholds,
  fetchTrends,
  toQueryParams,
  type GpuMetric,
  type TrendScope,
} from '../api/gpuDashboardApi'
import {
  mapDashboard,
  mapFilterOptions,
  mapRankings,
  mapThresholds,
  mapTrends,
} from '../api/gpuDashboardMapper'
import { gpuDashboardKeys, shouldRetry } from '../api/gpuDashboardQueries'
import type {
  AppliedFilter,
  AppliedRange,
  GpuDashboardData,
  GpuDashboardFilterOptions,
  TopRankItem,
  TrendSeries,
} from '../types/dashboard'

/**
 * GPU 대시보드 조회 훅 (query contract §5).
 *
 * GPU-DASHBOARD-API-UI-DIFF-001: 서버 데이터는 Query 캐시가 단일 출처. fixture fallback 없음.
 * GPU-DASHBOARD-API-UI-DIFF-018: 자동 갱신은 페이지 타이머가 `AppliedRange`를 갱신해 key를 바꾸는 방식 —
 *   `refetchInterval`은 `from/to`가 고정되어 상대 기간이 이동하지 않으므로 쓰지 않는다. focus·reconnect 재조회도 끈다.
 */
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

/**
 * GPU-DASHBOARD-API-UI-DIFF-019: range·필터가 바뀌면 key가 바뀌어 새 쿼리가 되므로, 갱신 중·갱신 실패 시 이전 데이터를
 * 유지하려면 이전 key의 데이터를 placeholder로 넘긴다. 실패하면 placeholder + isError → "갱신 실패" 배지(오래된 값 명시).
 */
const KEEP_PREVIOUS = { ...COMMON, staleTime: 0 } as const

const EMPTY_VM_NAMES: ReadonlyMap<string, string> = new Map()

/** GPU-DASHBOARD-API-UI-DIFF-021: 옵션은 서버 응답만. 5분 stale — 필터 변경·새로고침에 재요청하지 않는다. */
export function useGpuFilterOptionsQuery() {
  return useQuery({
    queryKey: gpuDashboardKeys.filterOptions(),
    queryFn: ({ signal }) => fetchFilterOptions(signal).then(mapFilterOptions),
    staleTime: 5 * 60 * 1000,
    ...COMMON,
  })
}

/** GPU-DASHBOARD-API-UI-DIFF-014: 순위 `vmId` → 이름 조회용 맵. 옵션이 없으면 빈 맵(vmId 표시). */
export function useVmNameById(options: GpuDashboardFilterOptions | undefined): ReadonlyMap<string, string> {
  return useMemo(() => {
    if (options === undefined) return EMPTY_VM_NAMES
    return new Map(options.vms.map((vm) => [vm.value, vm.label]))
  }, [options])
}

export function useGpuThresholdsQuery() {
  return useQuery({
    queryKey: gpuDashboardKeys.thresholds(),
    queryFn: ({ signal }) => fetchThresholds(signal).then(mapThresholds),
    staleTime: 0,
    ...COMMON,
  })
}

/** #1 통합 조회 — 요약·분포 2·Top5 ①~④ */
export function useGpuDashboardQuery(
  filter: AppliedFilter,
  range: AppliedRange,
  vmNameById: ReadonlyMap<string, string>,
) {
  return useQuery<GpuDashboardData>({
    queryKey: gpuDashboardKeys.dashboard(filter, range),
    queryFn: ({ signal }) =>
      fetchDashboard(toQueryParams(filter, range), signal).then((dto) => mapDashboard(dto, vmNameById)),
    ...KEEP_PREVIOUS,
    placeholderData: keepPreviousData,
  })
}

/** GPU-DASHBOARD-API-UI-DIFF-013: Top5 ⑤⑥ 개별 순위 조회 */
export function useGpuRankingQuery(
  metric: GpuMetric,
  filter: AppliedFilter,
  range: AppliedRange,
  vmNameById: ReadonlyMap<string, string>,
) {
  return useQuery<TopRankItem[]>({
    queryKey: gpuDashboardKeys.gpuRanking(metric, filter, range),
    queryFn: ({ signal }) =>
      fetchGpuRankings(metric, toQueryParams(filter, range), signal).then((list) =>
        mapRankings(list, `rankings.${metric}`, vmNameById),
      ),
    ...KEEP_PREVIOUS,
    placeholderData: keepPreviousData,
  })
}

/** GPU-DASHBOARD-API-UI-DIFF-016: `enabled` = 카드가 차트 보기일 때만. 리스트 보기에서는 요청 0건. */
export function useGpuTrendsQuery(
  scope: TrendScope,
  metric: GpuMetric,
  filter: AppliedFilter,
  range: AppliedRange,
  enabled: boolean,
) {
  return useQuery<TrendSeries[]>({
    queryKey: gpuDashboardKeys.trends(scope, metric, filter, range),
    queryFn: ({ signal }) => fetchTrends(scope, metric, toQueryParams(filter, range), signal).then(mapTrends),
    enabled,
    ...KEEP_PREVIOUS,
    placeholderData: keepPreviousData,
  })
}
