import type { OsSecurityGroup } from '../types/openstackSecurityGroup'

/**
 * 클라이언트 검색 규칙 (specs/031 research R-03·R-04, plan D-4).
 * - 목록: 보안 그룹명 단일 컬럼 부분 일치(배포영역·설명 제외).
 * - 규칙 탭: 표시 문자열 6컬럼(배포영역 제외) — 탭 컴포넌트가 `ruleSearchFields`를 넘긴다.
 * - 행위 이력 탭: 사용자 컬럼.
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

export function matchesSecurityGroupSearch(group: OsSecurityGroup, keyword: string): boolean {
  return matchesByFields(keyword, [group.name])
}
