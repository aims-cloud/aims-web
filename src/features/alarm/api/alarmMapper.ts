import type { AppliedHistoryQuery, AppliedPolicyQuery, AppliedResourceQuery } from '../model/alarmQuery'
import type {
  AlarmAckDetailViewModel,
  AlarmChannel,
  AlarmHistoryItemViewModel,
  AlarmLevel,
  AlarmPolicyListItemViewModel,
  AlarmPolicyViewModel,
  ChannelResultViewModel,
  DraftRecipient,
  MessageDetailViewModel,
  MetricCatalogGroupViewModel,
  OptionItem,
  OrgTreeNodeViewModel,
  PolicyDraft,
  PolicyRecipientViewModel,
  PolicyTargetViewModel,
  RecipientType,
  TransmissionEntryViewModel,
  TransmissionStatus,
} from '../types/alarm'
import type {
  AlarmAcknowledgementResponse,
  AlarmAreaCandidateResponse,
  AlarmDeliveryResponse,
  AlarmHistoryListItemResponse,
  AlarmMessageDetailResponse,
  AlarmMetricCatalogResponse,
  AlarmPolicyDetailResponse,
  AlarmPolicyListItemResponse,
  AlarmPolicyRecipientResponse,
  AlarmPolicyRequest,
  AlarmPolicyResourceResponse,
  AlarmRecipientCandidatesResponse,
  AlarmRoleCandidateResponse,
  ConditionRequest,
  HistoryListParams,
  PageResponse,
  PolicyListParams,
  ResourceListParams,
} from './alarmApi'

/**
 * DTO ↔ ViewModel 변환 (specs/010-alarm-management/contracts/api-query-contract.md §3).
 * 순수 함수. 계약에 맞지 않는 값은 위장하지 않고 MappingError 를 throw 한다(값은 담지 않음).
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`알람 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

export interface PagedResult<T> {
  items: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

// ── enum ────────────────────────────────────────────────────────

/**
 * ALARM-API-UI-DIFF-002 / ALARM-API-UI-DIFF-006 / ALARM-API-UI-DIFF-033 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 레벨 소문자 union·필터 단일 Select. 발생 상태(활성/해결)는 화면에 없음
 * Swagger: level enum INFO|WARNING|CRITICAL(필터는 배열). 발생 상태 필드 없음, 확인 상태 acknowledged boolean, 전송 결과 ChannelSummary
 * 처리: 양방향 enum 변환. 세 값(레벨·확인·전송 결과)은 독립 필드로 매핑, 미지 값은 MappingError
 * 제한: enum 확장 시 types/alarm.ts union 과 함께 갱신
 */
export function mapLevel(raw: unknown): AlarmLevel {
  if (raw === 'INFO') return 'info'
  if (raw === 'WARNING') return 'warning'
  if (raw === 'CRITICAL') return 'critical'
  throw new MappingError('level', '알 수 없는 값')
}

export function toApiLevel(level: AlarmLevel): 'INFO' | 'WARNING' | 'CRITICAL' {
  return level === 'info' ? 'INFO' : level === 'warning' ? 'WARNING' : 'CRITICAL'
}

/**
 * ALARM-API-UI-DIFF-008 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 전송 결과 칩 — 개인 단일 상태 / 조직 성공·전송중·실패 카운터 (Figma 10:24005)
 * Swagger: ChannelSummary { channel, status(개인), successCount·sendingCount·failedCount(조직) } — 한 스키마에 둘 다 optional
 * 처리: targetType 으로 분기 — INDIVIDUAL 은 status 필수(single), ORGANIZATION 은 카운트 3종 필수(counts). 누락은 0 이 아닌 오류
 * 제한: 실측 전(403) — 실제 응답에서 개인에 카운트만 오면 mapper 만 조정
 */
export function mapTransmissionStatus(raw: unknown): TransmissionStatus {
  if (raw === 'SUCCESS') return 'success'
  if (raw === 'SENDING') return 'sending'
  if (raw === 'FAILED') return 'failed'
  throw new MappingError('status', '알 수 없는 값')
}

export function mapRecipientType(raw: unknown): RecipientType {
  if (raw === 'INDIVIDUAL') return 'person'
  if (raw === 'ORGANIZATION') return 'organization'
  throw new MappingError('targetType', '알 수 없는 값')
}

export function toApiRecipientType(type: RecipientType): 'INDIVIDUAL' | 'ORGANIZATION' {
  return type === 'person' ? 'INDIVIDUAL' : 'ORGANIZATION'
}

export function mapChannel(raw: unknown): AlarmChannel {
  if (raw === 'EMAIL') return 'email'
  if (raw === 'SMS') return 'sms'
  throw new MappingError('channel', '알 수 없는 값')
}

export function toApiChannel(channel: AlarmChannel): 'EMAIL' | 'SMS' {
  return channel === 'email' ? 'EMAIL' : 'SMS'
}

// ── 공통 값 ──────────────────────────────────────────────────────

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** date-time → 브라우저 로컬 'YYYY. MM. DD HH:mm:ss' (011 DIFF-003 결정 준용) */
export function formatDateTime(raw: unknown, field: string): string {
  if (typeof raw !== 'string' || raw.length === 0) throw new MappingError(field, '문자열 아님')
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) throw new MappingError(field, '날짜 형식 아님')
  return `${date.getFullYear()}. ${pad(date.getMonth() + 1)}. ${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function optionalDateTime(raw: unknown, field: string): string {
  return raw === undefined || raw === null || raw === '' ? '-' : formatDateTime(raw, field)
}

/** undefined·null·'' → '-' (Phase 1 "-" 규칙 유지) */
export function text(value: unknown): string {
  return typeof value === 'string' && value.length > 0 ? value : '-'
}

function requiredId(raw: unknown, field: string): string {
  if (typeof raw === 'number' && Number.isSafeInteger(raw)) return String(raw)
  if (typeof raw === 'string' && /^\d+$/.test(raw)) return raw
  throw new MappingError(field, '정수 아님')
}

function optionalId(raw: unknown): string | null {
  if (raw === undefined || raw === null) return null
  return typeof raw === 'number' && Number.isSafeInteger(raw) ? String(raw) : typeof raw === 'string' ? raw : null
}

function requiredNumber(raw: unknown, field: string): number {
  if (typeof raw !== 'number' || Number.isNaN(raw)) throw new MappingError(field, '숫자 아님')
  return raw
}

function mapPage<TDto, TVm>(
  page: PageResponse<TDto>,
  fallback: { page: number; size: number },
  mapItem: (dto: TDto) => TVm,
): PagedResult<TVm> {
  if (!Array.isArray(page.items)) throw new MappingError('items', '배열 아님')
  const totalElements = typeof page.totalElements === 'number' ? page.totalElements : page.items.length
  const size = typeof page.size === 'number' && page.size > 0 ? page.size : fallback.size
  return {
    items: page.items.map(mapItem),
    page: typeof page.page === 'number' ? page.page : fallback.page,
    size,
    totalElements,
    totalPages: typeof page.totalPages === 'number' ? page.totalPages : Math.ceil(totalElements / size),
  }
}

// ── 요청 파라미터 ──────────────────────────────────────────────

/**
 * from/to 직렬화 — 임시로 'YYYY-MM-DD' 그대로 전달.
 * 포맷(date/date-time)·종료일 포함·시간대는 Swagger 미기재이며 403 으로 실측 불가(DIFF-003·034).
 * 실측 후 이 함수만 수정한다.
 */
export function serializeRange(from: string | null, to: string | null): { from?: string; to?: string } {
  return { from: from ?? undefined, to: to ?? undefined }
}

/**
 * ALARM-API-UI-DIFF-001 / ALARM-API-UI-DIFF-017 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 클라이언트 필터·정렬·페이징(Phase 1), 정책 탭 이력은 policyName 사전 필터
 * Swagger: getHistories 서버 페이징(page 1-based·size≤100·totalElements)·level[]·keyword·from/to·policyId·sort '{필드},{asc|desc}'
 * 처리: 조건 객체를 그대로 파라미터로 직렬화. 정렬은 기본 필드 occurredAt 만. 정책 이력은 policyId 파라미터
 * 제한: sort 허용 필드 미기재 → 실측 후 확장. 클라이언트 후처리 필터 없음(현재 페이지만 보유)
 *
 * DIFF-048: 탐색기 스코프가 있으면 스코프 4필드, 없으면 알람 페이지 필터(roleName·areaId, null 은 생략). 둘이 동시에 실리지 않는다
 */
function scopeOrFilterParams(query: {
  scope: AppliedHistoryQuery['scope']
  roleName: string | null
  areaId: string | null
}): Pick<HistoryListParams, 'roleName' | 'areaId' | 'resourceType' | 'resourceId'> {
  if (query.scope !== null) return { ...query.scope }
  return { roleName: query.roleName ?? undefined, areaId: query.areaId ?? undefined }
}

export function toHistoryParams(query: AppliedHistoryQuery): HistoryListParams {
  return {
    ...serializeRange(query.from, query.to),
    level: query.level === null ? undefined : [toApiLevel(query.level)],
    // RESOURCE-EXPLORER-API-UI-DIFF-017 / ALARM-API-UI-DIFF-048
    ...scopeOrFilterParams(query),
    policyId: query.policyId ?? undefined,
    keyword: query.keyword.trim() === '' ? undefined : query.keyword.trim(),
    page: query.page,
    size: query.size,
    sort: query.sort === null ? undefined : `${query.sort.column},${query.sort.direction}`,
  }
}

export function toPolicyParams(query: AppliedPolicyQuery): PolicyListParams {
  return {
    ...scopeOrFilterParams(query),
    keyword: query.keyword.trim() === '' ? undefined : query.keyword.trim(),
    page: query.page,
    size: query.size,
    sort: query.sort === null ? undefined : `${query.sort.column},${query.sort.direction}`,
  }
}

export function toResourceParams(query: AppliedResourceQuery): ResourceListParams {
  return { keyword: query.keyword.trim() === '' ? undefined : query.keyword.trim(), page: query.page, size: query.size }
}

// ── 발생 이력 ────────────────────────────────────────────────────

export function mapHistoryItem(dto: AlarmHistoryListItemResponse): AlarmHistoryItemViewModel {
  const occurredAtText = formatDateTime(dto.occurredAt, 'occurredAt')
  return {
    id: requiredId(dto.alarmId, 'alarmId'),
    occurredAt: new Date(dto.occurredAt as string),
    occurredAtText,
    level: mapLevel(dto.level),
    resourceType: text(dto.resourceType),
    resourceName: text(dto.resourceName),
    criterion: text(dto.criterion),
    observedValue: text(dto.observedValue),
    role: text(dto.roleName),
    // RESOURCE-EXPLORER-API-UI-DIFF-017: 배포영역 = areaName(없으면 areaId 원값)
    deployZone: text(dto.areaName ?? dto.areaId),
    policyId: optionalId(dto.policyId),
    policyName: text(dto.policyName),
    transmissionCount: typeof dto.deliveryCount === 'number' ? dto.deliveryCount : 0,
    ack: { status: dto.acknowledged === true ? 'acked' : 'unacked' },
    // RACK-LAYOUT-API-UI-DIFF-038: 019 운영 패널의 활성 판정용 가산 필드 — enum 밖 값은 null(추측 금지)
    status: dto.status === 'OPEN' || dto.status === 'ACKNOWLEDGED' || dto.status === 'RESOLVED' ? dto.status : null,
    inhibited: typeof dto.inhibited === 'boolean' ? dto.inhibited : null,
  }
}

export function mapHistoryPage(
  page: PageResponse<AlarmHistoryListItemResponse>,
  fallback: { page: number; size: number },
): PagedResult<AlarmHistoryItemViewModel> {
  return mapPage(page, fallback, mapHistoryItem)
}

export function mapDelivery(dto: AlarmDeliveryResponse): TransmissionEntryViewModel {
  const targetType = mapRecipientType(dto.targetType)
  const channels = Array.isArray(dto.channels) ? dto.channels : []
  const results: ChannelResultViewModel[] = channels.map((summary) => {
    const channel = mapChannel(summary.channel)
    if (targetType === 'person') {
      return { kind: 'single', channel, status: mapTransmissionStatus(summary.status) }
    }
    return {
      kind: 'counts',
      channel,
      success: requiredNumber(summary.successCount, 'successCount'),
      sending: requiredNumber(summary.sendingCount, 'sendingCount'),
      failed: requiredNumber(summary.failedCount, 'failedCount'),
    }
  })
  return {
    id: requiredId(dto.deliveryId, 'deliveryId'),
    targetName: text(dto.targetName),
    targetType,
    results,
    messageChannels: results.map((result) => result.channel),
  }
}

/**
 * ALARM-API-UI-DIFF-009 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 메시지 제목 헤더 + 본문 줄, 전송 대상 표(이름·ID·주소·결과·일시·실패 사유), 조직 요약
 * Swagger: messageBody 1개, recipients { targetType, targetId } 만, totalRecipientCount + resultSummary
 * 처리: 제목 없이 messageBody 를 줄바꿈 분할, 조직(ORGANIZATION)만 요약, recipients 는 제공 필드만 매핑
 * 제한: 수신 주소·전송 결과·실패 사유·전송 일시는 스키마 부재(description 과 모순) — 백엔드 확인 전 렌더하지 않음
 */
export function mapMessageDetail(dto: AlarmMessageDetailResponse): MessageDetailViewModel {
  const targetType = mapRecipientType(dto.targetType)
  const body = typeof dto.messageBody === 'string' ? dto.messageBody : ''
  const recipients = Array.isArray(dto.recipients) ? dto.recipients : []
  return {
    policyName: text(dto.policyName),
    resourceName: text(dto.resourceName),
    channel: mapChannel(dto.channel),
    targetName: text(dto.targetName),
    targetType,
    orgSummary:
      targetType === 'organization'
        ? {
            totalRecipients: typeof dto.totalRecipientCount === 'number' ? dto.totalRecipientCount : recipients.length,
            successCount: requiredNumber(dto.resultSummary?.successCount, 'resultSummary.successCount'),
            failedCount: requiredNumber(dto.resultSummary?.failedCount, 'resultSummary.failedCount'),
          }
        : null,
    bodyLines: body.split('\n'),
    recipients: recipients.map((recipient, index) => ({
      id: typeof recipient.targetId === 'string' && recipient.targetId.length > 0 ? recipient.targetId : `recipient-${index}`,
      targetType: mapRecipientType(recipient.targetType),
    })),
  }
}

export function mapAcknowledgement(dto: AlarmAcknowledgementResponse): AlarmAckDetailViewModel {
  return {
    occurredAtText: optionalDateTime(dto.occurredAt, 'occurredAt'),
    level: mapLevel(dto.level),
    resourceType: text(dto.resourceType),
    resourceName: text(dto.resourceName),
    criterion: text(dto.criterion),
    observedValue: text(dto.observedValue),
    ackedAtText: optionalDateTime(dto.acknowledgedAt, 'acknowledgedAt'),
    ackedBy: text(dto.acknowledgedBy),
    note: text(dto.content),
  }
}

// ── 정책 ────────────────────────────────────────────────────────

/**
 * ALARM-API-UI-DIFF-013 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 정책 목록 8컬럼(알림 방식 포함, Figma 10:31004)
 * Swagger: getPolicies 항목에 channels·updatedAt·description 없음(상세에만)
 * 처리: 목록 전용 ViewModel(7컬럼). 알림 방식은 하단 패널 상세 KV 에서만 표시("-" 로 채우지 않음)
 * 제한: 목록 API 가 channels 를 추가하면 컬럼 복원
 */
export function mapPolicyListItem(dto: AlarmPolicyListItemResponse): AlarmPolicyListItemViewModel {
  return {
    id: requiredId(dto.policyId, 'policyId'),
    name: text(dto.policyName),
    role: text(dto.roleName),
    // RESOURCE-EXPLORER-API-UI-DIFF-017: 목록은 areaId만 제공(표시명 없음) → 원값
    deployZone: text(dto.areaId),
    resourceType: text(dto.resourceType),
    criterion: text(dto.criterion),
    level: mapLevel(dto.level),
    creator: text(dto.createdBy),
    createdAtText: optionalDateTime(dto.createdAt, 'createdAt'),
  }
}

export function mapPolicyPage(
  page: PageResponse<AlarmPolicyListItemResponse>,
  fallback: { page: number; size: number },
): PagedResult<AlarmPolicyListItemViewModel> {
  return mapPage(page, fallback, mapPolicyListItem)
}

/**
 * ALARM-API-UI-DIFF-014 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 상세 KV '알림 방식' = 'Email + SMS' 문자열, 조건 지속 시간 항목 없음
 * Swagger: AlarmPolicyDetailResponse channels enum[], durationSeconds, targetScope, alarmType
 * 처리: channels → 'Email + SMS'(EMAIL, SMS 순). durationSeconds·alarmType·targetScope 는 편집 보존용으로 보관
 * 제한: 조건 구조(metricType 등) 없음 — criterion 문자열만(DIFF-025)
 */
export function mapPolicyDetail(dto: AlarmPolicyDetailResponse): AlarmPolicyViewModel {
  const channels = (Array.isArray(dto.channels) ? dto.channels : []).map(mapChannel)
  const alarmType = dto.alarmType === 'LOG' ? 'LOG' : dto.alarmType === 'METRIC' ? 'METRIC' : null
  if (alarmType === null) throw new MappingError('alarmType', '알 수 없는 값')
  const targetScope = dto.targetScope === 'INDIVIDUAL' ? 'individual' : dto.targetScope === 'ALL' ? 'all' : null
  if (targetScope === null) throw new MappingError('targetScope', '알 수 없는 값')
  return {
    id: requiredId(dto.policyId, 'policyId'),
    alarmType,
    name: text(dto.policyName),
    // ALARM-API-UI-DIFF-047: 2026-09-29 계약 roleName·areaId(옛 roleId·deploymentId 폐기). 표시명은 목록과 같이 areaId 원값
    roleName: typeof dto.roleName === 'string' ? dto.roleName : '',
    role: text(dto.roleName),
    areaId: typeof dto.areaId === 'string' ? dto.areaId : '',
    deployZone: text(dto.areaId),
    resourceType: text(dto.resourceType),
    targetScope,
    criterion: text(dto.criterion),
    level: mapLevel(dto.level),
    channels,
    notifyMethodsText:
      channels.length === 0 ? '-' : channels.map((channel) => (channel === 'email' ? 'Email' : 'SMS')).join(' + '),
    durationSeconds: typeof dto.durationSeconds === 'number' ? dto.durationSeconds : 0,
    creator: text(dto.createdBy),
    createdAtText: optionalDateTime(dto.createdAt, 'createdAt'),
    updatedAtText: optionalDateTime(dto.updatedAt, 'updatedAt'),
    description: text(dto.description),
  }
}

export function mapResource(dto: AlarmPolicyResourceResponse): PolicyTargetViewModel {
  const resourceId = typeof dto.resourceId === 'string' && dto.resourceId.length > 0 ? dto.resourceId : null
  if (resourceId === null) throw new MappingError('resourceId', '문자열 아님')
  return { id: resourceId, name: text(dto.name), alias: text(dto.alias), resourceId }
}

export function mapResourcePage(
  page: PageResponse<AlarmPolicyResourceResponse>,
  fallback: { page: number; size: number },
): PagedResult<PolicyTargetViewModel> {
  return mapPage(page, fallback, mapResource)
}

/** ALARM-API-UI-DIFF-016: targetType INDIVIDUAL|ORGANIZATION ↔ person|organization */
export function mapPolicyRecipient(dto: AlarmPolicyRecipientResponse): PolicyRecipientViewModel {
  const id = typeof dto.targetId === 'string' && dto.targetId.length > 0 ? dto.targetId : null
  if (id === null) throw new MappingError('targetId', '문자열 아님')
  return { id, name: text(dto.name), type: mapRecipientType(dto.targetType) }
}

/**
 * ALARM-API-UI-DIFF-023 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 조직 트리 회사>본부>팀 3단 + 멤버 (Figma 24:74311, Phase 1 fixture)
 * Swagger: AlarmRecipientCandidatesResponse.organizations[] { orgId, name, members[{userId,name}] } — 하위 조직 필드 없음
 * 처리: 1단 트리(조직 노드 → 멤버)로 렌더. 조직 id=orgId, 멤버 id=userId
 * 제한: description 은 "하위 조직"을 서술하나 스키마에 없어 구현하지 않음(계약 불일치 기록)
 */
export function mapCandidates(dto: AlarmRecipientCandidatesResponse): OrgTreeNodeViewModel[] {
  const organizations = Array.isArray(dto.organizations) ? dto.organizations : []
  return organizations.map((org, index) => {
    const orgId = typeof org.orgId === 'string' && org.orgId.length > 0 ? org.orgId : null
    if (orgId === null) throw new MappingError(`organizations[${index}].orgId`, '문자열 아님')
    const members = Array.isArray(org.members) ? org.members : []
    return {
      id: orgId,
      name: text(org.name),
      members: members.map((member, memberIndex) => {
        const userId = typeof member.userId === 'string' && member.userId.length > 0 ? member.userId : null
        if (userId === null) throw new MappingError(`organizations[${index}].members[${memberIndex}].userId`, '문자열 아님')
        return { id: userId, name: text(member.name), orgId }
      }),
    }
  })
}

/**
 * ALARM-API-UI-DIFF-020 / ALARM-API-UI-DIFF-036 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 유형·메트릭 Select 옵션(Phase 1 fixture), 임계값 단위 표기 없음
 * Swagger: getMetricCatalog(resourceType) → [{ metricType, metrics[{ metric, displayName, unit }] }]
 * 처리: 유형 = metricType, 메트릭 라벨 = displayName(unit), 값 = metric. 단위는 임계값 옆에 표시
 * 제한: 정책당 조건 1개(Condition 단일) — AND/OR 조합 없음
 */
export function mapCatalog(dto: AlarmMetricCatalogResponse[]): MetricCatalogGroupViewModel[] {
  if (!Array.isArray(dto)) throw new MappingError('metric-catalog', '배열 아님')
  return dto.map((group, index) => {
    const metricType = typeof group.metricType === 'string' && group.metricType.length > 0 ? group.metricType : null
    if (metricType === null) throw new MappingError(`[${index}].metricType`, '문자열 아님')
    const metrics = Array.isArray(group.metrics) ? group.metrics : []
    return {
      metricType,
      metrics: metrics.map((option, optionIndex) => {
        const metric = typeof option.metric === 'string' && option.metric.length > 0 ? option.metric : null
        if (metric === null) throw new MappingError(`[${index}].metrics[${optionIndex}].metric`, '문자열 아님')
        const unit = typeof option.unit === 'string' && option.unit.length > 0 ? option.unit : null
        const displayName = typeof option.displayName === 'string' && option.displayName.length > 0 ? option.displayName : metric
        return { value: metric, label: unit === null ? displayName : `${displayName}(${unit})`, unit }
      }),
    }
  })
}

// ── 마법사 Draft → 요청 ─────────────────────────────────────────

/**
 * ALARM-API-UI-DIFF-021 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 연산자 초과/이상/미만/이하 4종, 임계값 Select 문자열
 * Swagger: Condition.operator enum GT|GTE|LT|LTE|EQ, threshold number(double)
 * 처리: 4종 매핑, threshold Number 변환(NaN 은 오류). EQ 는 Figma 에 없어 노출하지 않음
 * 제한: 없음
 */
const OPERATOR_BY_LABEL: Record<string, ConditionRequest['operator']> = {
  초과: 'GT',
  이상: 'GTE',
  미만: 'LT',
  이하: 'LTE',
}

export interface DraftValidationError {
  field:
    | 'metricType'
    | 'metric'
    | 'threshold'
    | 'operator'
    | 'logLevel'
    | 'logKeyword'
    | 'role'
    | 'deployZone'
    | 'resourceType'
    | 'name'
    | 'channels'
    | 'targetIds'
  message: string
}

/**
 * ALARM-API-UI-DIFF-052 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 알람 종류 카드 — Figma 는 메트릭만 선택 가능(R-01f). 2026-09-29 사용자 요청으로 로그 알람 선택 허용
 * Swagger: alarmType METRIC|LOG, Condition { logLevel enum, logKeyword } — description "로그 알람(LOG)은 1차 범위 밖이라 400"
 * 처리: kind 'log' 면 condition = { logLevel, logKeyword, level }(메트릭 필드 미전송). 서버 400 message 는 마법사 상단에 그대로 표시
 * 제한: 백엔드가 LOG 를 열기 전까지 로그 알람 생성은 항상 실패한다(프론트 우회 없음)
 */
export function toCondition(draft: PolicyDraft): ConditionRequest | DraftValidationError {
  if (draft.kind === 'log') {
    if (draft.logLevel === null) return { field: 'logLevel', message: '로그 레벨을 선택해주세요.' }
    const logKeyword = draft.logKeyword.trim()
    if (logKeyword === '') return { field: 'logKeyword', message: '키워드를 입력해주세요.' }
    return { logLevel: toApiLevel(draft.logLevel), logKeyword, level: toApiLevel(draft.level) }
  }
  if (draft.metricType === null) return { field: 'metricType', message: '유형을 선택해주세요.' }
  if (draft.metric === null) return { field: 'metric', message: '메트릭을 선택해주세요.' }
  if (draft.operator === null || !(draft.operator in OPERATOR_BY_LABEL)) {
    return { field: 'operator', message: '연산자를 선택해주세요.' }
  }
  const threshold = draft.threshold === null ? Number.NaN : Number(draft.threshold)
  if (Number.isNaN(threshold)) return { field: 'threshold', message: '임계값을 선택해주세요.' }
  return {
    metricType: draft.metricType,
    metric: draft.metric,
    operator: OPERATOR_BY_LABEL[draft.operator],
    threshold,
    level: toApiLevel(draft.level),
  }
}

/**
 * ALARM-API-UI-DIFF-038 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 조직·개인 수신자 목록
 * Swagger: Delivery.recipients[{ targetType INDIVIDUAL|ORGANIZATION, targetId }]
 * 처리: 쌍으로 변환, 동일 쌍만 중복 제거. 조직+소속 개인 동시 선택은 그대로 전송(서버 정책 미기재)
 * 제한: 없음
 */
export function toRecipients(recipients: DraftRecipient[]): DeliveryRecipient[] {
  const seen = new Set<string>()
  const result: DeliveryRecipient[] = []
  for (const recipient of recipients) {
    const targetType = toApiRecipientType(recipient.type)
    const key = `${targetType}:${recipient.id}`
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ targetType, targetId: recipient.id })
  }
  return result
}
type DeliveryRecipient = AlarmPolicyRequest['delivery']['recipients'][number]

export function isValidationError(value: unknown): value is DraftValidationError {
  return typeof value === 'object' && value !== null && 'field' in value && 'message' in value
}

/**
 * ALARM-API-UI-DIFF-019 / ALARM-API-UI-DIFF-024 / ALARM-API-UI-DIFF-035 / ALARM-API-UI-DIFF-037 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: Draft(kind 'metric', targetScope 'all'|'individual', 조건 지속 시간 '즉시' 고정, 생성·편집 동일 마법사)
 * Swagger: AlarmPolicyRequest { alarmType, targetScope ALL|INDIVIDUAL, targetResourceIds, condition, delivery{durationSeconds, channels, recipients} }.
 *          PUT 은 생성과 동일 body(전체 교체). 평가 주기 필드 없음
 * 처리: enum 대문자 변환. durationSeconds 는 편집이면 서버 값 보존, 생성이면 0(즉시). alarmType 은 draft.kind(DIFF-052).
 *       INDIVIDUAL 대상 목록은 편집 시 서버 전량(preserve)을 그대로 보존. 읽기 전용(policyId·createdBy·createdAt·updatedAt·roleName) 미포함
 * 제한: resourceType 은 node|vm|gpu 로 확정(DIFF-050). targetResourceIds 후보 API 부재(DIFF-019) — 개별 대상 UI 비활성, ALL 만 제출
 *
 * ALARM-API-UI-DIFF-045 / ALARM-API-UI-DIFF-046 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 역할*·배포영역* 필수(Figma 24:74640)
 * Swagger(2026-09-29): body roleName(필수, 토큰 역할)·areaId(선택 — 없으면 역할 전체)
 * 처리: 옵션 value 를 그대로 roleName·areaId 로 전송. 배포영역 필수 검증은 사용자 결정(DIFF-045) 전 Figma 기준 유지
 * 제한: DIFF-045 결정이 '전체 허용' 이면 deployZone null 검증만 완화하고 areaId 를 생략한다
 */
export function toPolicyRequest(draft: PolicyDraft): AlarmPolicyRequest | DraftValidationError {
  if (draft.name.trim() === '') return { field: 'name', message: '정책명을 입력해주세요.' }
  if (draft.role === null) return { field: 'role', message: '역할을 선택해주세요.' }
  if (draft.deployZone === null) return { field: 'deployZone', message: '배포영역을 선택해주세요.' }
  if (draft.resourceType === null) return { field: 'resourceType', message: '대상 자원 유형을 선택해주세요.' }
  const condition = toCondition(draft)
  if (isValidationError(condition)) return condition
  const channels: ('EMAIL' | 'SMS')[] = []
  if (draft.channels.email) channels.push('EMAIL')
  if (draft.channels.sms) channels.push('SMS')
  if (channels.length === 0) return { field: 'channels', message: '알림 방식을 1개 이상 선택해주세요.' }
  const targetResourceIds =
    draft.targetScope === 'individual' ? (draft.preserve?.targetResourceIds ?? draft.targetIds) : []
  if (draft.targetScope === 'individual' && targetResourceIds.length === 0) {
    return { field: 'targetIds', message: '대상 자원을 선택해주세요.' }
  }
  return {
    alarmType: draft.kind === 'log' ? 'LOG' : 'METRIC',
    policyName: draft.name.trim(),
    roleName: draft.role,
    areaId: draft.deployZone,
    resourceType: draft.resourceType,
    targetScope: draft.targetScope === 'all' ? 'ALL' : 'INDIVIDUAL',
    targetResourceIds,
    description: draft.description,
    condition,
    delivery: {
      durationSeconds: draft.preserve?.durationSeconds ?? 0,
      channels,
      recipients: toRecipients(draft.recipients),
    },
  }
}

/**
 * ALARM-API-UI-DIFF-025 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 편집 진입 시 모든 단계 프리필(Phase 1 은 fixture 문자열 파싱)
 * Swagger: 상세 응답에 condition 구조 없음(criterion 문자열만), 수신자·대상은 별도 API
 * 처리: 1단계·3단계 프리필, 2단계는 비운 채 criterion 을 읽기 전용 참고로 표시하고 재입력 필수(clarify 2026-09-08)
 * 제한: criterion 파싱으로 값을 추측하지 않는다. 백엔드가 condition 구조를 추가하면 이 함수만 확장
 */
export function draftFromDetail(
  detail: AlarmPolicyViewModel,
  recipients: PolicyRecipientViewModel[],
  targetResourceIds: string[],
): PolicyDraft {
  return {
    kind: detail.alarmType === 'LOG' ? 'log' : 'metric',
    name: detail.name,
    role: detail.roleName === '' ? null : detail.roleName,
    deployZone: detail.areaId === '' ? null : detail.areaId,
    resourceType: detail.resourceType === '-' ? null : detail.resourceType,
    targetScope: detail.targetScope,
    targetIds: targetResourceIds,
    description: detail.description === '-' ? '' : detail.description,
    metricType: null,
    metric: null,
    threshold: null,
    operator: null,
    logLevel: null,
    logKeyword: '',
    level: detail.level,
    recipients: recipients.map((recipient) => ({ id: recipient.id, name: recipient.name, type: recipient.type })),
    channels: { email: detail.channels.includes('email'), sms: detail.channels.includes('sms') },
    sourceCriterion: detail.criterion === '-' ? null : detail.criterion,
    preserve: { durationSeconds: detail.durationSeconds, targetResourceIds },
  }
}

// ── 역할·배포영역 옵션 (2026-09-29) ─────────────────────────────

/**
 * ALARM-API-UI-DIFF-043 / ALARM-API-UI-DIFF-044 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 역할·배포영역 Select 3곳(이력 필터·정책 필터·마법사 1단계)
 * Swagger: role-candidates { roleName(값), name(표시명), areaCount }, area-candidates?roleName { areaId(값), name, areaKind, roleName }
 * 처리: value = 식별자(roleName / areaId), label = name(없으면 식별자). 식별·비교·요청은 value 만 쓴다.
 *       같은 라벨이 한 목록에 2개 이상이면 그 항목들만 `label (value)` 로 구분한다(R-23a — 동명 항목 식별).
 *       식별자 누락 행은 MappingError(위장 금지)
 * 제한: areaKind 는 라벨에 넣지 않는다(Figma 없음)
 */
function toOptions(rows: { value: unknown; label: unknown }[], field: string): OptionItem[] {
  const items = rows.map(({ value, label }) => {
    if (typeof value !== 'string' || value === '') throw new MappingError(field, '값 없음')
    return { value, label: typeof label === 'string' && label !== '' ? label : value }
  })
  const labelCount = new Map<string, number>()
  for (const item of items) labelCount.set(item.label, (labelCount.get(item.label) ?? 0) + 1)
  return items.map((item) => ((labelCount.get(item.label) ?? 0) > 1 ? { ...item, label: `${item.label} (${item.value})` } : item))
}

export function mapRoleOptions(dto: AlarmRoleCandidateResponse[]): OptionItem[] {
  return toOptions(
    dto.map((row) => ({ value: row.roleName, label: row.name })),
    'roleName',
  )
}

export function mapAreaOptions(dto: AlarmAreaCandidateResponse[]): OptionItem[] {
  return toOptions(
    dto.map((row) => ({ value: row.areaId, label: row.name })),
    'areaId',
  )
}

/** 선택값과 일치하는 옵션. Select `value` 는 null 폴백이 필수(undefined 는 '삭제된 선택값' 오류 상태 — SEL-FEEDBACK-DELETED-VALUE) */
export function findOptionByValue(options: OptionItem[], value: string | null): OptionItem | null {
  if (value === null) return null
  return options.find((option) => option.value === value) ?? null
}
