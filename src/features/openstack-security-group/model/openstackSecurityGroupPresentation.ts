/**
 * 표시 포맷·고정 문구 (specs/031 research R-08, contracts/ui-contract.md §7·§8).
 * 목록 셀·상세 항목 빌더·규칙 표시 변환이 같은 함수를 호출해 값·표기가 어긋나지 않는다(FR-031·032·042).
 */

/** null/'' → "-" */
export function textOrDash(value: string | null | undefined): string {
  return value === null || value === undefined || value === '' ? '-' : value
}

/** null(미지정) → "전체", 그 외 대문자("TCP"·"UDP"·"ICMP") — clarify 확정, SG-DIFF-009 */
export function formatIpProtocol(protocol: string | null): string {
  return protocol === null ? '전체' : protocol.toUpperCase()
}

/** 둘 다 null → "전체"; min === max → "22"; 그 외 "80 - 443" */
export function formatPortRange(min: number | null, max: number | null): string {
  if (min === null || max === null) return '전체'
  return min === max ? `${min}` : `${min} - ${max}`
}

/** 결과 화면이 Figma에 없는 동작 버튼의 title (R-06, SC-005) */
export const DISABLED_TITLE_UNDEFINED = '후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다.'

export const SELECT_HINT_MESSAGE = '보안 그룹을 선택하면 상세 정보가 표시됩니다.'
export const EMPTY_LIST_MESSAGE = '데이터가 존재하지 않습니다.'
export const EMPTY_SEARCH_MESSAGE = '검색 결과가 없습니다.'
export const EMPTY_RULES_MESSAGE = '보안 그룹 규칙이 없습니다.'
export const EMPTY_HISTORY_MESSAGE = '행위 이력이 없습니다.'
export const SECURITY_GROUP_NOT_FOUND_MESSAGE = '존재하지 않는 보안 그룹입니다.'
export const SEARCH_PLACEHOLDER = '검색어를 입력해주세요.'
