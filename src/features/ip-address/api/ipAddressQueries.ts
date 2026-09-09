import { ApiError } from '../../../shared/api'
import { MappingError } from './ipAddressMapper'

/** IP 주소 query key (specs/006-subnet/contracts/api-query-contract.md §2). 006 `RELATED_CACHE_KEYS.ipsBySubnet`과 동일 리터럴 유지 */
// 006 `features/subnet/api/subnetQueries.ts RELATED_CACHE_KEYS.ipsBySubnet`이 bySubnet 리터럴을 복제한다(서브넷 삭제 시 remove). 변경 시 동기화
export const ipKeys = {
  all: ['ip-addresses'] as const,
  bySubnet: (subnetId: string) => ['ip-addresses', 'by-subnet', subnetId] as const,
}

const NO_RETRY = new Set([401, 403, 404])
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export function ipErrorMessage(error: unknown): string {
  if (error instanceof MappingError) return `응답 형식을 해석할 수 없습니다. (${error.field})`
  if (error instanceof ApiError) {
    if (error.status === 403) return '권한이 없어 조회할 수 없습니다.'
    if (error.status === 0) return '네트워크 오류가 발생했습니다.'
    if (error.status >= 400 && error.status < 500 && error.message !== '') return error.message
  }
  return 'IP 주소를 불러오지 못했습니다.'
}
