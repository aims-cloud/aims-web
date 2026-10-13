import type { OsFloatingIp } from '../types/openstackFloatingIp'

/**
 * 클라이언트 검색 규칙 (specs/032 research R-03·R-04, plan D-4).
 * - 목록: IP 주소 단일 컬럼 부분 일치(clarify 확정 FIP-DIFF-011). Pool·Fixed 주소·배포영역·상태 제외.
 *   "."은 특별 처리하지 않는 단순 포함 검색이라 "203.0.113" 같은 앞부분 입력도 매칭된다.
 * - 행위 이력 탭: 사용자 컬럼 — 탭 컴포넌트가 `[row.user]`를 넘긴다.
 * 공백만인 검색어는 검색 없음. 적용 시점(Enter)은 SearchInput onSearch가 담당한다.
 */
export function normalizeKeyword(keyword: string): string {
  return keyword.trim().toLowerCase()
}

/** 빈 keyword → true. 필드 중 하나라도 대소문자 무시 부분 일치 */
export function matchesByFields(keyword: string, fields: readonly string[]): boolean {
  const needle = normalizeKeyword(keyword)
  if (needle === '') return true
  return fields.some((field) => field.toLowerCase().includes(needle))
}

export function matchesFloatingIpSearch(floatingIp: OsFloatingIp, keyword: string): boolean {
  return matchesByFields(keyword, [floatingIp.ipAddress])
}
