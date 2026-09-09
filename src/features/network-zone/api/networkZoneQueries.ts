import { ApiError } from '../../../shared/api'
import { MappingError } from './networkZoneMapper'

/**
 * query key·재시도·오류 분류 (specs/005-network-zone/contracts/api-query-contract.md §2·§4).
 *
 * NETWORK-ZONE-API-UI-DIFF-014: FR-003·005·007·008 정렬·페이지·검색 ↔ listZones 파라미터 없음
 *   → 조건을 key에 넣지 않고 전체 배열을 받아 클라이언트가 처리한다(서버 페이지네이션 중복 없음, 전체 건수 = 배열 길이).
 */
// 006 `features/subnet/api/subnetQueries.ts RELATED_CACHE_KEYS`가 list·detail 리터럴을 복제해 invalidate한다(feature 간 import 금지). 변경 시 동기화
export const zoneKeys = {
  all: ['network-zones'] as const,
  list: ['network-zones', 'list'] as const,
  detail: (zoneId: string) => ['network-zones', 'detail', zoneId] as const,
  interfaces: (zoneId: string) => ['network-zones', 'interfaces', zoneId] as const,
  histories: (zoneId: string) => ['network-zones', 'histories', zoneId] as const,
}

/** NETWORK-ZONE-API-UI-DIFF-011: 비숫자 id는 서버가 403 빈 body(권한 오류와 구분 불가) → 요청 없이 미존재 처리 */
export const ZONE_ID_PATTERN = /^\d+$/

const NO_RETRY = new Set([401, 403, 404])
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export type ZoneErrorKind = 'not-found' | 'forbidden' | 'network' | 'contract' | 'server'

/**
 * NETWORK-ZONE-API-UI-DIFF-016: Phase 1 "Loading/Error 발생 경로 없음" ↔ 실측 404 message·403 빈 body·네트워크 0
 *   → 404 미존재 / 403(토큰 보유) 권한 / 0 네트워크 / MappingError 계약 / 그 외 서버 오류. 빈 목록으로 위장하지 않는다.
 */
export function classifyZoneError(error: unknown): ZoneErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 404) return 'not-found'
    if (error.status === 403) return 'forbidden'
    if (error.status === 0) return 'network'
  }
  return 'server'
}

const DEFAULT_MESSAGES: Record<ZoneErrorKind, string> = {
  'not-found': '존재하지 않는 네트워크 구역입니다.',
  forbidden: '권한이 없어 조회할 수 없습니다.',
  network: '네트워크 오류가 발생했습니다.',
  contract: '응답 형식을 해석할 수 없습니다.',
  server: '네트워크 구역을 불러오지 못했습니다.',
}

export function zoneErrorMessage(error: unknown, fallback?: string): string {
  const kind = classifyZoneError(error)
  if (kind === 'contract' && error instanceof MappingError) return `${DEFAULT_MESSAGES.contract} (${error.field})`
  if (kind === 'server' && error instanceof ApiError && error.status >= 400 && error.status < 500 && error.message !== '') {
    return error.message
  }
  return fallback ?? DEFAULT_MESSAGES[kind]
}
