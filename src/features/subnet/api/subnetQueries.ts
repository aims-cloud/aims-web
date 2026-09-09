import { ApiError } from '../../../shared/api'
import { MappingError } from './subnetMapper'

/** 서브넷 query key (specs/005-network-zone/contracts/api-query-contract.md §2). 006 Phase 2에서 list·detail 확장 */
export const subnetKeys = {
  all: ['subnets'] as const,
  byZone: (zoneId: string) => ['subnets', 'by-zone', zoneId] as const,
}

const NO_RETRY = new Set([401, 403, 404])
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

/** 구역 상세 서브넷 탭용 오류 문구 — 403 권한 / 0 네트워크 / MappingError 계약 / 4xx message / 기본 */
export function subnetErrorMessage(error: unknown): string {
  if (error instanceof MappingError) return `응답 형식을 해석할 수 없습니다. (${error.field})`
  if (error instanceof ApiError) {
    if (error.status === 403) return '권한이 없어 조회할 수 없습니다.'
    if (error.status === 0) return '네트워크 오류가 발생했습니다.'
    if (error.status >= 400 && error.status < 500 && error.message !== '') return error.message
  }
  return '서브넷을 불러오지 못했습니다.'
}
