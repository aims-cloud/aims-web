import { useQuery } from '@tanstack/react-query'
import {
  fetchHypervisorDetail,
  fetchNetworkDetail,
  fetchProjectDetail,
  fetchRouterDetail,
  fetchServerDetail,
} from '../api/topologyApi'
import {
  mapHypervisorDetail,
  mapNetworkDetail,
  mapProjectDetail,
  mapRouterDetail,
  mapServerDetail,
} from '../api/topologyMapper'
import { shouldRetry, topologyKeys } from '../api/topologyQueries'
import type { ResourceKind, Selection, TopologyDetail } from '../types/topology'

/**
 * 상세 API가 있는 유형(TOPOLOGY-API-UI-DIFF-013). gateway·zone은 상세 endpoint가 없거나
 * 호출 식별자가 없어 제외한다(TOPOLOGY-API-UI-DIFF-014: ExternalGatewayRef에 포트 id 없음).
 */
const DETAIL_KINDS: ReadonlySet<ResourceKind> = new Set<ResourceKind>(['network', 'router', 'project', 'vm', 'host'])

export function hasDetailApi(kind: ResourceKind): boolean {
  return DETAIL_KINDS.has(kind)
}

async function fetchDetail(kind: ResourceKind, resourceId: string, signal: AbortSignal): Promise<TopologyDetail> {
  switch (kind) {
    case 'network':
      return { kind, data: mapNetworkDetail(await fetchNetworkDetail(resourceId, signal)) }
    case 'router':
      return { kind, data: mapRouterDetail(await fetchRouterDetail(resourceId, signal)) }
    case 'project':
      return { kind, data: mapProjectDetail(await fetchProjectDetail(resourceId, signal)) }
    case 'vm':
      return { kind, data: mapServerDetail(await fetchServerDetail(resourceId, signal)) }
    case 'host':
      return { kind, data: mapHypervisorDetail(await fetchHypervisorDetail(resourceId, signal)) }
    default:
      throw new Error(`상세 API가 없는 자원 유형: ${kind}`)
  }
}

/** 선택 노드의 상세 — 지연 조회. 같은 노드 재선택은 30초 내 캐시 사용(SC-010). */
export function useTopologyDetailQuery(selection: Selection | null) {
  const kind = selection?.kind ?? 'network'
  const resourceId = selection?.resourceId ?? ''
  return useQuery({
    queryKey: topologyKeys.detail(kind, resourceId),
    queryFn: ({ signal }) => fetchDetail(kind, resourceId, signal),
    enabled: selection !== null && hasDetailApi(kind),
    staleTime: 30_000,
    retry: shouldRetry,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
