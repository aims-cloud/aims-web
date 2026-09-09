import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchZone, fetchZoneHistories, fetchZoneInterfaces, fetchZones } from '../api/networkZoneApi'
import { mapHistories } from '../../../shared/api/historyMapper'
import { mapInterfaces, mapZone, mapZones } from '../api/networkZoneMapper'
import { ZONE_ID_PATTERN, shouldRetry, zoneKeys } from '../api/networkZoneQueries'
import type { NetworkZoneViewModel } from '../types/networkZone'

/**
 * 조회 훅 (specs/005-network-zone/contracts/api-query-contract.md §3).
 * 자동 재조회 없음(windowFocus·reconnect off, polling 없음). 새로고침 = refetch().
 *
 * 변경 훅은 hooks/useNetworkZoneMutations.ts(DIFF-002·018).
 */
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

export function useNetworkZonesQuery() {
  return useQuery({
    queryKey: zoneKeys.list,
    queryFn: ({ signal }) => fetchZones(signal).then(mapZones),
    ...COMMON,
  })
}

/**
 * 상세 = 목록 항목과 동일 스키마(실측). 목록 캐시에 같은 id가 있으면 initialData로 즉시 표시하고
 * staleTime 0으로 서버를 재확인한다(상세 보기 이동 깜빡임 방지 + URL 직접 진입 지원, FR-028).
 */
export function useNetworkZoneQuery(zoneId: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: zoneKeys.detail(zoneId),
    queryFn: ({ signal }) => fetchZone(zoneId, signal).then((z) => mapZone(z)),
    enabled: ZONE_ID_PATTERN.test(zoneId),
    initialData: () =>
      queryClient.getQueryData<NetworkZoneViewModel[]>(zoneKeys.list)?.find((zone) => zone.id === zoneId),
    staleTime: 0,
    ...COMMON,
  })
}

export function useZoneInterfacesQuery(zoneId: string, enabled = true) {
  return useQuery({
    queryKey: zoneKeys.interfaces(zoneId),
    queryFn: ({ signal }) => fetchZoneInterfaces(zoneId, signal).then(mapInterfaces),
    enabled: enabled && ZONE_ID_PATTERN.test(zoneId),
    ...COMMON,
  })
}

/** NETWORK-ZONE-API-UI-DIFF-004: 행위 이력 — 탭 활성 시에만 조회 */
export function useZoneHistoriesQuery(zoneId: string, enabled = true) {
  return useQuery({
    queryKey: zoneKeys.histories(zoneId),
    queryFn: ({ signal }) => fetchZoneHistories(zoneId, signal).then(mapHistories),
    enabled: enabled && ZONE_ID_PATTERN.test(zoneId),
    ...COMMON,
  })
}
