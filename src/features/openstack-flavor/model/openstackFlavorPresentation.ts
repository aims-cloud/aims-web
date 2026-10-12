/**
 * 표시 포맷·고정 문구 (specs/029 research R-08, contracts/ui-contract.md §6).
 * 목록 셀과 상세 항목 빌더가 같은 함수를 호출해 FR-031(값·표기 동일)을 보장한다.
 */

/** MB 정수 → 1024 배수면 "N GB", 아니면 "N MB" (R-08) */
export function formatMemory(memoryMb: number): string {
  return memoryMb % 1024 === 0 ? `${memoryMb / 1024} GB` : `${memoryMb} MB`
}

/** 0도 "0 GB" (FR-013) */
export function gb(value: number): string {
  return `${value} GB`
}

export function yesNo(value: boolean): string {
  return value ? '예' : '아니오'
}

export function textOrDash(value: string | null | undefined): string {
  return value === null || value === undefined || value === '' ? '-' : value
}

/** 결과 화면이 Figma에 없는 동작 버튼의 title (FR-018, R-06) */
export const DISABLED_TITLE_UNDEFINED = '후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다.'

export const SELECT_HINT_MESSAGE = '사양을 선택하면 상세 정보가 표시됩니다.'
export const EMPTY_LIST_MESSAGE = '데이터가 존재하지 않습니다.'
export const EMPTY_SEARCH_MESSAGE = '검색 결과가 없습니다.'
/** 검색어 유무와 무관하게 사용 — 데이터가 있는 듯 오해를 주지 않기 위해(R-04) */
export const EMPTY_HISTORY_MESSAGE = '행위 이력이 없습니다.'
export const FLAVOR_NOT_FOUND_MESSAGE = '존재하지 않는 사양입니다.'
export const SEARCH_PLACEHOLDER = '검색어를 입력해주세요.'
