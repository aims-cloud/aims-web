import type { BadgeProps } from '@innogrid/ui'
import type { OsPowerState, OsServerStatus, OsVolumeStatus } from '../types/openstackServer'

/**
 * 표시 포맷·Badge 색·고정 문구 (specs/028 data-model.md §7, contracts/ui-contract.md §6, research R-04·R-06).
 * 색 의미는 022 `statusBadgeColor`·021 `VM_STATUS_TONES`와 같다(important=긍정, neutral=중지).
 * feature 간 import 금지라 여기서 재정의한다. 라벨은 Figma 영문 원문 그대로 쓴다.
 */

export function textOrDash(value: string | null | undefined): string {
  return value === null || value === undefined || value === '' ? '-' : value
}

export function yesNo(value: boolean): string {
  return value ? '예' : '아니오'
}

export function gb(value: number): string {
  return `${value} GB`
}

export function percent(value: number): string {
  return `${value}%`
}

export function joinOrDash(values: readonly string[]): string {
  return values.length === 0 ? '-' : values.join(', ')
}

export function serverStatusBadgeColor(status: OsServerStatus): BadgeProps['color'] {
  return status === 'Active' ? 'important' : 'neutral'
}

export function powerStateBadgeColor(state: OsPowerState): BadgeProps['color'] {
  return state === 'Running' ? 'important' : 'neutral'
}

export function volumeStatusBadgeColor(status: OsVolumeStatus): BadgeProps['color'] {
  return status === 'In Use' ? 'important' : 'neutral'
}

/** 결과 화면이 Figma에 없는 동작 버튼의 title (FR-018·042) */
export const DISABLED_TITLE_UNDEFINED = '후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다.'
/** 실제 서버 연결이 필요한 동작의 title (FR-051) */
export const DISABLED_TITLE_API = 'API 연동 단계에서 제공됩니다.'

export const EMPTY_LIST_MESSAGE = '데이터가 존재하지 않습니다.'
export const EMPTY_SEARCH_MESSAGE = '검색 결과가 없습니다.'
export const EMPTY_TAB_MESSAGE = '표시할 데이터가 없습니다.'
export const SELECT_HINT_MESSAGE = '가상서버를 선택하면 상세 정보가 표시됩니다.'
export const LOG_TAB_NOTICE = '로그 화면 정의가 확정되지 않아 이 단계에서는 제공하지 않습니다.'
export const CONSOLE_NOTICE = '연결을 클릭하면 새 창에서 콘솔이 열립니다.'
export const CONSOLE_API_NOTICE = '콘솔 연결은 API 연동 단계에서 제공됩니다.'
export const SERVER_NOT_FOUND_MESSAGE = '존재하지 않는 가상서버입니다.'
export const SEARCH_PLACEHOLDER = '검색어를 입력해주세요.'
