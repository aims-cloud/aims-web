import type { BadgeProps } from '@innogrid/ui'
import type { OsImageStatus, OsImageVisibility } from '../types/openstackImage'

/**
 * 표시 포맷·Badge 색·고정 문구 (specs/030 research R-07·R-08, contracts/ui-contract.md §6).
 * 목록 셀과 상세 항목 빌더가 같은 함수를 호출해 FR-031(값·표기 동일)을 보장한다.
 * Badge 색 의미는 028 `serverStatusBadgeColor`와 같다(important=긍정, neutral=그 외). feature 간 import 금지라 재정의.
 */

/** MB 정수 → 1024 배수면 "N GB", 아니면 "N MB" (R-08) */
export function formatSize(sizeMb: number): string {
  return sizeMb % 1024 === 0 ? `${sizeMb / 1024} GB` : `${sizeMb} MB`
}

export function visibilityLabel(visibility: OsImageVisibility): string {
  return visibility === 'public' ? '공용' : '비공용'
}

export function yesNo(value: boolean): string {
  return value ? '예' : '아니오'
}

/** Active = Figma 초록 Badge(028 Active 동일), 그 외 3종 = 중립 (clarify 확정, DIFF-006) */
export function statusBadgeColor(status: OsImageStatus): BadgeProps['color'] {
  return status === 'Active' ? 'important' : 'neutral'
}

/** 결과 화면이 Figma에 없는 동작 버튼의 title (FR-018, R-05) */
export const DISABLED_TITLE_UNDEFINED = '후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다.'

export const SELECT_HINT_MESSAGE = '이미지를 선택하면 상세 정보가 표시됩니다.'
export const EMPTY_LIST_MESSAGE = '데이터가 존재하지 않습니다.'
export const EMPTY_SEARCH_MESSAGE = '검색 결과가 없습니다.'
export const IMAGE_NOT_FOUND_MESSAGE = '존재하지 않는 이미지입니다.'
export const SEARCH_PLACEHOLDER = '검색어를 입력해주세요.'
