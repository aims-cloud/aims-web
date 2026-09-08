import { useQuery } from '@tanstack/react-query'
import { fetchDeployZones } from '../api/topologyApi'
import { mapDeployZones } from '../api/topologyMapper'
import { shouldRetry, topologyKeys } from '../api/topologyQueries'

/** 배포영역 목록 — 툴바 Select 옵션(US1). */
export function useDeployZonesQuery() {
  return useQuery({
    queryKey: topologyKeys.deployZones,
    queryFn: ({ signal }) => fetchDeployZones(signal).then(mapDeployZones),
    retry: shouldRetry,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
