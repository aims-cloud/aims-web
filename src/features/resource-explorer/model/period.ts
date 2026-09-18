/**
 * 기간 두 계열 (query contract §3·§11-5, FR-033·059·060).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-050 (~~DIFF-019 폐기~~): 2026-09-17 Swagger에서 노드 CPU·Memory·Network·
 *   File system(그룹·마운트) trend의 기간이 `from/to/step` → **`interval`**로 바뀌었다.
 *   `from/to/step`은 이제 **노드 GPU(그룹·장치) 2종에만** 남는다.
 *
 * 즉 자원 탐색기의 기간 모드는 두 가지뿐이며, 아래 `TrendPeriod` 유니언으로 강제한다.
 *   · `interval` — 노드·VM 전 카테고리. 버킷 간격은 서버 기본값이라 **클라이언트가 `step`을 보내지 않는다**.
 *   · `range`    — 노드 GPU 전용. `stepFor()` 고정표는 **이쪽에서만** 쓴다.
 * 옵셔널 필드를 섞지 않고 판별 유니언으로 둔 이유: 잘못된 조합(예: interval 모드에 step 동봉)이 타입을 통과하면
 * 런타임에서만 드러난다(research D-64).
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

/**
 * 기간 길이별 step 표 — ≤1h 60s / ≤6h 300s / ≤24h 900s / ≤7d 3600s / 그 외 21600s.
 * RESOURCE-EXPLORER-API-UI-DIFF-050: **노드 GPU trend 전용**으로 범위가 좁혀졌다. 다른 카테고리에 쓰지 않는다.
 */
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

/**
 * 모니터링 차트의 기간 모드 — RESOURCE-EXPLORER-API-UI-DIFF-050.
 * 새 카테고리를 추가할 때 이 유니언에서 고른다. `range`는 노드 GPU 외에 쓰지 않는다.
 */
export type TrendPeriod =
  | { mode: 'interval'; interval: IntervalPreset }
  | { mode: 'range'; from: string; to: string; step: string }

/** `mode: 'range'`(노드 GPU)에서만 기간 직접 지정(DateField)을 렌더한다 — FR-060 */
export function supportsCustomRange(period: TrendPeriod): period is Extract<TrendPeriod, { mode: 'range' }> {
  return period.mode === 'range'
}
