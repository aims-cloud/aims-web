import type { AlarmLevel } from '../types/alarm'
import type { PeriodPreset } from './options'

/**
 * 적용된 조회 조건 (specs/010-alarm-management/contracts/api-query-contract.md §1).
 * 툴바 입력(draft)과 분리된 실제 요청 조건이며 query key 전체가 된다.
 */

export type SortDirection = 'asc' | 'desc'

export interface AppliedHistoryQuery {
  level: AlarmLevel | null
  roleId: string | null
  deploymentId: string | null
  /** 'YYYY-MM-DD' 로컬 날짜 */
  from: string | null
  to: string | null
  keyword: string
  /** 1-based */
  page: number
  size: number
  /** null = API 기본 occurredAt,desc. 허용 필드 미기재로 occurredAt 만 지원(DIFF-001) */
  sort: { column: 'occurredAt'; direction: SortDirection } | null
  /** 정책 발생 이력 탭 (DIFF-017) */
  policyId: string | null
}

export interface AppliedPolicyQuery {
  roleId: string | null
  deploymentId: string | null
  keyword: string
  page: number
  size: number
  sort: { column: 'createdAt'; direction: SortDirection } | null
}

export interface AppliedResourceQuery {
  keyword: string
  page: number
  size: number
}

export const ALARM_PAGE_SIZE = 10

export function toLocalDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/**
 * ALARM-API-UI-DIFF-034 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 기간 필터의 기준 일시 미명시
 * Swagger: getHistories from/to, 목록 일시 필드는 occurredAt 하나, 기본 정렬 occurredAt,desc
 * 처리: 기준 = 발생 일시(occurredAt). 초기값 오늘~오늘(서버 기본과 일치, 011 DIFF-004 준용)
 * 제한: 시간대·종료일 포함 방식은 실측 전(alarmMapper.serializeRange)
 */
export function initialHistoryQuery(today: Date, policyId: string | null = null): AppliedHistoryQuery {
  const date = toLocalDateString(today)
  return {
    level: null,
    roleId: null,
    deploymentId: null,
    from: date,
    to: date,
    keyword: '',
    page: 1,
    size: ALARM_PAGE_SIZE,
    sort: null,
    policyId,
  }
}

/** 프리셋 → 날짜 범위. 'custom' 은 캘린더 값을 그대로 쓴다(null 반환) */
export function rangeFromPreset(preset: PeriodPreset, today: Date): { from: string; to: string } | null {
  if (preset === 'custom') return null
  const days = preset === 'today' ? 0 : preset === 'last7' ? 6 : 29
  const start = new Date(today)
  start.setDate(start.getDate() - days)
  return { from: toLocalDateString(start), to: toLocalDateString(today) }
}

/** 필터 변경 → 첫 페이지 (FR-030) */
export function withHistoryFilter(
  query: AppliedHistoryQuery,
  patch: Partial<Pick<AppliedHistoryQuery, 'level' | 'roleId' | 'deploymentId' | 'from' | 'to' | 'keyword' | 'sort'>>,
): AppliedHistoryQuery {
  return { ...query, ...patch, page: 1 }
}

export function withHistoryPage(query: AppliedHistoryQuery, page: number): AppliedHistoryQuery {
  return { ...query, page: Math.max(1, page) }
}

export function initialPolicyQuery(): AppliedPolicyQuery {
  return { roleId: null, deploymentId: null, keyword: '', page: 1, size: ALARM_PAGE_SIZE, sort: null }
}

export function withPolicyFilter(
  query: AppliedPolicyQuery,
  patch: Partial<Pick<AppliedPolicyQuery, 'roleId' | 'deploymentId' | 'keyword' | 'sort'>>,
): AppliedPolicyQuery {
  return { ...query, ...patch, page: 1 }
}

export function withPolicyPage(query: AppliedPolicyQuery, page: number): AppliedPolicyQuery {
  return { ...query, page: Math.max(1, page) }
}

export function initialResourceQuery(): AppliedResourceQuery {
  return { keyword: '', page: 1, size: ALARM_PAGE_SIZE }
}

/** 시작>종료면 무효 — 요청하지 않는다(FR-011 준용). 한쪽 null 은 허용 */
export function isValidRange(from: string | null, to: string | null): boolean {
  if (from === null || to === null) return true
  return from <= to
}
