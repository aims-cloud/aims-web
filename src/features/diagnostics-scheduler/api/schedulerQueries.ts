import { ApiError } from '../../../shared/api'
import type { RunsListQuery, SchedulerListQuery } from '../types/scheduler'
import { MappingError } from './schedulerMapper'

/**
 * 스케줄러 query key·재시도·오류 분류 (specs/017 contracts/api-query-contract.md §2·§6).
 *
 * SCHEDULER-API-UI-DIFF-005: 검색·정렬·페이지가 전부 서버 파라미터라 목록 key에 `{keyword?, page, size, sort}` 전체를 넣는다
 *   (007과 달리 정렬·페이지가 서버 계약에 있음). 실행 이력도 `{page,size,sort}`를 key에 넣는다(DIFF-019).
 * SCHEDULER-API-UI-DIFF-020: 개별 실행 상세(`/runs/{runId}`)는 key를 두지 않는다(범위 외).
 */
export const schedulerKeys = {
  all: ['schedules'] as const,
  list: (query: SchedulerListQuery) => ['schedules', 'list', query] as const,
  detail: (id: string) => ['schedules', 'detail', id] as const,
  runs: (id: string, query: RunsListQuery) => ['schedules', 'runs', id, query] as const,
  runsAll: (id: string) => ['schedules', 'runs', id] as const,
  resourceTypes: ['schedules', 'resource-types'] as const,
}

/** SCHEDULER-API-UI-DIFF-002: 비숫자 id는 서버가 400("기대 형식: Long") → 요청 없이 미존재 처리 */
export const SCHEDULE_ID_PATTERN = /^\d+$/

const NO_RETRY = new Set([401, 403, 404])
/** 조회 전용 재시도 규칙 — mutation(특히 즉시 실행)에는 쓰지 않는다(DIFF-016) */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  if (error instanceof MappingError) return false
  return failureCount < 1
}

export type ScheduleErrorKind = 'not-found' | 'forbidden' | 'network' | 'contract' | 'server'

/** SCHEDULER-API-UI-DIFF-022·023: 404 미존재 / 403 권한 / 0 네트워크 / MappingError 계약 / 그 외 서버. 빈 목록으로 위장하지 않는다 */
export function classifyScheduleError(error: unknown): ScheduleErrorKind {
  if (error instanceof MappingError) return 'contract'
  if (error instanceof ApiError) {
    if (error.status === 404) return 'not-found'
    if (error.status === 403) return 'forbidden'
    if (error.status === 0) return 'network'
  }
  return 'server'
}

const DEFAULT_MESSAGES: Record<ScheduleErrorKind, string> = {
  'not-found': '존재하지 않는 스케줄러입니다.',
  forbidden: '권한이 없어 조회할 수 없습니다.',
  network: '네트워크 오류가 발생했습니다.',
  contract: '응답 형식을 해석할 수 없습니다.',
  server: '스케줄러를 불러오지 못했습니다.',
}

export function schedulerErrorMessage(error: unknown, fallback?: string): string {
  const kind = classifyScheduleError(error)
  if (kind === 'contract' && error instanceof MappingError) return `${DEFAULT_MESSAGES.contract} (${error.field})`
  if (kind === 'server' && error instanceof ApiError && error.status >= 400 && error.status < 500 && error.message !== '') {
    return error.message
  }
  if (kind === 'server' && fallback !== undefined) return fallback
  return DEFAULT_MESSAGES[kind]
}
