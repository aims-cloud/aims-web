import type {
  CronPreview,
  ResourceTypeOption,
  Scheduler,
  SchedulerDraft,
  SchedulerPage,
  SchedulerRun,
  SchedulerStatus,
} from '../types/scheduler'
import type { CronPreviewResponse, PageResponse, ScheduleRequest, ScheduleResponse, ScheduleRunResponse } from './schedulerApi'

/**
 * 서버 DTO → ViewModel (specs/017 contracts/api-query-contract.md §4).
 * SCHEDULER-API-UI-DIFF-002: `id`(PK) → `id`, `scheduleId`(업무 키) → `scheduleKey`. 이력은 `scheduleKey`가 화면 스케줄 ID.
 * SCHEDULER-API-UI-DIFF-003: 일시 UTC ISO → 로컬 `YYYY-MM-DD HH:mm:ss`, 생성자/수정자 = `이름 (email)`(이름 없으면 email).
 * SCHEDULER-API-UI-DIFF-004: 상태 null → Pending, 알 수 없는 값 → Unknown + 원문(Completed 위장 금지).
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`스케줄러 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

function requireId(value: unknown, field: string): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new MappingError(field, '정수 아님')
  return String(value)
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value === '') throw new MappingError(field, '문자열 아님')
  return value
}

function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') throw new MappingError(field, 'boolean 아님')
  return value
}

function nullableText(value: unknown, field: string): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

function nullableNumber(value: unknown, field: string): number | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new MappingError(field, '숫자 아님')
  return value
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** ISO-8601(UTC) → 브라우저 로컬 `YYYY-MM-DD HH:mm:ss`. 파싱 불가 원문, 없음 null (005~007 규칙) */
export function formatServerDateTime(value: string | null): string | null {
  if (value === null) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** SCHEDULER-API-UI-DIFF-003: description "화면은 이름(email)로 조합해 표시. 사용자 원장에 없으면 null" */
export function formatActor(name: string | null, email: string | null): string {
  if (email === null) return name ?? ''
  return name === null ? email : `${name} (${email})`
}

export function toStatus(raw: string | null): SchedulerStatus {
  if (raw === null) return 'Pending'
  switch (raw.toUpperCase()) {
    case 'COMPLETED':
      return 'Completed'
    case 'RUNNING':
      return 'Running'
    case 'FAILED':
      return 'Failed'
    default:
      return 'Unknown'
  }
}

export function mapSchedule(r: ScheduleResponse | undefined, field = 'schedule'): Scheduler {
  if (typeof r !== 'object' || r === null) throw new MappingError(field, '객체 아님')
  const statusRaw = nullableText(r.lastRunStatus, `${field}.lastRunStatus`)
  return {
    id: requireId(r.id, `${field}.id`),
    scheduleKey: requireString(r.scheduleId, `${field}.scheduleId`),
    name: requireString(r.name, `${field}.name`),
    resourceType: nullableText(r.resourceType, `${field}.resourceType`),
    cronExpression: requireString(r.cronExpression, `${field}.cronExpression`),
    description: nullableText(r.description, `${field}.description`) ?? '',
    autoRun: requireBoolean(r.autoRun, `${field}.autoRun`),
    enabled: requireBoolean(r.enabled, `${field}.enabled`),
    status: toStatus(statusRaw),
    statusRaw: statusRaw ?? '',
    lastRunStartedAt: formatServerDateTime(nullableText(r.lastRunAt, `${field}.lastRunAt`)),
    lastRunEndedAt: formatServerDateTime(nullableText(r.lastRunFinishedAt, `${field}.lastRunFinishedAt`)),
    lastRunMessage: nullableText(r.lastRunMessage, `${field}.lastRunMessage`),
    nextRunAt: formatServerDateTime(nullableText(r.nextRunAt, `${field}.nextRunAt`)),
    createdBy: formatActor(nullableText(r.createdByName, `${field}.createdByName`), nullableText(r.createdBy, `${field}.createdBy`)),
    createdAt: formatServerDateTime(nullableText(r.createdAt, `${field}.createdAt`)) ?? '',
    updatedBy: formatActor(nullableText(r.updatedByName, `${field}.updatedByName`), nullableText(r.updatedBy, `${field}.updatedBy`)),
    updatedAt: formatServerDateTime(nullableText(r.updatedAt, `${field}.updatedAt`)) ?? '',
  }
}

function mapPage<TRaw, TView>(
  raw: PageResponse<TRaw> | undefined,
  fallback: { page: number; size: number },
  mapItem: (item: TRaw, field: string) => TView,
  field: string,
): SchedulerPage<TView> {
  if (typeof raw !== 'object' || raw === null) throw new MappingError(field, '객체 아님')
  if (!Array.isArray(raw.items)) throw new MappingError(`${field}.items`, '배열 아님')
  const items = raw.items.map((item, i) => mapItem(item, `${field}.items[${i}]`))
  const totalElements = nullableNumber(raw.totalElements, `${field}.totalElements`) ?? items.length
  const size = nullableNumber(raw.size, `${field}.size`) ?? fallback.size
  return {
    items,
    page: nullableNumber(raw.page, `${field}.page`) ?? fallback.page,
    size,
    totalElements,
    totalPages: nullableNumber(raw.totalPages, `${field}.totalPages`) ?? (size > 0 ? Math.ceil(totalElements / size) : 0),
  }
}

export function mapSchedulePage(raw: PageResponse<ScheduleResponse> | undefined, fallback: { page: number; size: number }) {
  return mapPage(raw, fallback, mapSchedule, 'schedules')
}

export function mapRun(r: ScheduleRunResponse | undefined, field = 'run'): SchedulerRun {
  if (typeof r !== 'object' || r === null) throw new MappingError(field, '객체 아님')
  const statusRaw = nullableText(r.status, `${field}.status`) ?? ''
  return {
    id: requireId(r.runId, `${field}.runId`),
    schedulerId: requireId(r.scheduleId, `${field}.scheduleId`),
    scheduleKey: nullableText(r.scheduleKey, `${field}.scheduleKey`) ?? '',
    startedAt: formatServerDateTime(nullableText(r.startedAt, `${field}.startedAt`)) ?? '',
    endedAt: formatServerDateTime(nullableText(r.finishedAt, `${field}.finishedAt`)),
    status: statusRaw === '' ? 'Unknown' : toStatus(statusRaw),
    statusRaw,
    message: nullableText(r.message, `${field}.message`),
    triggerType: nullableText(r.triggerType, `${field}.triggerType`) ?? '',
    triggeredBy: nullableText(r.triggeredBy, `${field}.triggeredBy`) ?? '',
    targetCount: nullableNumber(r.targetCount, `${field}.targetCount`),
    successCount: nullableNumber(r.successCount, `${field}.successCount`),
    failedCount: nullableNumber(r.failedCount, `${field}.failedCount`),
  }
}

export function mapRunPage(raw: PageResponse<ScheduleRunResponse> | undefined, fallback: { page: number; size: number }) {
  return mapPage(raw, fallback, mapRun, 'runs')
}

/** SCHEDULER-API-UI-DIFF-013: 미리보기는 서버 `localTime`(해석 시간대)을 그대로 보존 — 브라우저 시간대로 재계산하지 않음 */
export function mapCronPreview(r: CronPreviewResponse | undefined): CronPreview {
  if (typeof r !== 'object' || r === null) throw new MappingError('cronPreview', '객체 아님')
  const runs = Array.isArray(r.nextRuns) ? r.nextRuns : []
  return {
    cronExpression: nullableText(r.cronExpression, 'cronPreview.cronExpression') ?? '',
    timezone: nullableText(r.timezone, 'cronPreview.timezone') ?? '',
    nextRuns: runs.map((n, i) => ({
      at: nullableText(n?.at, `cronPreview.nextRuns[${i}].at`) ?? '',
      localTime: nullableText(n?.localTime, `cronPreview.nextRuns[${i}].localTime`) ?? '',
      dayOfWeek: nullableText(n?.dayOfWeek, `cronPreview.nextRuns[${i}].dayOfWeek`) ?? '',
    })),
  }
}

/** SCHEDULER-API-UI-DIFF-010: `ApiResponseObject` — 실측 `[{code,label}]`을 런타임 검증 */
export function mapResourceTypes(raw: unknown): ResourceTypeOption[] {
  if (!Array.isArray(raw)) throw new MappingError('resourceTypes', '배열 아님')
  return raw.map((item, i) => {
    if (typeof item !== 'object' || item === null) throw new MappingError(`resourceTypes[${i}]`, '객체 아님')
    const record = item as Record<string, unknown>
    const code = requireString(record.code, `resourceTypes[${i}].code`)
    return { code, label: nullableText(record.label, `resourceTypes[${i}].label`) ?? code }
  })
}

/**
 * 폼 → ScheduleRequest.
 * SCHEDULER-API-UI-DIFF-011: autoRun·enabled 항상 명시 전송. SCHEDULER-API-UI-DIFF-012: edit은 scheduleId 생략(불변).
 * SCHEDULER-API-UI-DIFF-015: 엔진·정책·전력·온도·배치 순서 미포함 → 편집 시 기존 값 유지.
 * SCHEDULER-API-UI-DIFF-013: cron은 trim만 — 구문·간격·중복 검증은 서버.
 */
export function toScheduleRequest(draft: SchedulerDraft, mode: 'create' | 'edit'): ScheduleRequest {
  const body: ScheduleRequest = {
    name: draft.name.trim(),
    cronExpression: draft.cronExpression.trim(),
    autoRun: draft.autoRun,
    enabled: draft.enabled,
    description: draft.description.trim(),
  }
  if (draft.resourceType !== '') body.resourceType = draft.resourceType
  if (mode === 'create') body.scheduleId = draft.scheduleKey.trim()
  return body
}
