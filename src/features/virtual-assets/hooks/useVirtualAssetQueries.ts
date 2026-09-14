import { useQuery } from '@tanstack/react-query'
import { fetchHostVms, fetchVirtualHosts } from '../api/virtualAssetApi'
import { mapHosts, mapVms } from '../api/virtualAssetMapper'
import { shouldRetry, virtualAssetKeys } from '../api/virtualAssetQueries'

/**
 * 가상화 자산 조회 훅 (specs/021-virtual-assets/contracts/api-query-contract.md §3).
 *
 * VIRTUAL-ASSET-API-UI-DIFF-019: 서버 데이터는 Query 캐시가 단일 출처 — 외부 스토어·Zustand 복제 없음. 조회 전용이라 mutation 없음.
 * 자동 재조회(focus·reconnect·interval)는 전부 끈다(FR-029) — 갱신은 새로고침 버튼으로만.
 */
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

/** 호스트 목록 — 파라미터 없는 전체 목록(고정 key). staleTime 0: 새로고침 refetch가 즉시 최신을 받는다. */
export function useVirtualHostsQuery() {
  return useQuery({
    queryKey: virtualAssetKeys.hosts(),
    queryFn: ({ signal }) => fetchVirtualHosts(signal).then(mapHosts),
    staleTime: 0,
    ...COMMON,
  })
}

/**
 * VIRTUAL-ASSET-API-UI-DIFF-008: 호스트별 VM은 펼친 호스트에서만 조회한다 — 이 훅은 확장된 행의 VirtualServerSubTable 안에서만
 *   마운트되므로 최초 진입 시 일괄 조회가 구조적으로 불가능하다. staleTime Infinity: 접었다 다시 펼쳐도 재요청 0건(Clarify 2026-09-14),
 *   캐시 폐기는 새로고침에서만(DIFF-014).
 * VIRTUAL-ASSET-API-UI-DIFF-009: 결과 길이로 상위 vmCount를 갱신하지 않는다(서버 값 그대로).
 */
export function useHostVmsQuery(hostId: string) {
  return useQuery({
    queryKey: virtualAssetKeys.vms(hostId),
    queryFn: ({ signal }) => fetchHostVms(hostId, signal).then((raw) => mapVms(raw, hostId)),
    enabled: hostId !== '',
    staleTime: Infinity,
    ...COMMON,
  })
}
