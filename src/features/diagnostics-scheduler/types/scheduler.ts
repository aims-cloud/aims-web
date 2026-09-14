/**
 * 스케줄러 도메인 타입 (specs/017-diagnostics-scheduler data-model.md §Phase 2).
 * SCHEDULER-API-UI-DIFF-001: Phase 2부터 서버 DTO(`ScheduleResponse`·`ScheduleRunResponse`)를 `api/schedulerMapper.ts`가 변환한 출력이다.
 *   fixture repository는 제거되었고 오류 시 fixture 대체는 없다.
 * 실행 주기(cronExpression)는 Quartz 6필드 문자열로 보관만 하고 브라우저에서 해석하지 않는다(FR-015·019, DIFF-013).
 */

/**
 * SCHEDULER-API-UI-DIFF-004: 서버 `lastRunStatus`/`run.status`(COMPLETED|RUNNING|FAILED, 실행 전 null) ↔ 화면 4상태.
 *   null → Pending(실행 전), 그 외 알 수 없는 값 → Unknown(원문 병기, Completed로 위장하지 않음).
 */
export type SchedulerStatus = 'Completed' | 'Running' | 'Failed' | 'Pending' | 'Unknown'

export interface Scheduler {
  /** SCHEDULER-API-UI-DIFF-002: 서버 PK(`ScheduleResponse.id`) 문자열 — 라우트 `/:schedulerId`·query key·삭제 `ids` */
  id: string
  /** SCHEDULER-API-UI-DIFF-002: 사용자가 정한 업무 키(`scheduleId`) — 화면의 "스케줄 ID", 생성 후 불변 */
  scheduleKey: string
  name: string
  /** SCHEDULER-API-UI-DIFF-010: 서버 enum(VM·GPU·NPU·CONTAINER). 저장값이 비어 있으면 null("-") — 실행 시 VM 해석이지만 화면에서 VM으로 위장하지 않음 */
  resourceType: string | null
  cronExpression: string
  description: string
  autoRun: boolean
  /** SCHEDULER-API-UI-DIFF-011: 끄면 자동 실행과 즉시 실행이 모두 막힌다(즉시 실행 409) */
  enabled: boolean
  status: SchedulerStatus
  /** 서버 `lastRunStatus` 원문(null이면 '') */
  statusRaw: string
  /** 목록 '시작 시간' = 최근 실행 시작(`lastRunAt`, UTC→로컬). 실행 전이면 null → '-' */
  lastRunStartedAt: string | null
  /** 목록 '종료 시간' = 최근 실행 종료(`lastRunFinishedAt`). 실행 중·실행 전이면 null → '-' */
  lastRunEndedAt: string | null
  /** SCHEDULER-API-UI-DIFF-021: 최근 실행 결과 메시지 — 자동 실행 대상 0건 회차는 이력 행 없이 이 메시지만 남는다 */
  lastRunMessage: string | null
  /** SCHEDULER-API-UI-DIFF-021: 다음 자동 실행 예정(UTC→로컬). autoRun·enabled가 모두 켜져 있을 때만 값 */
  nextRunAt: string | null
  /** SCHEDULER-API-UI-DIFF-003: `createdByName (createdBy)` 조합, 이름 없으면 email */
  createdBy: string
  /** 'YYYY-MM-DD HH:mm:ss' (UTC→로컬) */
  createdAt: string
  updatedBy: string
  updatedAt: string
}

export interface SchedulerRun {
  /** `runId` 문자열 */
  id: string
  /** 스케줄 PK 문자열(`ScheduleRunResponse.scheduleId`) — 내부용 */
  schedulerId: string
  /** SCHEDULER-API-UI-DIFF-002: 실행 시점의 업무 키(`scheduleKey`) — 이력 표 "스케줄 ID" 컬럼 */
  scheduleKey: string
  startedAt: string
  /** RUNNING이면 null → '-' */
  endedAt: string | null
  status: SchedulerStatus
  statusRaw: string
  message: string | null
  /** AUTO(실행 주기) | MANUAL(즉시 실행) — 현재 화면 비표시, 보존 */
  triggerType: string
  /** 즉시 실행은 사용자 email, 자동 실행은 SYSTEM — 보존 */
  triggeredBy: string
  targetCount: number | null
  successCount: number | null
  failedCount: number | null
}

/**
 * 생성/편집 폼 입력(로컬 상태).
 * SCHEDULER-API-UI-DIFF-012: `scheduleKey`는 create에서만 입력, edit은 표시 전용(요청에서 생략 — 서버 불변).
 * SCHEDULER-API-UI-DIFF-011: autoRun·enabled는 항상 명시 boolean으로 전송한다(서버 기본 enabled true에 의존하지 않음).
 */
export interface SchedulerDraft {
  scheduleKey: string
  name: string
  /** '' = 미선택(Figma 필수 표시 유지 — DIFF-010) */
  resourceType: string
  cronExpression: string
  autoRun: boolean
  enabled: boolean
  description: string
}

/** GET /scheduler/workloads/resource-types 항목(실측 `{code,label}`) */
export interface ResourceTypeOption {
  code: string
  label: string
}

/** SCHEDULER-API-UI-DIFF-013: `validateCron` 응답 — 서버 해석 시간대(Asia/Seoul)의 `localTime`을 그대로 표시한다 */
export interface CronPreview {
  cronExpression: string
  timezone: string
  nextRuns: { at: string; localTime: string; dayOfWeek: string }[]
}

/** SCHEDULER-API-UI-DIFF-005: 목록 서버 조건 = query key. sort는 '{필드},{asc|desc}' */
export interface SchedulerListQuery {
  keyword?: string
  page: number
  size: number
  sort: string
}

/** SCHEDULER-API-UI-DIFF-019: 실행 이력 서버 조건(검색 파라미터 없음) */
export interface RunsListQuery {
  page: number
  size: number
  sort: string
}

export interface SchedulerPage<T> {
  items: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}
