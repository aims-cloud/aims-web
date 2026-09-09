import { useQuery } from '@tanstack/react-query'
import { fetchSubnets } from '../api/subnetApi'
import { mapSubnets } from '../api/subnetMapper'
import { shouldRetry, subnetKeys } from '../api/subnetQueries'

const ZONE_ID_PATTERN = /^\d+$/
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

/** 구역별 서브넷 (NETWORK-ZONE-API-UI-DIFF-005·021: listSubnets?zoneId=). 탭이 활성일 때만 조회한다 */
export function useZoneSubnetsQuery(zoneId: string, enabled = true) {
  return useQuery({
    queryKey: subnetKeys.byZone(zoneId),
    queryFn: ({ signal }) => fetchSubnets({ zoneId }, signal).then((raw) => mapSubnets(raw, zoneId)),
    enabled: enabled && ZONE_ID_PATTERN.test(zoneId),
    ...COMMON,
  })
}
