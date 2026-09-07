import type { BadgeProps } from '@innogrid/ui'
import type {
  EdgeArrow,
  EdgeLineType,
  EdgeShape,
  EdgeStyle,
  VirtualServerStatus,
} from '../types/virtualServerGroup'

/** 'YYYY-MM-DD HH:mm:ss' (Figma 목록 표기, 014·017 선례) */
export function formatDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function textOrDash(value: string): string {
  return value.trim() === '' ? '-' : value
}

export const VIRTUAL_SERVER_STATUS_LABELS: Record<VirtualServerStatus, string> = {
  'powered-on': 'Powered On',
  'powered-off': 'Powered Off',
}

export function statusLabel(status: VirtualServerStatus): string {
  return VIRTUAL_SERVER_STATUS_LABELS[status]
}

/** important = 녹색(Figma 1:51354 "Powered On"), neutral = 회색 */
export function statusBadgeColor(status: VirtualServerStatus): BadgeProps['color'] {
  return status === 'powered-on' ? 'important' : 'neutral'
}

export const ENABLED_LABELS = { true: '사용', false: '미사용' } as const

export function enabledLabel(enabled: boolean): string {
  return enabled ? ENABLED_LABELS.true : ENABLED_LABELS.false
}

export function enabledBadgeColor(enabled: boolean): BadgeProps['color'] {
  return enabled ? 'important' : 'neutral'
}

export interface LabeledOption<T extends string> {
  value: T
  label: string
}

/** Edge 옵션 집합 — spec Q10 [제안] 값. 확정 시 이 상수만 바꾼다. */
export const LINE_TYPE_OPTIONS: LabeledOption<EdgeLineType>[] = [
  { value: 'solid', label: '실선' },
  { value: 'dashed', label: '파선' },
  { value: 'dotted', label: '점선' },
]

export const SHAPE_OPTIONS: LabeledOption<EdgeShape>[] = [
  { value: 'straight', label: '직선' },
  { value: 'curved', label: '곡선' },
  { value: 'orthogonal', label: '직각' },
]

export const ARROW_OPTIONS: LabeledOption<EdgeArrow>[] = [
  { value: 'forward', label: '정방향' },
  { value: 'backward', label: '역방향' },
  { value: 'both', label: '양방향' },
  { value: 'none', label: '없음' },
]

/** 가상서버 선택 모달 제목 — Figma 10:116771은 "가상서버 그룹 생성"(오기 추정). spec Q4 확정 시 교체. */
export const PICKER_MODAL_TITLE = '가상서버 추가'

export const DEFAULT_EDGE_STYLE: EdgeStyle = {
  color: '#525252',
  width: 1,
  lineType: 'solid',
  shape: 'straight',
  arrow: 'forward',
}

/** 신규 그룹 생성자 — fixture 고정값(spec Assumptions) */
export const CURRENT_USER_NAME = '관리자'
