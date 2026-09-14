import { ApiError } from '../../../shared/api'
import type { IpListParams } from '../types/ipAddress'
import { MappingError } from './ipAddressMapper'

/**
 * IP 주소 query key·재시도·오류 분류 (specs/007-ip-address/contracts/api-query-contract.md §2·§6).
 *
 * IP-ADDRESS-API-UI-DIFF-005: 목록 key는 서버가 받는 조건(zoneId·subnetId·status·searchField·keyword)만 담는다.
 * IP-ADDRESS-API-UI-DIFF-007: 정렬·페이지·전체 건수는 서버 파라미터가 없어 key에 넣지 않는다 — 넣으면 동일 응답이 조건별로 중복 캐시되고
 *   페이지마다 list_5가 재호출되어 OpenStack 재동기화가 남발된다(research R-15). 서버가 조건을 받게 되면 추가한다.
 * 006 `features/subnet/api/subnetQueries.ts RELATED_CACHE_KEYS.ipsBySubnet`이 bySubnet 리터럴을 복제한다(서브넷 삭제 시 remove). 변경 시 동기화.
 */
export const ipKeys = {
  all: ['ip-addresses'] as const,
  bySubnet: (subnetId: string) => ['ip-addresses', 'by-subnet', subnetId] as const,
  list: (params: IpListParams) => ['ip-addresses', 'list', params] as const,
  detail: (ipId: string) => ['ip-addresses', 'detail', ipId] as const,
  /** IP-ADDRESS-API-UI-DIFF-016: 서브넷 단위 이력 */
  histories: (subnetId: string) => ['ip-addresses', 'histories', subnetId] as const,
}

/**
 * IP-ADDRESS-API-UI-DIFF-021: IP 변경(예약 생성·삭제)이 바꾸는 다른 feature의 query — 006 서브넷 목록·상세·byZone의 `usedCount`(RESERVED 포함).
 * feature import 없이 QueryClient 수준 invalidate. 006 `subnetKeys.all` 리터럴과 **동일하게 유지**한다. 구역(`network-zones`)은 영향 없음.
 */
export const RELATED_CACHE_KEYS = {
  subnets: ['subnets'] as const,
}

/** IP-ADDRESS-API-UI-DIFF-002: 비숫자 id는 서버가 403 빈 body(권한 오류와 구분 불가) → 요청 없이 미존재 처리 */
export const IP_ID_PATTERN = /^\d+$/

const NO_RETRY = new Set([401, 403, 404])
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export type IpErrorKind = 'not-found' | 'forbidden' | 'network' | 'contract' | 'server'

/** IP-ADDRESS-API-UI-DIFF-018: 404 미존재 / 403(토큰 보유) 권한 / 0 네트워크 / MappingError 계약 / 그 외 서버. 빈 목록으로 위장하지 않는다 */
export function classifyIpError(error: unknown): IpErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 404) return 'not-found'
    if (error.status === 403) return 'forbidden'
    if (error.status === 0) return 'network'
  }
  return 'server'
}

const DEFAULT_MESSAGES: Record<IpErrorKind, string> = {
  'not-found': '존재하지 않는 IP 주소입니다.',
  forbidden: '권한이 없어 조회할 수 없습니다.',
  network: '네트워크 오류가 발생했습니다.',
  contract: '응답 형식을 해석할 수 없습니다.',
  server: 'IP 주소를 불러오지 못했습니다.',
}

export function ipErrorMessage(error: unknown, fallback?: string): string {
  const kind = classifyIpError(error)
  if (kind === 'contract' && error instanceof MappingError) return `${DEFAULT_MESSAGES.contract} (${error.field})`
  if (kind === 'server' && error instanceof ApiError && error.status >= 400 && error.status < 500 && error.message !== '') {
    return error.message
  }
  if (kind === 'server' && fallback !== undefined) return fallback
  return DEFAULT_MESSAGES[kind]
}
