import type {
  IpAddressSearchColumn,
  IpAddressViewModel,
  SubnetSearchColumn,
  SubnetViewModel,
} from '../types/subnet'

/** 검색 대상 컬럼이 미선택(null)일 때 검색하는 텍스트 컬럼. */
export const SUBNET_TEXT_SEARCH_COLUMNS = ['cidr', 'description'] as const

/** 서브넷 검색 술어 — 필터링은 페이지가 사전 수행한다(research R-04). */
export function matchesSubnetSearch(
  subnet: SubnetViewModel,
  keyword: string,
  column: SubnetSearchColumn,
): boolean {
  if (keyword === '') return true
  const targets = column === null ? SUBNET_TEXT_SEARCH_COLUMNS : [column]
  return targets.some((key) =>
    (subnet[key] ?? '').toLowerCase().includes(keyword.toLowerCase()),
  )
}

/** IP 주소 검색 대상 컬럼(미선택 시). */
export const IP_TEXT_SEARCH_COLUMNS = ['ip', 'description'] as const

/** IP 주소 검색 술어 — 상세 화면 IP 주소 탭에서 사용. */
export function matchesIpAddressSearch(
  ipAddress: IpAddressViewModel,
  keyword: string,
  column: IpAddressSearchColumn,
): boolean {
  if (keyword === '') return true
  const targets = column === null ? IP_TEXT_SEARCH_COLUMNS : [column]
  return targets.some((key) =>
    (ipAddress[key] ?? '').toLowerCase().includes(keyword.toLowerCase()),
  )
}
