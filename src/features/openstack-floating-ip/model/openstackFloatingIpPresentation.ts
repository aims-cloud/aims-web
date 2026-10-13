import type { BadgeProps } from '@innogrid/ui'
import type { OsFloatingIpStatus } from '../types/openstackFloatingIp'

/**
 * 표시 포맷·Badge 색·고정 문구 (specs/032 research R-08, contracts/ui-contract.md §7).
 * 목록 셀·상세 항목 빌더가 같은 함수를 호출해 값·표기가 어긋나지 않는다(FR-031·032).
 * Badge 색 의미는 028·030과 같다(important=긍정, neutral=그 외). feature 간 import 금지라 재정의.
 */

/** null/'' → "-" (Fixed 주소·설명·이력 설명·완료 일시 공통) */
export function textOrDash(value: string | null | undefined): string {
  return value === null || value === undefined || value === '' ? '-' : value
}

/** Active = 긍정(초록, 028·030 Active 동일), Down·Error = 중립 — clarify 확정(FIP-DIFF-004) */
export function statusBadgeColor(status: OsFloatingIpStatus): BadgeProps['color'] {
  return status === 'Active' ? 'important' : 'neutral'
}

/** 결과 화면이 Figma에 없는 동작 버튼의 title (R-06, SC-005) */
export const DISABLED_TITLE_UNDEFINED = '후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다.'

export const SELECT_HINT_MESSAGE = '유동 IP를 선택하면 상세 정보가 표시됩니다.'
export const EMPTY_LIST_MESSAGE = '데이터가 존재하지 않습니다.'
export const EMPTY_SEARCH_MESSAGE = '검색 결과가 없습니다.'
export const EMPTY_HISTORY_MESSAGE = '행위 이력이 없습니다.'
export const FLOATING_IP_NOT_FOUND_MESSAGE = '존재하지 않는 유동 IP입니다.'
export const SEARCH_PLACEHOLDER = '검색어를 입력해주세요.'
