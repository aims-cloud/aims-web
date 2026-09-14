import { ApiError } from '../../../shared/api'
import { MappingError } from './virtualAssetMapper'

/**
 * 가상화 자산 query key·재시도·오류 분류 (specs/021-virtual-assets/contracts/api-query-contract.md §2·§6).
 *
 * VIRTUAL-ASSET-API-UI-DIFF-002: VM key에 서버가 path로 받는 식별자 `hostId`를 넣는다(hostName·행 index 금지).
 * `vms`를 `hosts` 하위 경로에 두지 않는다 — 새로고침 시 `vmsAll()`만 정리하고 호스트 목록 캐시는 건드리지 않기 위함(DIFF-014).
 */
export const virtualAssetKeys = {
  all: ['virtual-assets'] as const,
  hosts: () => ['virtual-assets', 'hosts'] as const,
  vmsAll: () => ['virtual-assets', 'vms'] as const,
  vms: (hostId: string) => ['virtual-assets', 'vms', hostId] as const,
}

const NO_RETRY = new Set([401, 403])
/** 조회 전용 재시도 — 인증(401·403)은 공통 client가 갱신을 담당하고, 계약 위반은 재시도해도 같으므로 제외. 그 외 1회. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

/**
 * VIRTUAL-ASSET-API-UI-DIFF-015: 403 빈 body(권한) / status 0(네트워크) / MappingError(계약) / 그 외 서버.
 * VIRTUAL-ASSET-API-UI-DIFF-017: 존재하지 않는 hostId도 200 + 빈 배열이라 'not-found' 분류를 두지 않는다.
 */
export type VirtualAssetErrorKind = 'forbidden' | 'network' | 'contract' | 'server'

export function classifyVirtualAssetError(error: unknown): VirtualAssetErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 403) return 'forbidden'
    if (error.status === 0) return 'network'
  }
  return 'server'
}

const DEFAULT_MESSAGES: Record<VirtualAssetErrorKind, string> = {
  forbidden: '권한이 없어 조회할 수 없습니다.',
  network: '네트워크 오류가 발생했습니다.',
  contract: '응답 형식을 해석할 수 없습니다.',
  server: '가상화 자산을 불러오지 못했습니다.',
}

export function virtualAssetErrorMessage(error: unknown, fallback?: string): string {
  const kind = classifyVirtualAssetError(error)
  if (kind === 'contract' && error instanceof MappingError) return `${DEFAULT_MESSAGES.contract} (${error.field})`
  if (kind === 'server' && error instanceof ApiError && error.status >= 400 && error.status < 500 && error.message !== '') {
    return error.message
  }
  if (kind === 'server' && fallback !== undefined) return fallback
  return DEFAULT_MESSAGES[kind]
}
