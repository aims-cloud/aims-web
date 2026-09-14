import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchIp, fetchIpHistories, fetchIps, fetchIpsBySubnet } from '../api/ipAddressApi'
import { mapIpHistories, mapIpRow, mapIpRows } from '../api/ipAddressMapper'
import { IP_ID_PATTERN, ipKeys, shouldRetry } from '../api/ipAddressQueries'
import type { IpAddressViewModel, IpListParams } from '../types/ipAddress'

const SUBNET_ID_PATTERN = /^\d+$/

/** 자동 재조회 없음(windowFocus·reconnect off, polling 없음). 새로고침 = refetch(). */
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

/**
 * 서브넷의 IP 목록 (SUBNET-API-UI-DIFF-014).
 * 조회가 해당 서브넷의 OpenStack 동기화를 수행하므로 **자동 재조회를 전면 금지**한다:
 * staleTime Infinity(탭 재진입·포커스 복귀에도 재요청 없음), 명시적 refetch()만.
 */
export function useSubnetIpsQuery(subnetId: string, enabled = true) {
  return useQuery({
    queryKey: ipKeys.bySubnet(subnetId),
    queryFn: ({ signal }) => fetchIpsBySubnet(subnetId, signal).then(mapIpRows),
    enabled: enabled && SUBNET_ID_PATTERN.test(subnetId),
    staleTime: Infinity,
    refetchOnMount: false,
    ...COMMON,
  })
}

/**
 * IP-ADDRESS-API-UI-DIFF-005: 007 목록 — 구역·서브넷·상태·검색은 서버 파라미터(key 분리). `list_5`가 OpenStack 전체 동기화를 수행하므로
 *   staleTime Infinity + 자동 재조회 금지. 조건 변경(새 key)·새로고침(refetch)·변경 후 invalidate만 요청을 만든다.
 */
export function useIpsQuery(params: IpListParams) {
  return useQuery({
    queryKey: ipKeys.list(params),
    queryFn: ({ signal }) => fetchIps(params, signal).then(mapIpRows),
    staleTime: Infinity,
    refetchOnMount: false,
    ...COMMON,
  })
}

/**
 * IP-ADDRESS-API-UI-DIFF-015: 상세 = 목록 항목과 동일 스키마. 목록·bySubnet 캐시에 같은 id가 있으면 initialData로 즉시 표시하고
 *   staleTime 0으로 서버를 재확인한다(단건 조회는 동기화 부작용 언급 없음, FR-029 URL 직접 진입 지원).
 * IP-ADDRESS-API-UI-DIFF-002: 비숫자 id는 요청하지 않는다.
 */
export function useIpQuery(ipId: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: ipKeys.detail(ipId),
    queryFn: ({ signal }) => fetchIp(ipId, signal).then((r) => mapIpRow(r)),
    enabled: IP_ID_PATTERN.test(ipId),
    initialData: () => {
      const lists = [
        ...queryClient.getQueriesData<IpAddressViewModel[]>({ queryKey: ['ip-addresses', 'list'] }),
        ...queryClient.getQueriesData<IpAddressViewModel[]>({ queryKey: ['ip-addresses', 'by-subnet'] }),
      ]
      for (const [, data] of lists) {
        const found = data?.find((ip) => ip.id === ipId)
        if (found) return found
      }
      return undefined
    },
    staleTime: 0,
    ...COMMON,
  })
}

/**
 * IP-ADDRESS-API-UI-DIFF-016: 행위 이력은 서브넷 단위(histories_2). 탭 활성 시에만 조회, 자동 재조회 없음.
 *   IP별로 나누는 계약이 없어 호출부는 소속 서브넷의 이력을 안내문과 함께 표시한다.
 */
export function useIpHistoriesQuery(subnetId: string, enabled = true) {
  return useQuery({
    queryKey: ipKeys.histories(subnetId),
    queryFn: ({ signal }) => fetchIpHistories(subnetId, signal).then(mapIpHistories),
    enabled: enabled && SUBNET_ID_PATTERN.test(subnetId),
    ...COMMON,
  })
}
