import { useQuery } from '@tanstack/react-query'
import { fetchTopologyTree } from '../api/topologyApi'
import { mapTopologyTree } from '../api/topologyMapper'
import { shouldRetry, topologyKeys } from '../api/topologyQueries'

/**
 * 토폴로지 트리(두 레이어) — 페이지에서 1회만 호출하고 레이어 컴포넌트는 props로 받는다.
 * 컴퓨트/네트워크 표시 토글은 인자·key·enabled 어디에도 들어가지 않는다 → 토글로 refetch/remount 없음(FR-017).
 * 자동 재조회 전부 차단: refetchInterval 없음, windowFocus·reconnect off(FR-019, SC-003).
 *
 * TOPOLOGY-API-UI-DIFF-006: deployZone은 Swagger 정의 파라미터라 key에 포함해 선택 변경 시 재조회한다.
 * 서버가 현재 무시하므로 어느 배포영역이든 같은 데이터가 올 수 있음은 툴바가 안내한다.
 */
export function useTopologyTreeQuery(deployZone: string | null, enabled: boolean) {
  return useQuery({
    queryKey: topologyKeys.tree(deployZone ?? ''),
    queryFn: ({ signal }) => fetchTopologyTree({ deployZone: deployZone ?? undefined }, signal).then(mapTopologyTree),
    enabled: deployZone !== null && enabled,
    retry: shouldRetry,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
