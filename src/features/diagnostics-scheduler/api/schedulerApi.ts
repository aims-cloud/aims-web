import { apiClient, type QueryParams } from '../../../shared/api'
import type { RunsListQuery, SchedulerListQuery } from '../types/scheduler'

/**
 * 스케줄러 API (태그 `스케줄러 (스케줄)`, specs/017-diagnostics-scheduler/contracts/api-contract.md).
 *
 * SCHEDULER-API-UI-DIFF-001: Phase 1 fixture repository ↔ getSchedules/createSchedule/deleteSchedules/getSchedule/updateSchedule/runNow/
 *   validateCron/getRuns/getResourceTypes → 실서버 조회·변경. fixture fallback 없음.
 * SCHEDULER-API-UI-DIFF-016: `runNow`는 **동기** — 지금 한 번 실행하고 완료된 실행 이력을 돌려준다(접수 응답 아님). 사용 여부 꺼짐·실행 중 409.
 * SCHEDULER-API-UI-DIFF-020: 실행 상세(`/runs/{runId}`)는 Figma 화면이 없어 연동하지 않는다.
 * SCHEDULER-API-UI-DIFF-024: `/scheduler/workloads*`(워크로드 1회성 배치·scheduleWorkload)·`/policies*`·`/engines`·`/history*`·`/dispatches*`·
 *   `/optimization/*`는 다른 자원 — 사용 금지. 즉시 실행을 `scheduleWorkload`로 혼용하지 않는다.
 */
const BASE = '/api/v1/scheduler/schedules'

/** ScheduleRequest — 생성·편집 공용. required(생성): scheduleId, name, cronExpression */
export interface ScheduleRequest {
  /** 생성 필수. 편집은 생략(불변 — 보내면 기존과 같아야, 다르면 400) */
  scheduleId?: string
  name: string
  resourceType?: string
  cronExpression: string
  autoRun: boolean
  enabled: boolean
  description: string
  // SCHEDULER-API-UI-DIFF-015: engine·policyId·maxPowerBudgetWatts·maxTemperatureCelsius·placementOrder는 Figma 폼에 없어 보내지 않는다
  //   (편집에서 생략하면 서버가 기존 값 유지 — 유실 없음).
}

/** ScheduleResponse — 목록 항목 = 상세 = 생성/편집 응답 (전 필드 optional) */
export interface ScheduleResponse {
  id?: number
  scheduleId?: string
  name?: string
  resourceType?: string | null
  cronExpression?: string
  autoRun?: boolean
  enabled?: boolean
  description?: string | null
  engine?: string | null
  policyId?: number | null
  maxPowerBudgetWatts?: number | null
  maxTemperatureCelsius?: number | null
  placementOrder?: string
  lastRunStatus?: string | null
  lastRunAt?: string | null
  lastRunFinishedAt?: string | null
  lastRunMessage?: string | null
  nextRunAt?: string | null
  createdBy?: string
  createdByName?: string | null
  createdAt?: string
  updatedBy?: string
  updatedByName?: string | null
  updatedAt?: string
}

/** ScheduleRunResponse — getRuns 항목 = runNow 응답 */
export interface ScheduleRunResponse {
  runId?: number
  scheduleId?: number
  scheduleKey?: string
  triggerType?: string
  status?: string
  startedAt?: string
  finishedAt?: string | null
  message?: string | null
  targetCount?: number
  successCount?: number
  failedCount?: number
  truncated?: boolean
  engineId?: string | null
  policyName?: string | null
  triggeredBy?: string
}

export interface CronPreviewResponse {
  cronExpression?: string
  timezone?: string
  nextRuns?: { at?: string; localTime?: string; dayOfWeek?: string }[]
}

export interface PageResponse<T> {
  items?: T[]
  page?: number
  size?: number
  totalElements?: number
  totalPages?: number
}

/** SCHEDULER-API-UI-DIFF-005: 목록 — keyword·page·size·sort 전부 서버 파라미터 */
export function fetchSchedules(query: SchedulerListQuery, signal?: AbortSignal) {
  const params: QueryParams = { page: query.page, size: query.size, sort: query.sort }
  if (query.keyword !== undefined) params.keyword = query.keyword
  return apiClient.get<PageResponse<ScheduleResponse>>(BASE, { params, signal })
}

export function fetchSchedule(id: string, signal?: AbortSignal) {
  return apiClient.get<ScheduleResponse>(`${BASE}/${encodeURIComponent(id)}`, { signal })
}

/** SCHEDULER-API-UI-DIFF-014: 생성 — 스케줄 ID 중복 409, 실행 주기 잘못 400 */
export function createSchedule(body: ScheduleRequest) {
  return apiClient.post<ScheduleResponse>(BASE, { body })
}

/** SCHEDULER-API-UI-DIFF-012: 편집 — scheduleId 생략(불변). 비운 필드는 기존 값 유지 */
export function updateSchedule(id: string, body: ScheduleRequest) {
  return apiClient.put<ScheduleResponse>(`${BASE}/${encodeURIComponent(id)}`, { body })
}

/**
 * SCHEDULER-API-UI-DIFF-018: 삭제 — `ids` 콤마 구분 다중. 실행 중 포함 시 409 전체 거부, 없는 ID 무시, **실행 이력 함께 삭제**.
 *   실행 취소·강제 종료를 위한 다른 호출은 하지 않는다.
 */
export function deleteSchedules(ids: string[]) {
  return apiClient.delete<unknown>(BASE, { params: { ids: ids.join(',') } })
}

/** SCHEDULER-API-UI-DIFF-016: 즉시 실행(동기 완료). 호출부는 자동 재시도 없이 1회만 요청한다 */
export function runScheduleNow(id: string) {
  return apiClient.post<ScheduleRunResponse>(`${BASE}/${encodeURIComponent(id)}/run`)
}

/** SCHEDULER-API-UI-DIFF-013: 실행 주기 검증 — Quartz 6필드, KST 해석, 다음 5회 미리보기. 상태 변경 없음 */
export function validateCron(cronExpression: string) {
  return apiClient.post<CronPreviewResponse>(`${BASE}/cron/validate`, { body: { cronExpression } })
}

/** SCHEDULER-API-UI-DIFF-019: 실행 이력 — 서버 페이지·정렬만(검색 파라미터 없음) */
export function fetchScheduleRuns(id: string, query: RunsListQuery, signal?: AbortSignal) {
  return apiClient.get<PageResponse<ScheduleRunResponse>>(`${BASE}/${encodeURIComponent(id)}/runs`, {
    params: { page: query.page, size: query.size, sort: query.sort },
    signal,
  })
}

/** SCHEDULER-API-UI-DIFF-010: 리소스 종류 선택지 — 스키마는 ApiResponseObject라 mapper가 런타임 검증한다 */
export function fetchResourceTypes(signal?: AbortSignal) {
  return apiClient.get<unknown>('/api/v1/scheduler/workloads/resource-types', { signal })
}
