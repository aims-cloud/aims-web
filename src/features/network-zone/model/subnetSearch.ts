import type { SubnetSearchColumn, SubnetViewModel } from '../types/networkZone'

/** 검색 대상 컬럼이 미선택(null)일 때 검색하는 텍스트 컬럼. */
export const SUBNET_TEXT_SEARCH_COLUMNS = ['cidr', 'description'] as const

/** 서브넷 테이블의 검색 술어 — 필터링은 상세 페이지가 사전 수행한다(R-11b 대안). */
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
