/**
 * 기간 두 계열 (query contract §3, FR-033).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-019: 모니터링 탭 기간 필터(표시만) ↔ 하위 자원 차트 `from/to/step` →
 *   프리셋(today 기본 = API 기본 "오늘 00시~현재") + DateField 직접 지정, step은 기간 길이별 고정표.
 *   요약·Top 5·모니터링 요약은 `interval` enum 6종만 받으며 임의 from/to를 지원하지 않는다(DateField 미표시).
 */

export type IntervalPreset = 'LAST_10M' | 'LAST_1H' | 'LAST_6H' | 'LAST_24H' | 'LAST_30D' | 'LAST_90D'

export const DEFAULT_INTERVAL: IntervalPreset = 'LAST_10M'

export const INTERVAL_OPTIONS: { value: IntervalPreset; label: string }[] = [
  { value: 'LAST_10M', label: '최근 10분' },
  { value: 'LAST_1H', label: '최근 1시간' },
  { value: 'LAST_6H', label: '최근 6시간' },
  { value: 'LAST_24H', label: '최근 24시간' },
  { value: 'LAST_30D', label: '최근 30일' },
  { value: 'LAST_90D', label: '최근 90일' },
]

export function isIntervalPreset(value: string | null | undefined): value is IntervalPreset {
  return INTERVAL_OPTIONS.some((option) => option.value === value)
}

export type TrendPreset = 'today' | '1h' | '6h' | '24h' | '7d' | 'custom'

export const TREND_PRESET_OPTIONS: { value: TrendPreset; label: string }[] = [
  { value: 'today', label: '오늘' },
  { value: '1h', label: '최근 1시간' },
  { value: '6h', label: '최근 6시간' },
  { value: '24h', label: '최근 24시간' },
  { value: '7d', label: '최근 7일' },
  { value: 'custom', label: '사용자 지정' },
]

export interface TrendRange {
  /** ISO 8601 UTC(`Z`) */
  from: string
  to: string
  /** 계약 `step` 문자열 (예 `300s`) */
  step: string
}

const HOUR_MS = 60 * 60 * 1000

/** 기간 길이별 step 표 — ≤1h 60s / ≤6h 300s / ≤24h 900s / ≤7d 3600s / 그 외 21600s */
export function stepFor(durationMs: number): string {
  if (durationMs <= HOUR_MS) return '60s'
  if (durationMs <= 6 * HOUR_MS) return '300s'
  if (durationMs <= 24 * HOUR_MS) return '900s'
  if (durationMs <= 7 * 24 * HOUR_MS) return '3600s'
  return '21600s'
}

function startOfToday(now: Date): Date {
  const date = new Date(now)
  date.setHours(0, 0, 0, 0)
  return date
}

/** 상대 프리셋 → from/to/step. `custom`은 호출자가 from/to를 넘긴다. 시작 ≥ 종료면 null(요청 금지). */
export function toTrendRange(now: Date, preset: TrendPreset, custom?: { from: Date; to: Date }): TrendRange | null {
  let from: Date
  let to = now
  if (preset === 'custom') {
    if (custom === undefined) return null
    from = custom.from
    to = custom.to
  } else if (preset === 'today') {
    from = startOfToday(now)
  } else {
    const hours = preset === '1h' ? 1 : preset === '6h' ? 6 : preset === '24h' ? 24 : 24 * 7
    from = new Date(now.getTime() - hours * HOUR_MS)
  }
  const durationMs = to.getTime() - from.getTime()
  if (durationMs <= 0) return null
  return { from: from.toISOString(), to: to.toISOString(), step: stepFor(durationMs) }
}

/** 축 라벨 형식 판단용 구간 길이(초) */
export function rangeSpanSeconds(range: TrendRange): number {
  return Math.max(0, (new Date(range.to).getTime() - new Date(range.from).getTime()) / 1000)
}

/** interval → 대략의 구간 길이(초) — 축 라벨 형식(HH:mm / MM.DD) 판단용 */
export function intervalSpanSeconds(interval: IntervalPreset): number {
  const table: Record<IntervalPreset, number> = {
    LAST_10M: 600,
    LAST_1H: 3600,
    LAST_6H: 6 * 3600,
    LAST_24H: 24 * 3600,
    LAST_30D: 30 * 86400,
    LAST_90D: 90 * 86400,
  }
  return table[interval]
}
