import { useQuery, useQueryClient } from '@tanstack/react-query'
import { mapHistories } from '../../../shared/api/historyMapper'
import { fetchSubnet, fetchSubnetHistories, fetchSubnets } from '../api/subnetApi'
import { mapSubnet, mapSubnets } from '../api/subnetMapper'
import { SUBNET_ID_PATTERN, shouldRetry, subnetKeys } from '../api/subnetQueries'
import type { SubnetViewModel } from '../types/subnet'

/**
 * 서브넷 조회 훅 (specs/006-subnet/contracts/api-query-contract.md §3).
 * 자동 재조회 없음(windowFocus·reconnect off, polling 없음). 새로고침 = refetch().
 */
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

/** 005 구역 상세 서브넷 탭 (NETWORK-ZONE-API-UI-DIFF-005·021). 탭이 활성일 때만 조회한다 */
export function useZoneSubnetsQuery(zoneId: string, enabled = true) {
  return useQuery({
    queryKey: subnetKeys.byZone(zoneId),
    queryFn: ({ signal }) => fetchSubnets({ zoneId }, signal).then((raw) => mapSubnets(raw, zoneId)),
    enabled: enabled && SUBNET_ID_PATTERN.test(zoneId),
    ...COMMON,
  })
}

/**
 * SUBNET-API-UI-DIFF-004: 006 목록 — 구역 필터는 서버 파라미터, null이면 전체.
 * IP-ADDRESS-API-UI-DIFF-008: 007이 구역→서브넷 종속 옵션으로 재사용한다 — 구역 미선택 시 호출을 막기 위한 선택적 `enabled`(기본값으로 006 호출부 무변경).
 *   구역별 query key라 이전 구역의 늦은 응답이 현재 구역 옵션을 덮어쓰지 않는다.
 */
export function useSubnetsQuery(zoneFilter: string | null, enabled = true) {
  return useQuery({
    queryKey: subnetKeys.list(zoneFilter),
    queryFn: ({ signal }) =>
      fetchSubnets({ zoneId: zoneFilter ?? undefined }, signal).then((raw) => mapSubnets(raw, zoneFilter ?? undefined)),
    enabled,
    ...COMMON,
  })
}

/**
 * 상세 = 목록 항목과 동일 스키마. 목록 캐시(전체·구역별)에 같은 id가 있으면 initialData로 즉시 표시하고
 * staleTime 0으로 서버를 재확인한다(FR-031 URL 직접 진입 지원).
 */
export function useSubnetQuery(subnetId: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: subnetKeys.detail(subnetId),
    queryFn: ({ signal }) => fetchSubnet(subnetId, signal).then((s) => mapSubnet(s)),
    enabled: SUBNET_ID_PATTERN.test(subnetId),
    initialData: () => {
      const lists = queryClient.getQueriesData<SubnetViewModel[]>({ queryKey: ['subnets', 'list'] })
      for (const [, data] of lists) {
        const found = data?.find((subnet) => subnet.id === subnetId)
        if (found) return found
      }
      return undefined
    },
    staleTime: 0,
    ...COMMON,
  })
}

/** SUBNET-API-UI-DIFF-017: 서브넷 행위 이력 — 탭 활성 시에만 조회 */
export function useSubnetHistoriesQuery(subnetId: string, enabled = true) {
  return useQuery({
    queryKey: subnetKeys.histories(subnetId),
    queryFn: ({ signal }) => fetchSubnetHistories(subnetId, signal).then(mapHistories),
    enabled: enabled && SUBNET_ID_PATTERN.test(subnetId),
    ...COMMON,
  })
}
