import type { UsageAnalysisPoint } from '../types/usageAmount'

/**
 * 월 범위 필터 — 순수 함수 (specs/016 R-5, FR-017~019).
 * fixture 원본을 변경하지 않고 파생 배열만 반환한다.
 */

/** Date → 'YYYY-MM' (0 채움 — 문자열 비교로 월 순서가 성립한다). */
export function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** 시작월이 종료월보다 늦으면 true — 오류 상태 표시 대상(FR-018). */
export function isInvalidRange(start: Date | null, end: Date | null): boolean {
  if (start === null || end === null) return false
  return toMonthKey(start) > toMonthKey(end)
}

/**
 * 선택 기간(양 끝 포함)으로 포인트를 필터링한다(FR-017/019).
 * month가 null인 포인트(분류형 시리즈)는 기간 필터 대상이 아니라 항상 유지한다.
 * 경계가 null이면 해당 방향은 제한하지 않는다(초기 [null, null] = 전체 기간).
 */
export function filterPointsByRange(
  points: UsageAnalysisPoint[],
  start: Date | null,
  end: Date | null,
): UsageAnalysisPoint[] {
  if (start === null && end === null) return points
  const startKey = start !== null ? toMonthKey(start) : null
  const endKey = end !== null ? toMonthKey(end) : null
  return points.filter((point) => {
    if (point.month === null) return true
    if (startKey !== null && point.month < startKey) return false
    if (endKey !== null && point.month > endKey) return false
    return true
  })
}
