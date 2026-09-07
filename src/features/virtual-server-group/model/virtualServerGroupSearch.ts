import type { VirtualServer, VirtualServerGroup } from '../types/virtualServerGroup'

function includesKeyword(text: string, keyword: string): boolean {
  const trimmed = keyword.trim()
  if (trimmed === '') return true
  return text.toLowerCase().includes(trimmed.toLowerCase())
}

/** 목록 검색 — 가상서버 그룹명 부분 일치, 대소문자 무시(FR-012). 검색 대상 확대는 spec Q5. */
export function matchesGroupSearch(group: VirtualServerGroup, keyword: string): boolean {
  return includesKeyword(group.name, keyword)
}

/** 상세 표·선택 모달 검색 — 가상서버명 부분 일치 */
export function matchesVirtualServerSearch(server: VirtualServer, keyword: string): boolean {
  return includesKeyword(server.name, keyword)
}
