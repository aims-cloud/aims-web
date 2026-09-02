import type { LogEntry } from '../types/log'

/**
 * 로그 목록 사전 필터 (Table 밖 수행 — 005 R-11b 선례).
 * 기간(생성 일시 기준·양 끝 포함)과 검색어(부분 일치·대소문자 무시)는 AND(FR-010~013).
 */

export interface LogFilter {
  /** 'YYYY-MM-DD' — null이면 미적용 */
  rangeStart: string | null
  rangeEnd: string | null
  /** 확정된 검색어 */
  keyword: string
}

export const EMPTY_LOG_FILTER: LogFilter = { rangeStart: null, rangeEnd: null, keyword: '' }

/** 시작>종료면 무효(FR-011). 한쪽만 지정은 유효(열린 범위). */
export function isValidRange(rangeStart: string | null, rangeEnd: string | null): boolean {
  if (rangeStart === null || rangeEnd === null) return true
  return rangeStart <= rangeEnd
}

export function matchesLogFilter(entry: LogEntry, filter: LogFilter): boolean {
  if (filter.rangeStart !== null && entry.createdDate < filter.rangeStart) return false
  if (filter.rangeEnd !== null && entry.createdDate > filter.rangeEnd) return false

  const keyword = filter.keyword.trim().toLowerCase()
  if (keyword === '') return true
  // 목록에 표시되는 5필드만 — userId·접속 IP 제외(FR-012, analyze F3)
  const haystack = [
    entry.userDisplayName,
    entry.screen ?? '',
    entry.action,
    entry.content,
    entry.description ?? '',
  ]
  return haystack.some((value) => value.toLowerCase().includes(keyword))
}
