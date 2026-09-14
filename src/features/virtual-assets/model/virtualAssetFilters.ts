import type { VirtualizationAsset } from '../types/virtualAsset'
import { providerLabel } from './virtualAssetPresentation'

/**
 * 조회 조건 순수 함수 (specs/021-virtual-assets/contracts/api-query-contract.md §7).
 * VIRTUAL-ASSET-API-UI-DIFF-012: 두 endpoint에 검색·필터·정렬·페이지 파라미터가 없어 전부 클라이언트에서 처리한다.
 */

/** 검색 대상 — 상위 자산 필드만(FR-004). VIRTUAL-ASSET-API-UI-DIFF-013: 데이터에 값이 없어도 옵션을 숨기거나 비활성화하지 않는다. */
export type SearchField = 'hostName' | 'alias' | 'serialNumber'

export const SEARCH_FIELD_OPTIONS: { value: SearchField; label: string }[] = [
  { value: 'hostName', label: '호스트명' },
  { value: 'alias', label: '별칭' },
  { value: 'serialNumber', label: '시리얼 넘버' },
]

/**
 * VIRTUAL-ASSET-API-UI-DIFF-003: 분류 Select = `provider`(계약에 다른 분류 축 없음). 값은 서버 코드, 'all'은 필터 없음.
 * 기존 'server' | 'desktop'(서버/데스크톱 가상화)은 API 근거가 없어 삭제.
 */
export type ProviderFilter = 'all' | string

export interface ProviderOption {
  value: ProviderFilter
  label: string
}

export const PROVIDER_ALL_OPTION: ProviderOption = { value: 'all', label: '전체' }

/** '전체' + 응답에 등장한 provider 고유값(등장 순서). 임의 분류 체계를 만들지 않는다(FR-003). */
export function providerOptions(hosts: VirtualizationAsset[]): ProviderOption[] {
  const seen = new Set<string>()
  const options: ProviderOption[] = [PROVIDER_ALL_OPTION]
  for (const host of hosts) {
    if (host.provider === null || host.provider === '' || seen.has(host.provider)) continue
    seen.add(host.provider)
    options.push({ value: host.provider, label: providerLabel(host.provider) })
  }
  return options
}

/**
 * provider AND 검색(부분 일치·대소문자 무시) — 상위 자산 필드만(FR-009~011).
 * VIRTUAL-ASSET-API-UI-DIFF-013: 값이 `null`인 필드는 빈 문자열이 아니라 **미매칭**이다(OpenStack의 alias·serialNumber는 항상 0건).
 * 공백만 있는 검색어는 검색 없음으로 처리한다.
 */
export function filterVirtualHosts(
  hosts: VirtualizationAsset[],
  provider: ProviderFilter,
  field: SearchField,
  keyword: string,
): VirtualizationAsset[] {
  const query = keyword.trim().toLowerCase()
  return hosts.filter((host) => {
    if (provider !== 'all' && host.provider !== provider) return false
    if (query === '') return true
    const value = host[field]
    return value !== null && value.toLowerCase().includes(query)
  })
}
