import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchResourceTypes, fetchSchedule, fetchScheduleRuns, fetchSchedules } from '../api/schedulerApi'
import { mapResourceTypes, mapRunPage, mapSchedule, mapSchedulePage } from '../api/schedulerMapper'
import { SCHEDULE_ID_PATTERN, schedulerKeys, shouldRetry } from '../api/schedulerQueries'
import type { RunsListQuery, Scheduler, SchedulerListQuery, SchedulerPage } from '../types/scheduler'

/**
 * 스케줄러 조회 훅 (specs/017 contracts/api-query-contract.md §3).
 * SCHEDULER-API-UI-DIFF-009: 자동 재조회 없음(focus·reconnect off, polling 없음 — Clarify 2026-09-14 Q1). RUNNING 상태는 새로고침·재진입으로만 갱신.
 */
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

/** SCHEDULER-API-UI-DIFF-005: 목록 — 검색·정렬·페이지 전부 서버. placeholderData 없음(011 선례) */
export function useSchedulesQuery(query: SchedulerListQuery) {
  return useQuery({
    queryKey: schedulerKeys.list(query),
    queryFn: ({ signal }) => fetchSchedules(query, signal).then((raw) => mapSchedulePage(raw, query)),
    ...COMMON,
  })
}

/**
 * SCHEDULER-API-UI-DIFF-022: 상세 = 목록 항목과 동일 스키마. 목록 캐시에 같은 id가 있으면 initialData로 즉시 표시하고 staleTime 0으로 재확인.
 * SCHEDULER-API-UI-DIFF-002: 비숫자 id는 요청하지 않는다.
 */
export function useScheduleQuery(id: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: schedulerKeys.detail(id),
    queryFn: ({ signal }) => fetchSchedule(id, signal).then((r) => mapSchedule(r)),
    enabled: SCHEDULE_ID_PATTERN.test(id),
    initialData: () => {
      const pages = queryClient.getQueriesData<SchedulerPage<Scheduler>>({ queryKey: ['schedules', 'list'] })
      for (const [, data] of pages) {
        const found = data?.items.find((item) => item.id === id)
        if (found) return found
      }
      return undefined
    },
    staleTime: 0,
    ...COMMON,
  })
}

/** SCHEDULER-API-UI-DIFF-019: 실행 이력 — 서버 페이지·정렬. 하단 패널은 탭 활성 시에만(enabled) */
export function useScheduleRunsQuery(id: string, query: RunsListQuery, enabled = true) {
  return useQuery({
    queryKey: schedulerKeys.runs(id, query),
    queryFn: ({ signal }) => fetchScheduleRuns(id, query, signal).then((raw) => mapRunPage(raw, query)),
    enabled: enabled && SCHEDULE_ID_PATTERN.test(id),
    ...COMMON,
  })
}

/** SCHEDULER-API-UI-DIFF-010: 리소스 종류 선택지(변경 드묾 → 5분 캐시) */
export function useResourceTypesQuery() {
  return useQuery({
    queryKey: schedulerKeys.resourceTypes,
    queryFn: ({ signal }) => fetchResourceTypes(signal).then(mapResourceTypes),
    staleTime: 5 * 60 * 1000,
    ...COMMON,
  })
}
