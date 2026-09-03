/**
 * 스케줄러 도메인 타입 (specs/017-diagnostics-scheduler data-model.md).
 * 실행 주기(cronExpression)는 Quartz cron 문자열로 보관만 하고 해석하지 않는다(FR-015).
 */

export type SchedulerStatus = 'Completed' | 'Running' | 'Failed' | 'Pending'

/**
 * 즉시 실행의 결정적 결과 — 스케줄러별 fixture 고정값(FR-026, 무작위 금지).
 * 시작 시각은 실행 시점, 종료 시각은 시작 + durationSeconds로 계산한다.
 */
export interface ManualRunResult {
  status: 'Completed' | 'Failed'
  message: string | null
  durationSeconds: number
}

export interface Scheduler {
  /** 스케줄 ID — 사용자 입력 식별자, 편집 불가(FR-023) */
  id: string
  name: string
  resourceType: string
  cronExpression: string
  description: string
  autoRun: boolean
  enabled: boolean
  createdBy: string
  /** 'YYYY-MM-DD HH:mm:ss' */
  createdAt: string
  updatedBy: string
  updatedAt: string
  /** 처리 상태 — 최근 실행 결과와 일치(FR-027) */
  status: SchedulerStatus
  /** 목록 '시작 시간' — 최근 실행 시작. 실행 전이면 null → '-' */
  lastRunStartedAt: string | null
  /** 목록 '종료 시간' — Running·실행 전이면 null → '-' */
  lastRunEndedAt: string | null
  manualRunResult: ManualRunResult
}

export interface SchedulerRun {
  id: string
  schedulerId: string
  startedAt: string
  endedAt: string | null
  status: SchedulerStatus
  message: string | null
}

/** 생성/편집 폼 입력 — id는 create에서만 입력한다(edit은 표시 전용). */
export interface SchedulerDraft {
  id: string
  name: string
  resourceType: string
  cronExpression: string
  autoRun: boolean
  enabled: boolean
  description: string
}

/** 리소스 종류 — 화면 검증에 필요한 최소 fixture 옵션만(Clarifications). */
export const RESOURCE_TYPE_OPTIONS = ['VM', 'GPU', 'Storage'] as const
