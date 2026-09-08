import type { BadgeProps } from '@innogrid/ui'
import type { DisplayStatus, HostState, ResourceStatus, StatusTone, VmStatus } from '../types/topology'

/**
 * 상태 원문 → 도메인 상태 → 표시(텍스트+톤) 매핑 (research R-06).
 * VM·자원(네트워크/라우터/포트)·물리노드 상태는 서로 다른 enum이므로 합치지 않는다.
 * 미지 값은 'unknown'으로 두고 원문을 병기한다 — 기본값을 ACTIVE/good으로 두지 않는다.
 */

// TOPOLOGY-API-UI-DIFF-019: VM status는 Swagger enum 미기재(실측 "ACTIVE"). 3종만 매핑, 그 외 unknown.
export function toVmStatus(raw: string | undefined): VmStatus {
  const value = raw ?? ''
  switch (value.toUpperCase()) {
    case 'ACTIVE':
      return { kind: 'active', raw: value }
    case 'SHUTOFF':
      return { kind: 'shutoff', raw: value }
    case 'PAUSED':
      return { kind: 'paused', raw: value }
    default:
      return { kind: 'unknown', raw: value }
  }
}

export function toResourceStatus(raw: string | undefined): ResourceStatus {
  const value = raw ?? ''
  switch (value.toUpperCase()) {
    case 'ACTIVE':
      return { kind: 'active', raw: value }
    case 'DOWN':
      return { kind: 'down', raw: value }
    case 'ERROR':
      return { kind: 'error', raw: value }
    default:
      return { kind: 'unknown', raw: value }
  }
}

// TOPOLOGY-API-UI-DIFF-020: 물리노드는 state("up"/"down")·status("enabled"/"disabled") 두 값(실측 소문자).
export function toHostState(state: string | undefined, status: string | undefined): HostState {
  const rawState = state ?? ''
  const rawStatus = status ?? ''
  const s = rawState.toLowerCase()
  const t = rawStatus.toLowerCase()
  return {
    state: s === 'up' ? 'up' : s === 'down' ? 'down' : 'unknown',
    status: t === 'enabled' ? 'enabled' : t === 'disabled' ? 'disabled' : 'unknown',
    rawState,
    rawStatus,
  }
}

function unknownText(raw: string): string {
  return raw === '' ? '알 수 없음' : `기타 · ${raw}`
}

export function presentVmStatus(status: VmStatus): DisplayStatus {
  switch (status.kind) {
    case 'active':
      return { text: '실행 중', tone: 'good' }
    case 'shutoff':
      return { text: '정지', tone: 'neutral' }
    case 'paused':
      return { text: '일시 정지', tone: 'warning' }
    default:
      return { text: unknownText(status.raw), tone: 'neutral' }
  }
}

export function presentResourceStatus(status: ResourceStatus): DisplayStatus {
  switch (status.kind) {
    case 'active':
      return { text: '활성', tone: 'good' }
    case 'down':
      return { text: '비활성', tone: 'neutral' }
    case 'error':
      return { text: '오류', tone: 'error' }
    default:
      return { text: unknownText(status.raw), tone: 'neutral' }
  }
}

export function presentHostState(state: HostState): DisplayStatus {
  const text = `${state.rawState || '?'} · ${state.rawStatus || '?'}`
  if (state.state === 'down') return { text, tone: 'error' }
  if (state.state === 'up' && state.status === 'enabled') return { text, tone: 'good' }
  if (state.state === 'up' && state.status === 'disabled') return { text, tone: 'warning' }
  return { text, tone: 'neutral' }
}

export function presentAvailability(available: boolean): DisplayStatus {
  return available ? { text: '가용', tone: 'good' } : { text: '비가용', tone: 'neutral' }
}

/** 관리 상태(adminStateUp) 텍스트 — undefined는 '-'(값 없음), false는 '비활성'(값). */
export function adminStateText(value: boolean | undefined): string {
  if (value === undefined) return '-'
  return value ? '활성' : '비활성'
}

// TOPOLOGY-API-UI-DIFF-017: 상세 패널 표의 상태 칩 색. 캡처 Active(녹)/Down(회), Up(녹).
export function resourceBadgeColor(status: ResourceStatus): BadgeProps['color'] {
  switch (status.kind) {
    case 'active':
      return 'important'
    case 'error':
      return 'error'
    default:
      return 'neutral'
  }
}

export function vmBadgeColor(status: VmStatus): BadgeProps['color'] {
  switch (status.kind) {
    case 'active':
      return 'important'
    case 'paused':
      return 'warning'
    default:
      return 'neutral'
  }
}

/** 상태 칩 라벨 — 원문을 그대로 보이되 빈 값은 '-'. */
export function rawStatusLabel(raw: string): string {
  return raw === '' ? '-' : raw
}

export function adminStateBadge(value: boolean | undefined): { label: string; color: BadgeProps['color'] } | null {
  if (value === undefined) return null
  return value ? { label: 'Up', color: 'important' } : { label: 'Down', color: 'neutral' }
}

/** 상태 점 색 — 프로젝트 토큰(src/index.css)만 사용. */
export const TONE_DOT_CLASS: Record<StatusTone, string> = {
  good: 'bg-status-good',
  neutral: 'bg-gray-200',
  warning: 'bg-status-warning',
  error: 'bg-red-500',
}

export const TONE_TEXT_CLASS: Record<StatusTone, string> = {
  good: 'text-status-good',
  neutral: 'text-gray-500',
  warning: 'text-status-warning',
  error: 'text-red-500',
}
