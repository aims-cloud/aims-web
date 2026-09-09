import { ApiError } from '../../../shared/api'
import { MappingError } from './subnetMapper'

/**
 * 서브넷 query key·재시도·오류 분류 (specs/006-subnet/contracts/api-query-contract.md §2·§6).
 *
 * SUBNET-API-UI-DIFF-004: 서버가 받는 조건은 `zoneId`만 → 목록 key는 `list(zoneFilter|'all')`. 검색 대상·검색어·정렬·페이지는
 *   서버 파라미터가 없어(api-contract §0-4) key에 넣지 않는다(넣으면 동일 응답 중복 캐시). "전체"는 파라미터 생략.
 * SUBNET-API-UI-DIFF-006: 검색·정렬·페이지·전체 건수는 클라이언트(전체 배열).
 */
export const subnetKeys = {
  all: ['subnets'] as const,
  /** 005 구역 상세 서브넷 탭(기존, 시그니처 유지) */
  byZone: (zoneId: string) => ['subnets', 'by-zone', zoneId] as const,
  /** 006 목록 — zoneFilter null = 전체 */
  list: (zoneFilter: string | null) => ['subnets', 'list', zoneFilter ?? 'all'] as const,
  detail: (subnetId: string) => ['subnets', 'detail', subnetId] as const,
  histories: (subnetId: string) => ['subnets', 'histories', subnetId] as const,
}

/**
 * 변경 후 갱신해야 하는 다른 feature의 query key 리터럴(feature import 없이 QueryClient 수준 invalidate).
 * 005 `features/network-zone/api/networkZoneQueries.ts zoneKeys.list/detail`,
 * 007 `features/ip-address/api/ipAddressQueries.ts ipKeys.bySubnet`과 **동일하게 유지**한다(T061 교차 확인).
 */
export const RELATED_CACHE_KEYS = {
  zoneList: ['network-zones', 'list'] as const,
  zoneDetail: (zoneId: string) => ['network-zones', 'detail', zoneId] as const,
  ipsBySubnet: (subnetId: string) => ['ip-addresses', 'by-subnet', subnetId] as const,
}

/** SUBNET-API-UI-DIFF-002: 비숫자 id는 서버가 403 빈 body(권한 오류와 구분 불가) → 요청 없이 미존재 처리 */
export const SUBNET_ID_PATTERN = /^\d+$/

const NO_RETRY = new Set([401, 403, 404])
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export type SubnetErrorKind = 'not-found' | 'forbidden' | 'network' | 'contract' | 'server'

/** SUBNET-API-UI-DIFF-020: 404 미존재 / 403(토큰 보유) 권한 / 0 네트워크 / MappingError 계약 / 그 외 서버. 빈 목록으로 위장하지 않는다 */
export function classifySubnetError(error: unknown): SubnetErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 404) return 'not-found'
    if (error.status === 403) return 'forbidden'
    if (error.status === 0) return 'network'
  }
  return 'server'
}

const DEFAULT_MESSAGES: Record<SubnetErrorKind, string> = {
  'not-found': '존재하지 않는 서브넷입니다.',
  forbidden: '권한이 없어 조회할 수 없습니다.',
  network: '네트워크 오류가 발생했습니다.',
  contract: '응답 형식을 해석할 수 없습니다.',
  server: '서브넷을 불러오지 못했습니다.',
}

export function subnetErrorMessage(error: unknown, fallback?: string): string {
  const kind = classifySubnetError(error)
  if (kind === 'contract' && error instanceof MappingError) return `${DEFAULT_MESSAGES.contract} (${error.field})`
  if (kind === 'server' && error instanceof ApiError && error.status >= 400 && error.status < 500 && error.message !== '') {
    return error.message
  }
  return fallback ?? DEFAULT_MESSAGES[kind]
}
