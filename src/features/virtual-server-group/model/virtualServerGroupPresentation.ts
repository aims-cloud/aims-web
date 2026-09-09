import type { BadgeProps } from '@innogrid/ui'
import type {
  EdgeArrow,
  EdgeLineType,
  EdgeShape,
  EdgeStyle,
  VirtualServerStatus,
  VirtualServerStatusKind,
} from '../types/virtualServerGroup'

/** 'YYYY-MM-DD HH:mm:ss' (Figma 목록 표기, 014·017 선례) */
export function formatDateTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function textOrDash(value: string): string {
  return value.trim() === '' ? '-' : value
}

/** VSG-API-UI-DIFF-005: 연결(IP:PORT) 컬럼 = 서버 계산 `connections[]` 표시 — 빈 배열은 '-' */
export function connectionsText(member: { connections: string[] }): string {
  return member.connections.length === 0 ? '-' : member.connections.join(', ')
}

export const VIRTUAL_SERVER_STATUS_LABELS: Record<VirtualServerStatusKind, string> = {
  'powered-on': 'Powered On',
  'powered-off': 'Powered Off',
  unknown: '알 수 없음',
}

/** VSG-API-UI-DIFF-016: 미지 상태는 "알 수 없음 · 원문"으로 표시하고 켜짐으로 취급하지 않는다 */
export function statusLabel(status: VirtualServerStatus): string {
  if (status.kind === 'unknown') {
    return status.raw === '' ? VIRTUAL_SERVER_STATUS_LABELS.unknown : `${VIRTUAL_SERVER_STATUS_LABELS.unknown} · ${status.raw}`
  }
  return VIRTUAL_SERVER_STATUS_LABELS[status.kind]
}

/** important = 녹색(Figma 1:51354 "Powered On"), neutral = 회색(꺼짐·미지) */
export function statusBadgeColor(status: VirtualServerStatus): BadgeProps['color'] {
  return status.kind === 'powered-on' ? 'important' : 'neutral'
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

/** VSG-API-UI-DIFF-009: 스타일은 API 미지원 — 모든 간선이 이 값으로 렌더된다(저장되지 않음) */
export const DEFAULT_EDGE_STYLE: EdgeStyle = {
  color: '#525252',
  width: 1,
  lineType: 'solid',
  shape: 'straight',
  arrow: 'forward',
}
