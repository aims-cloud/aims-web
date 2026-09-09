import { useQuery } from '@tanstack/react-query'
import { fetchIpsBySubnet } from '../api/ipAddressApi'
import { mapIpRows } from '../api/ipAddressMapper'
import { ipKeys, shouldRetry } from '../api/ipAddressQueries'

const SUBNET_ID_PATTERN = /^\d+$/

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
    retry: shouldRetry,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
  })
}
