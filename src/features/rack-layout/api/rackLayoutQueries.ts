import { ApiError } from '../../../shared/api'
import { MappingError } from './rackLayoutMapper'

/**
 * 랙실장도 query key·재시도·오류 분류 (specs/019 contracts/api-contract.md §5).
 *
 * RACK-LAYOUT-API-UI-DIFF-006: 필터·검색어는 클라이언트 파생이라 쿼리 키에 넣지 않는다.
 * 서버 필터로 전환하면 그때 필터 값을 키에 포함해야 한다(이전 응답이 최신 목록을 덮어쓰지 않도록).
 */
export const rackLayoutKeys = {
  all: ['rack-layout'] as const,
  racks: ['rack-layout', 'racks'] as const,
  layout: (rackId: number) => ['rack-layout', 'layout', rackId] as const,
  hardware: (rackId: number, unitId: number) => ['rack-layout', 'hardware', rackId, unitId] as const,
}

const NO_RETRY = new Set([401, 403, 404])

/** 401/403/404·계약 오류는 재시도 무의미, 그 외 1회(010/024 선례). */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export type RackLayoutErrorKind = 'forbidden' | 'not-found' | 'network' | 'server' | 'contract' | 'unknown'

export function classifyRackLayoutError(error: unknown): RackLayoutErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 403) return 'forbidden'
    if (error.status === 404) return 'not-found'
    if (error.status === 0) return 'network'
    return 'server'
  }
  return 'unknown'
}

const RACK_ERROR_MESSAGES: Record<RackLayoutErrorKind, string> = {
  forbidden: '권한이 없어 랙 정보를 조회할 수 없습니다.',
  'not-found': '랙 정보를 찾을 수 없습니다.',
  network: '네트워크 오류로 랙 정보를 불러올 수 없습니다.',
  server: '랙 정보 조회 중 서버 오류가 발생했습니다.',
  contract: '응답 형식이 예상과 다릅니다.',
  unknown: '랙 정보를 불러오지 못했습니다.',
}

/** 계약 오류는 어느 필드가 깨졌는지 덧붙여 진단 가능하게 한다(빈 데이터 위장 금지). */
export function rackLayoutErrorMessage(error: unknown): string {
  const kind = classifyRackLayoutError(error)
  if (kind === 'contract' && error instanceof MappingError) {
    return `${RACK_ERROR_MESSAGES.contract} (${error.field})`
  }
  return RACK_ERROR_MESSAGES[kind]
}
