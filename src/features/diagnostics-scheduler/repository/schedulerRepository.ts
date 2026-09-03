import type { Scheduler, SchedulerDraft, SchedulerRun } from '../types/scheduler'

/**
 * 스케줄러 데이터 접근 경계 (specs/017 FR-031, data-model §7).
 * 컴포넌트는 이 interface 뒤의 구현(현재 fixture)만 사용한다 —
 * API 연동 시 각 페이지의 단일 주입 지점 한 줄만 교체한다.
 */
export interface SchedulerRepository {
  list(): Scheduler[]
  get(id: string): Scheduler | undefined
  create(draft: SchedulerDraft): Scheduler
  update(id: string, draft: SchedulerDraft): Scheduler | undefined
  remove(id: string): void
  /**
   * 즉시 실행 시뮬레이션 — 실제 작업 없이 결정적 이력 1건을 추가하고
   * 스케줄러 처리 상태·시작/종료 시간을 이력과 일치시킨다(FR-026/027).
   */
  runNow(id: string): SchedulerRun | undefined
  listRuns(schedulerId: string): SchedulerRun[]
  subscribe(listener: () => void): () => void
}
