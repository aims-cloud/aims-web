import { ApiError } from '../../../shared/api'
import { MappingError } from './vsgMapper'

/**
 * 가상서버 그룹 query key·재시도·오류 분류 (contracts/api-query-contract.md §1·§4).
 *
 * VSG-API-UI-DIFF-002: `listGroups`에 검색·정렬·페이지 파라미터가 없어 목록 key에 조건을 넣지 않는다.
 *   전체 배열을 받아 클라이언트가 검색·정렬·페이지네이션한다(서버 페이지네이션 중복 없음).
 * VSG-API-UI-DIFF-026: 어떤 응답에도 version·updatedAt·ETag가 없어 동시 수정 감지는 미지원(last-write-wins).
 */
export const vsgKeys = {
  all: ['vm-groups'] as const,
  list: ['vm-groups', 'list'] as const,
  group: (groupId: string) => ['vm-groups', 'group', groupId] as const,
  servers: (groupId: string) => ['vm-groups', 'servers', groupId] as const,
  candidates: (groupId: string) => ['vm-groups', 'candidates', groupId] as const,
  networkMap: (groupId: string) => ['vm-groups', 'network-map', groupId] as const,
  deployZones: ['vm-groups', 'deploy-zones'] as const,
}

/** int64 라우트 파라미터 가드 — 불일치 시 요청 없이 미존재 화면 */
export const GROUP_ID_PATTERN = /^\d+$/

const NO_RETRY = new Set([401, 403, 404])
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export type VsgErrorKind = 'forbidden' | 'not-found' | 'network' | 'contract' | 'server' | 'unknown'

export function classifyVsgError(error: unknown): VsgErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 403) return 'forbidden'
    if (error.status === 404) return 'not-found'
    if (error.status === 0) return 'network'
    return 'server'
  }
  return 'unknown'
}

const DEFAULT_MESSAGES: Record<VsgErrorKind, string> = {
  forbidden: '권한이 없어 요청을 처리할 수 없습니다.',
  'not-found': '가상서버 그룹을 찾을 수 없습니다.',
  network: '네트워크 오류가 발생했습니다.',
  contract: '응답 형식이 예상과 다릅니다.',
  server: '요청을 처리하지 못했습니다.',
  unknown: '요청을 처리하지 못했습니다.',
}

/**
 * VSG-API-UI-DIFF-014: 400/409 형태 미기재 → 서버 message 우선, 없으면 종류별 기본 문구.
 * contract 오류는 필드명을 덧붙여 진단 가능하게 한다.
 */
export function vsgErrorMessage(error: unknown, fallback?: string): string {
  const kind = classifyVsgError(error)
  if (kind === 'contract' && error instanceof MappingError) return `${DEFAULT_MESSAGES.contract} (${error.field})`
  if (kind === 'server' && error instanceof ApiError && error.message !== '') return error.message
  return fallback ?? DEFAULT_MESSAGES[kind]
}
