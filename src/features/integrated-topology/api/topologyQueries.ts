import { ApiError } from '../../../shared/api'
import type { ResourceKind } from '../types/topology'
import { MappingError } from './topologyMapper'

/**
 * 통합 토폴로지 query key·재시도·오류 분류 (specs/024-integrated-topology/data-model.md §6).
 * 표시 토글(LayerVisibility)은 key·enabled 어디에도 들어가지 않는다(FR-017).
 * polling·windowFocus·reconnect 재조회는 훅에서 모두 끈다(FR-019).
 */
export const topologyKeys = {
  all: ['topology'] as const,
  deployZones: ['topology', 'deploy-zones'] as const,
  tree: (deployZone: string) => ['topology', 'tree', deployZone] as const,
  detail: (kind: ResourceKind, resourceId: string) => ['topology', 'detail', kind, resourceId] as const,
}

const NO_RETRY = new Set([401, 403, 404])
/** 401/403/404·계약 오류는 재시도 무의미, 그 외 1회(alarm 선례). */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export type TopologyErrorKind = 'forbidden' | 'not-found' | 'network' | 'server' | 'contract' | 'unknown'

export function classifyTopologyError(error: unknown): TopologyErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 403) return 'forbidden'
    if (error.status === 404) return 'not-found'
    if (error.status === 0) return 'network'
    return 'server'
  }
  return 'unknown'
}

const TOPOLOGY_ERROR_MESSAGES: Record<TopologyErrorKind, string> = {
  forbidden: '권한이 없어 토폴로지를 조회할 수 없습니다.',
  'not-found': '자원을 찾을 수 없습니다. 토폴로지를 새로고침해 주세요.',
  network: '네트워크 오류로 토폴로지를 불러올 수 없습니다.',
  server: '토폴로지 조회 중 서버 오류가 발생했습니다.',
  contract: '응답 형식이 예상과 다릅니다.',
  unknown: '토폴로지를 불러오지 못했습니다.',
}

/** 계약 오류는 어느 필드가 깨졌는지 덧붙여 진단 가능하게 한다(빈 데이터로 위장 금지). */
export function topologyErrorMessage(error: unknown): string {
  const kind = classifyTopologyError(error)
  if (kind === 'contract' && error instanceof MappingError) {
    return `${TOPOLOGY_ERROR_MESSAGES.contract} (${error.field})`
  }
  return TOPOLOGY_ERROR_MESSAGES[kind]
}
