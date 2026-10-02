import type { OsServer } from '../types/openstackServer'

/**
 * 클라이언트 검색 규칙 (specs/028 FR-014·041, clarify: 목록은 가상서버명·별칭·IP 부분 일치).
 * 공백만인 검색어는 검색 없음으로 취급한다(Edge Case).
 */
export function normalizeKeyword(keyword: string): string {
  return keyword.trim().toLowerCase()
}

function includes(haystack: string | null, needle: string): boolean {
  return haystack !== null && haystack.toLowerCase().includes(needle)
}

export function matchesServerSearch(server: OsServer, keyword: string): boolean {
  const needle = normalizeKeyword(keyword)
  if (needle === '') return true
  return includes(server.name, needle) || includes(server.alias, needle) || includes(server.ipAddress, needle)
}

/** 탭 표용 — 해당 표의 첫 텍스트 컬럼 하나를 기준으로 부분 일치 */
export function matchesByField<T>(row: T, keyword: string, pick: (row: T) => string): boolean {
  const needle = normalizeKeyword(keyword)
  if (needle === '') return true
  return pick(row).toLowerCase().includes(needle)
}
