import type { NetworkZoneViewModel, ZoneSearchColumn } from '../types/networkZone'

/** 검색 대상 컬럼이 미선택(null)일 때 검색하는 텍스트 컬럼(FR-008). */
export const ZONE_TEXT_SEARCH_COLUMNS = ['name', 'description'] as const

/**
 * 목록 필터와 동일한 검색 술어. 테이블의 globalFilterFn과 페이지의
 * 선택 해제 판단(US3-6)이 같은 규칙을 공유한다.
 */
export function matchesZoneSearch(
  zone: NetworkZoneViewModel,
  keyword: string,
  column: ZoneSearchColumn,
): boolean {
  if (keyword === '') return true
  const targets = column === null ? ZONE_TEXT_SEARCH_COLUMNS : [column]
  return targets.some((key) =>
    (zone[key] ?? '').toLowerCase().includes(keyword.toLowerCase()),
  )
}
