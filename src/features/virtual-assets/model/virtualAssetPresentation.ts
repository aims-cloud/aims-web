import type { BadgeProps } from '@innogrid/ui'

/**
 * 표시 규칙 (specs/021-virtual-assets data-model.md §P2-3).
 * VIRTUAL-ASSET-API-UI-DIFF-005: 값 없음(null)은 '-'. 가짜 값을 만들지 않는다.
 * VIRTUAL-ASSET-API-UI-DIFF-018: 라벨·색은 provider와 무관한 값 기반 매핑 — provider 확장 시 매핑표만 늘린다.
 */

/** null·공백 → '-' */
export function displayText(value: string | null): string {
  if (value === null) return '-'
  const trimmed = value.trim()
  return trimmed === '' ? '-' : trimmed
}

/** null → '-', 0 → '0' (0을 '-'로 바꾸지 않는다). */
export function displayNumber(value: number | null): string {
  return value === null ? '-' : String(value)
}

/** null(미지원)·[](값 없음) → '-', 그 외 쉼표 결합(FR-017). */
export function displayList(value: string[] | null): string {
  if (value === null || value.length === 0) return '-'
  return value.join(', ')
}

/** VIRTUAL-ASSET-API-UI-DIFF-003: provider 코드 → 화면 라벨. 필터·비교는 코드로, 표시만 라벨로. 매핑 없으면 원값. */
export const PROVIDER_LABELS: Record<string, string> = {
  openstack: 'OpenStack',
}

export function providerLabel(code: string | null): string {
  if (code === null || code.trim() === '') return '-'
  return PROVIDER_LABELS[code.toLowerCase()] ?? code
}

/**
 * VIRTUAL-ASSET-API-UI-DIFF-011: OpenStack Nova 상태 원값(대문자 비교) → Badge 색. Swagger에 enum이 없어 열거를 고정하지 않으며,
 *   매핑에 없는 값·null은 중립색 + 원값 라벨 — 미지 상태를 정상(녹색)으로 취급하지 않는다. 실측: ACTIVE·PAUSED·SHUTOFF.
 */
export const VM_STATUS_TONES: Record<string, BadgeProps['color']> = {
  ACTIVE: 'important', // 녹색 — Figma "Active" 칩
  SHUTOFF: 'neutral',
  PAUSED: 'neutral',
  SUSPENDED: 'neutral',
  SHELVED: 'neutral',
  SHELVED_OFFLOADED: 'neutral',
  DELETED: 'neutral',
  ERROR: 'error',
  BUILD: 'normal',
  REBOOT: 'normal',
  HARD_REBOOT: 'normal',
  MIGRATING: 'normal',
  RESIZE: 'normal',
  VERIFY_RESIZE: 'normal',
  REBUILD: 'normal',
}

export function statusTone(raw: string | null): BadgeProps['color'] {
  if (raw === null) return 'neutral'
  return VM_STATUS_TONES[raw.toUpperCase()] ?? 'neutral'
}
