import { toFullText } from '../model/schedulerPresentation'
import type { Scheduler, SchedulerRun } from '../types/scheduler'
import type { SchedulerRepository } from '../repository/schedulerRepository'

/**
 * 세션 메모리 fixture 구현 (012/014/015 선례 — specs/017 research R-3d).
 * 변경 시 배열·객체를 교체해 새 참조를 만들고 구독자에게 알린다 —
 * useSyncExternalStore가 참조 비교로 리렌더를 결정한다.
 * 즉시 실행 결과는 스케줄러별 manualRunResult 고정값이다(FR-026 — 무작위 금지).
 */

const INITIAL_SCHEDULERS: Scheduler[] = [
  {
    id: 'sch-vm-daily-diag',
    name: 'VM 일일 예측 진단',
    resourceType: 'VM',
    cronExpression: '0 0 12 * * ?',
    description: '가상 머신 리소스 일일 예측 진단 스케줄',
    autoRun: true,
    enabled: true,
    createdBy: '관리자',
    createdAt: '2026-08-03 09:12:40',
    updatedBy: '관리자',
    updatedAt: '2026-08-21 14:05:11',
    status: 'Completed',
    lastRunStartedAt: '2026-09-02 12:00:00',
    lastRunEndedAt: '2026-09-02 12:03:27',
    manualRunResult: { status: 'Completed', message: null, durationSeconds: 47 },
  },
  {
    id: 'sch-gpu-usage-forecast',
    name: 'GPU 사용량 예측',
    resourceType: 'GPU',
    cronExpression: '0 15 10 ? * MON-FRI',
    description: 'GPU 클러스터 사용량 추세 예측',
    autoRun: true,
    enabled: true,
    createdBy: '관리자',
    createdAt: '2026-08-05 10:31:02',
    updatedBy: '운영자',
    updatedAt: '2026-08-28 16:44:53',
    status: 'Running',
    lastRunStartedAt: '2026-09-03 10:15:00',
    lastRunEndedAt: null,
    manualRunResult: { status: 'Completed', message: null, durationSeconds: 128 },
  },
  {
    id: 'sch-storage-capacity',
    name: '스토리지 용량 진단',
    resourceType: 'Storage',
    cronExpression: '0 0/30 * * * ?',
    description: '스토리지 풀 용량 임계 진단',
    autoRun: false,
    enabled: true,
    createdBy: '운영자',
    createdAt: '2026-08-10 08:02:19',
    updatedBy: '운영자',
    updatedAt: '2026-08-10 08:02:19',
    status: 'Failed',
    lastRunStartedAt: '2026-09-01 22:30:00',
    lastRunEndedAt: '2026-09-01 22:30:41',
    manualRunResult: {
      status: 'Failed',
      message: '대상 스토리지 풀 메트릭 수집 실패',
      durationSeconds: 12,
    },
  },
  {
    id: 'sch-vm-weekly-report',
    name: 'VM 주간 진단 리포트',
    resourceType: 'VM',
    cronExpression: '0 0 6 ? * 2',
    description: '',
    autoRun: false,
    enabled: false,
    createdBy: '관리자',
    createdAt: '2026-08-12 13:20:35',
    updatedBy: '관리자',
    updatedAt: '2026-08-30 09:58:07',
    status: 'Completed',
    lastRunStartedAt: '2026-08-31 06:00:00',
    lastRunEndedAt: '2026-08-31 06:11:52',
    manualRunResult: { status: 'Completed', message: null, durationSeconds: 95 },
  },
  {
    id: 'sch-gpu-anomaly',
    name: 'GPU 이상 징후 탐지',
    resourceType: 'GPU',
    cronExpression: '0 0/10 * * * ? *',
    description: 'GPU 온도·전력 이상 징후 예측 탐지',
    autoRun: true,
    enabled: false,
    createdBy: '운영자',
    createdAt: '2026-08-18 17:46:28',
    updatedBy: '관리자',
    updatedAt: '2026-09-01 11:13:44',
    status: 'Pending',
    lastRunStartedAt: null,
    lastRunEndedAt: null,
    manualRunResult: { status: 'Completed', message: null, durationSeconds: 33 },
  },
  {
    id: 'sch-storage-io-trend',
    name: '스토리지 IO 추세 분석',
    resourceType: 'Storage',
    cronExpression: '0 45 3 L * ?',
    description: '월말 스토리지 IO 추세 분석',
    autoRun: false,
    enabled: true,
    createdBy: '관리자',
    createdAt: '2026-08-25 15:09:56',
    updatedBy: '관리자',
    updatedAt: '2026-08-25 15:09:56',
    status: 'Completed',
    lastRunStartedAt: '2026-08-31 03:45:00',
    lastRunEndedAt: '2026-08-31 03:52:18',
    manualRunResult: { status: 'Completed', message: null, durationSeconds: 62 },
  },
]

const INITIAL_RUNS: SchedulerRun[] = [
  {
    id: 'run-fixture-001',
    schedulerId: 'sch-vm-daily-diag',
    startedAt: '2026-09-02 12:00:00',
    endedAt: '2026-09-02 12:03:27',
    status: 'Completed',
    message: null,
  },
  {
    id: 'run-fixture-002',
    schedulerId: 'sch-vm-daily-diag',
    startedAt: '2026-09-01 12:00:00',
    endedAt: '2026-09-01 12:02:55',
    status: 'Completed',
    message: null,
  },
  {
    id: 'run-fixture-003',
    schedulerId: 'sch-vm-daily-diag',
    startedAt: '2026-08-31 12:00:00',
    endedAt: '2026-08-31 12:00:19',
    status: 'Failed',
    message: '진단 대상 VM 응답 시간 초과',
  },
  {
    id: 'run-fixture-004',
    schedulerId: 'sch-gpu-usage-forecast',
    startedAt: '2026-09-03 10:15:00',
    endedAt: null,
    status: 'Running',
    message: null,
  },
  {
    id: 'run-fixture-005',
    schedulerId: 'sch-gpu-usage-forecast',
    startedAt: '2026-09-02 10:15:00',
    endedAt: '2026-09-02 10:17:08',
    status: 'Completed',
    message: null,
  },
  {
    id: 'run-fixture-006',
    schedulerId: 'sch-storage-capacity',
    startedAt: '2026-09-01 22:30:00',
    endedAt: '2026-09-01 22:30:41',
    status: 'Failed',
    message: '대상 스토리지 풀 메트릭 수집 실패',
  },
  {
    id: 'run-fixture-007',
    schedulerId: 'sch-storage-capacity',
    startedAt: '2026-08-30 22:30:00',
    endedAt: '2026-08-30 22:31:12',
    status: 'Completed',
    message: null,
  },
  {
    id: 'run-fixture-008',
    schedulerId: 'sch-vm-weekly-report',
    startedAt: '2026-08-31 06:00:00',
    endedAt: '2026-08-31 06:11:52',
    status: 'Completed',
    message: null,
  },
  {
    id: 'run-fixture-009',
    schedulerId: 'sch-storage-io-trend',
    startedAt: '2026-08-31 03:45:00',
    endedAt: '2026-08-31 03:52:18',
    status: 'Completed',
    message: null,
  },
  // sch-gpu-anomaly는 실행 이력 0건 — 이력 빈 상태 검증용(Edge Case)
]

let schedulers: Scheduler[] = [...INITIAL_SCHEDULERS]
let runs: SchedulerRun[] = [...INITIAL_RUNS]
const listeners = new Set<() => void>()

function emitChange() {
  listeners.forEach((listener) => listener())
}

export const fixtureSchedulerRepository: SchedulerRepository = {
  list() {
    return schedulers
  },

  get(id) {
    return schedulers.find((scheduler) => scheduler.id === id)
  },

  create(draft) {
    const now = toFullText(new Date())
    const created: Scheduler = {
      id: draft.id.trim(),
      name: draft.name.trim(),
      resourceType: draft.resourceType,
      cronExpression: draft.cronExpression.trim(),
      description: draft.description.trim(),
      autoRun: draft.autoRun,
      enabled: draft.enabled,
      createdBy: '관리자',
      createdAt: now,
      updatedBy: '관리자',
      updatedAt: now,
      // 신규 스케줄러는 실행 전 — 즉시 실행/자동 실행 시뮬레이션 전까지 Pending(data-model §5)
      status: 'Pending',
      lastRunStartedAt: null,
      lastRunEndedAt: null,
      manualRunResult: { status: 'Completed', message: null, durationSeconds: 42 },
    }
    schedulers = [created, ...schedulers]
    emitChange()
    return created
  },

  update(id, draft) {
    const existing = schedulers.find((scheduler) => scheduler.id === id)
    if (!existing) return undefined
    const updated: Scheduler = {
      ...existing,
      // 스케줄 ID는 식별자 — edit에서 변경하지 않는다(FR-023)
      name: draft.name.trim(),
      resourceType: draft.resourceType,
      cronExpression: draft.cronExpression.trim(),
      description: draft.description.trim(),
      autoRun: draft.autoRun,
      enabled: draft.enabled,
      updatedBy: '관리자',
      updatedAt: toFullText(new Date()),
    }
    schedulers = schedulers.map((scheduler) => (scheduler.id === id ? updated : scheduler))
    emitChange()
    return updated
  },

  remove(id) {
    schedulers = schedulers.filter((scheduler) => scheduler.id !== id)
    runs = runs.filter((run) => run.schedulerId !== id)
    emitChange()
  },

  runNow(id) {
    const existing = schedulers.find((scheduler) => scheduler.id === id)
    if (!existing) return undefined
    const startedDate = new Date()
    const endedDate = new Date(
      startedDate.getTime() + existing.manualRunResult.durationSeconds * 1000,
    )
    const run: SchedulerRun = {
      id: `run-${Date.now()}`,
      schedulerId: existing.id,
      startedAt: toFullText(startedDate),
      endedAt: toFullText(endedDate),
      status: existing.manualRunResult.status,
      message: existing.manualRunResult.message,
    }
    runs = [run, ...runs]
    // 처리 상태·시작/종료 시간을 추가된 이력과 일치시킨다(FR-027)
    schedulers = schedulers.map((scheduler) =>
      scheduler.id === id
        ? {
            ...scheduler,
            status: run.status,
            lastRunStartedAt: run.startedAt,
            lastRunEndedAt: run.endedAt,
          }
        : scheduler,
    )
    emitChange()
    return run
  },

  listRuns(schedulerId) {
    return runs.filter((run) => run.schedulerId === schedulerId)
  },

  subscribe(listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
