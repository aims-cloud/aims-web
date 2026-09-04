import type { ForecastPoint } from '../types/resourceOptimization'

/**
 * 표시 변환 formatter — 예측·날짜 계산이 아니라 fixture 값의 표기/절단만 담당한다
 * (specs/018 FR-011/024, data-model §9).
 */

/** 'MM.DD' → 'MM. DD' — Slider thumb·팝업 min/max 라벨(Figma 13:122327). */
export function toMonthDayLabel(date: string): string {
  const [month, day] = date.split('.')
  return `${month}. ${day}`
}

/** 현재 사용률 표기 — '36.92%'. */
export function formatUsageRate(value: number): string {
  return `${value}%`
}

/**
 * graphRange 적용 규칙(data-model §6): 실제 구간(analysisIndex까지)은 항상 표시하고,
 * 예측 구간은 range.dates[startIndex..endIndex]에 해당하는 점만 남긴다.
 * 분석 시점 점이 forecast도 보유해 실선→점선 경계가 이어진다(§3).
 */
export function sliceForecastPoints(
  points: ForecastPoint[],
  analysisIndex: number,
  graphRange: [number, number],
  rangeDates: string[],
): ForecastPoint[] {
  const [startIndex, endIndex] = graphRange
  const visibleDates = new Set(rangeDates.slice(startIndex, endIndex + 1))
  return points.filter(
    (point, index) => index <= analysisIndex || visibleDates.has(point.category),
  )
}
