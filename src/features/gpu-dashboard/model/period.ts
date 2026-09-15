import type { AppliedRange, FilterOption, PeriodPreset } from '../types/dashboard'

/**
 * 기간 프리셋 → `from/to` 변환 (query contract §3).
 *
 * GPU-DASHBOARD-API-UI-DIFF-006: Figma 기간 드롭다운(프리셋, 미선택 가능) ↔ `/trends` `from/to` 필수 →
 *   기간은 항상 값을 가지며 기본 "최근 1시간"이 선택된 상태로 시작한다(Clarify 2026-09-15).
 *   실측 2026-09-15: `from/to` 누락 시 403 빈 body(권한 오류와 구분 불가) → 항상 전송.
 *   시간대는 UTC `Z`(실측: `Z`·`+00:00` 모두 200).
 */
export const DEFAULT_PERIOD: PeriodPreset = '1h'

const PERIOD_MS: Record<PeriodPreset, number> = {
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
}

/** 라벨은 Phase 1 fixture와 동일 */
export const PERIOD_OPTIONS: FilterOption[] = [
  { value: '1h', label: '최근 1시간' },
  { value: '6h', label: '최근 6시간' },
  { value: '24h', label: '최근 24시간' },
  { value: '7d', label: '최근 7일' },
]

export function isPeriodPreset(value: string | null | undefined): value is PeriodPreset {
  return value !== null && value !== undefined && value in PERIOD_MS
}

/** `to = now`, `from = now − preset`. 새로고침 시점에 1회 호출해 상태로 고정한다. */
export function toRange(now: Date, preset: PeriodPreset): AppliedRange {
  return {
    from: new Date(now.getTime() - PERIOD_MS[preset]).toISOString(),
    to: now.toISOString(),
  }
}
