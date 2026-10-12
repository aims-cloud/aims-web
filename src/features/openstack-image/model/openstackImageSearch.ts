import type { OsImage } from '../types/openstackImage'

/**
 * 클라이언트 검색 규칙 (specs/030 FR-014, research R-03 — clarify 확정).
 * 가상서버 이미지명 단일 컬럼 부분 일치. 배포영역·상태·디스크 포맷은 검색하지 않는다.
 * 공백만인 검색어는 검색 없음으로 취급한다. 적용 시점(Enter)은 SearchInput onSearch가 담당한다.
 */
export function normalizeKeyword(keyword: string): string {
  return keyword.trim().toLowerCase()
}

export function matchesImageSearch(image: OsImage, keyword: string): boolean {
  const needle = normalizeKeyword(keyword)
  if (needle === '') return true
  return image.name.toLowerCase().includes(needle)
}
