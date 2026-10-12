import type { OsFlavor } from '../types/openstackFlavor'

/**
 * 클라이언트 검색 규칙 (specs/029 FR-014, research R-05).
 * 목록은 사양명 단일 컬럼 부분 일치. 공백만인 검색어는 검색 없음으로 취급한다.
 */
export function normalizeKeyword(keyword: string): string {
  return keyword.trim().toLowerCase()
}

export function matchesFlavorSearch(flavor: OsFlavor, keyword: string): boolean {
  const needle = normalizeKeyword(keyword)
  if (needle === '') return true
  return flavor.name.toLowerCase().includes(needle)
}

/** 탭 표용 — 지정 텍스트 컬럼 하나를 기준으로 부분 일치 */
export function matchesByField<T>(row: T, keyword: string, pick: (row: T) => string): boolean {
  const needle = normalizeKeyword(keyword)
  if (needle === '') return true
  return pick(row).toLowerCase().includes(needle)
}
