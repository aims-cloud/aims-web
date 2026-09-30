import { ApiError } from '../../../shared/api'
import { MappingError } from './accessMapper'

/**
 * query key·재시도·오류 분류 (specs/027-permission-management/contracts/api-query-contract.md §1·§3).
 * ACCESS-API-UI-DIFF-002: 목록 조건은 key 에 넣지 않는다(서버 파라미터 없음, 클라이언트 처리).
 */
export const accessKeys = {
  all: ['access'] as const,
  users: ['access', 'users'] as const,
  usersList: ['access', 'users', 'list'] as const,
  user: (userId: string) => ['access', 'users', 'detail', userId] as const,
  roles: ['access', 'roles'] as const,
  rolesList: ['access', 'roles', 'list'] as const,
  role: (roleId: string) => ['access', 'roles', 'detail', roleId] as const,
  rolePermissions: (roleId: string) => ['access', 'roles', 'permissions', roleId] as const,
}

/** ACCESS-API-UI-DIFF-013: 비숫자 id 는 서버가 403 빈 body(권한 오류와 구분 불가) → 요청 없이 미존재 처리 */
export const ACCESS_ID_PATTERN = /^\d+$/

const NO_RETRY = new Set([401, 403, 404, 409])
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export type AccessErrorKind = 'not-found' | 'forbidden' | 'network' | 'contract' | 'conflict' | 'server'

/** ACCESS-API-UI-DIFF-017: 409 는 conflict 로 구분(계약 미문서 — 서버 message 우선) */
export function classifyAccessError(error: unknown): AccessErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 404) return 'not-found'
    if (error.status === 403) return 'forbidden'
    if (error.status === 409) return 'conflict'
    if (error.status === 0) return 'network'
  }
  return 'server'
}

export type AccessSubject = '사용자' | '역할' | '권한'

function defaultMessage(kind: AccessErrorKind, subject: AccessSubject): string {
  switch (kind) {
    case 'not-found':
      return `존재하지 않는 ${subject}입니다.`
    case 'forbidden':
      return '권한이 없어 조회할 수 없습니다.'
    case 'network':
      return '네트워크 연결을 확인해 주세요.'
    case 'contract':
      return '응답 형식을 해석할 수 없습니다.'
    case 'conflict':
      return '이미 존재하거나 충돌하는 요청입니다.'
    default:
      return `${subject} 정보를 불러오지 못했습니다.`
  }
}

/** 조회 오류 → 사용자 문구. 오류 상세·body 는 노출하지 않는다 */
export function accessErrorMessage(error: unknown, subject: AccessSubject, fallback?: string): string {
  const kind = classifyAccessError(error)
  if (kind === 'contract' && error instanceof MappingError) return `${defaultMessage(kind, subject)} (${error.field})`
  if ((kind === 'server' || kind === 'conflict') && error instanceof ApiError && error.status >= 400 && error.status < 500 && error.message !== '') {
    return error.message
  }
  return fallback ?? defaultMessage(kind, subject)
}
