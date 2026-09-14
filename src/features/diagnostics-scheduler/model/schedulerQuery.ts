import type { Sorting } from '@innogrid/ui'
import type { RunsListQuery, SchedulerListQuery } from '../types/scheduler'

/**
 * 목록·실행 이력 조회 조건 (specs/017 contracts/api-query-contract.md §2, 011 logQuery 동형).
 * SCHEDULER-API-UI-DIFF-005: 검색·정렬·페이지·전체 건수가 전부 서버 파라미터(`keyword`·`sort`·`page`·`size`) →
 *   이 객체 전체가 query key다. 서버 기본 정렬은 `createdAt,desc`, page는 1부터, size ≤ 100.
 */

export const SCHEDULE_PAGE_SIZE = 10
export const DEFAULT_LIST_SORT = 'createdAt,desc'
export const DEFAULT_RUNS_SORT = 'startedAt,desc'

export const INITIAL_LIST_QUERY: SchedulerListQuery = { page: 1, size: SCHEDULE_PAGE_SIZE, sort: DEFAULT_LIST_SORT }
export const INITIAL_RUNS_QUERY: RunsListQuery = { page: 1, size: SCHEDULE_PAGE_SIZE, sort: DEFAULT_RUNS_SORT }

/**
 * SCHEDULER-API-UI-DIFF-005: 목록 컬럼 id → 서버 정렬 필드(실측 허용 목록: autoRun, createdAt, cronExpression, description, enabled,
 *   lastRunAt, lastRunFinishedAt, lastRunStatus, name, nextRunAt, resourceType, scheduleId, updatedAt).
 */
export const SCHEDULE_SORT_FIELDS: Record<string, string> = {
  scheduleKey: 'scheduleId',
  name: 'name',
  resourceType: 'resourceType',
  cronExpression: 'cronExpression',
  description: 'description',
  autoRun: 'autoRun',
  enabled: 'enabled',
  lastRunStartedAt: 'lastRunAt',
  lastRunEndedAt: 'lastRunFinishedAt',
  status: 'lastRunStatus',
}

/**
 * SCHEDULER-API-UI-DIFF-019: 실행 이력 컬럼 id → 서버 정렬 필드. 허용 목록은 Swagger 미기재(R-8a) — 응답 필드명으로 요청하고
 *   400이면 해당 컬럼 정렬을 비활성화한다(구현 시 실측 보정).
 */
export const RUN_SORT_FIELDS: Record<string, string> = {
  scheduleKey: 'scheduleKey',
  startedAt: 'startedAt',
  endedAt: 'finishedAt',
  status: 'status',
  message: 'message',
}

/** 검색어 확정 → trim, 빈 값이면 키 제거, 첫 페이지 */
export function withKeyword(query: SchedulerListQuery, keyword: string): SchedulerListQuery {
  const trimmed = keyword.trim()
  const { keyword: _omit, ...rest } = query
  void _omit
  return trimmed === '' ? { ...rest, page: 1 } : { ...rest, keyword: trimmed, page: 1 }
}

export function withPage<T extends { page: number }>(query: T, page: number): T {
  return { ...query, page: Math.max(1, page) }
}

/** 정렬 변경 → 첫 페이지. null이면 서버 기본 정렬 */
export function withSort<T extends { page: number; sort: string }>(query: T, sort: string | null, fallback: string): T {
  return { ...query, sort: sort ?? fallback, page: 1 }
}

/** Table Sorting(첫 항목만 사용 — 서버 단일 정렬) → '{필드},{asc|desc}' */
export function toSortParam(sorting: Sorting, fields: Record<string, string>): string | null {
  const first = sorting[0]
  if (first === undefined) return null
  const field = fields[first.id]
  if (field === undefined) return null
  return `${field},${first.desc ? 'desc' : 'asc'}`
}

/** '{필드},{asc|desc}' → Table Sorting(컬럼 id로 역매핑, 매핑 없으면 빈 배열 = 표시 없음) */
export function fromSortParam(sort: string, fields: Record<string, string>): Sorting {
  const [field, direction] = sort.split(',')
  const columnId = Object.keys(fields).find((id) => fields[id] === field)
  if (columnId === undefined) return []
  return [{ id: columnId, desc: direction !== 'asc' }]
}
