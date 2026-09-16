import { apiClient } from '../../../shared/api'

/**
 * 관측 > 알람 API — 태그 `관측 > 알람 (발생 이력)`·`(정책)` 13 endpoint
 * (specs/010-alarm-management/contracts/api-contract.md). 태그 `알람`의 rules/history API 는 사용하지 않는다.
 *
 * ALARM-API-UI-DIFF-029 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 인증 요구 없음(Phase 1 fixture)
 * Swagger: 전역 Bearer JWT
 * 처리: 023 공통 apiClient 가 토큰 주입·갱신·인증 실패 처리 — 이 모듈은 토큰을 다루지 않는다
 * 제한: ALARM-API-UI-DIFF-031 — 13 endpoint 전부 유효 ADMIN 토큰에도 403(2026-09-08 실측, 백엔드 권한 설정).
 *       해결 전 화면은 권한 오류 상태로 표시된다. 프론트에서 우회하지 않는다.
 *
 * DTO 는 Swagger 스키마 그대로이며 required·nullable 선언이 없어 전 필드 optional 로 받는다.
 * enum 필드는 string 으로 받고 mapper 가 판정한다(미지 값을 정상으로 바꾸지 않음).
 */

const BASE = '/api/v1/monitoring/alarms'

export interface PageResponse<T> {
  items?: T[]
  page?: number
  size?: number
  totalElements?: number
  totalPages?: number
}

export interface AlarmHistoryListItemResponse {
  alarmId?: number
  occurredAt?: string
  level?: string
  source?: string
  status?: string
  resourceType?: string
  resourceId?: string
  resourceName?: string
  criterion?: string
  observedValue?: string
  roleName?: string
  /** RESOURCE-EXPLORER-API-UI-DIFF-017: 계약 갱신(2026-09-15) — deploymentId → areaId(MDC=mdcId, Namespace=TB:{nsId})·areaKind·areaName */
  areaId?: string
  areaKind?: string
  areaName?: string
  inhibited?: boolean
  policyId?: number
  policyName?: string
  deliveryCount?: number
  acknowledged?: boolean
}

export interface ChannelSummary {
  channel?: string
  status?: string
  successCount?: number
  sendingCount?: number
  failedCount?: number
}

export interface AlarmDeliveryResponse {
  deliveryId?: number
  targetType?: string
  targetName?: string
  targetId?: string
  channels?: ChannelSummary[]
}

export interface RecipientRef {
  targetType?: string
  targetId?: string
}

export interface AlarmMessageDetailResponse {
  policyName?: string
  resourceName?: string
  channel?: string
  targetType?: string
  targetName?: string
  totalRecipientCount?: number
  resultSummary?: { successCount?: number; failedCount?: number }
  messageBody?: string
  recipients?: RecipientRef[]
}

export interface AlarmAcknowledgementResponse {
  occurredAt?: string
  level?: string
  resourceType?: string
  resourceName?: string
  criterion?: string
  observedValue?: string
  acknowledgedAt?: string
  acknowledgedBy?: string
  content?: string
}

export interface AlarmAcknowledgeRequest {
  content: string
}

export interface AlarmPolicyListItemResponse {
  policyId?: number
  policyName?: string
  roleName?: string
  /** RESOURCE-EXPLORER-API-UI-DIFF-017: deploymentId → areaId */
  areaId?: string
  resourceType?: string
  targetResourceCount?: number
  channels?: string[]
  criterion?: string
  level?: string
  createdBy?: string
  createdAt?: string
}

export interface AlarmPolicyDetailResponse {
  policyId?: number
  alarmType?: string
  policyName?: string
  roleId?: string
  roleName?: string
  deploymentId?: string
  resourceType?: string
  targetScope?: string
  criterion?: string
  level?: string
  channels?: string[]
  durationSeconds?: number
  createdBy?: string
  createdAt?: string
  updatedAt?: string
  description?: string
}

export interface ConditionRequest {
  metricType: string
  metric: string
  operator: 'GT' | 'GTE' | 'LT' | 'LTE' | 'EQ'
  threshold: number
  level: 'INFO' | 'WARNING' | 'CRITICAL'
}

export interface DeliveryRequest {
  durationSeconds: number
  channels: ('EMAIL' | 'SMS')[]
  recipients: { targetType: 'INDIVIDUAL' | 'ORGANIZATION'; targetId: string }[]
}

export interface AlarmPolicyRequest {
  alarmType: 'METRIC' | 'LOG'
  policyName: string
  roleId: string
  deploymentId: string
  resourceType: string
  targetScope: 'ALL' | 'INDIVIDUAL'
  targetResourceIds: string[]
  description: string
  condition: ConditionRequest
  delivery: DeliveryRequest
}

export interface AlarmPolicyResourceResponse {
  resourceId?: string
  name?: string
  alias?: string
}

export interface AlarmPolicyRecipientResponse {
  targetType?: string
  targetId?: string
  name?: string
}

export interface OrgNodeResponse {
  orgId?: string
  name?: string
  members?: { userId?: string; name?: string }[]
}

export interface AlarmRecipientCandidatesResponse {
  organizations?: OrgNodeResponse[]
}

export interface AlarmMetricCatalogResponse {
  metricType?: string
  metrics?: { metric?: string; displayName?: string; unit?: string }[]
}

export interface RoleListItemResponse {
  roleName?: string
  name?: string
}

/**
 * RESOURCE-EXPLORER-API-UI-DIFF-017: 목록 스코프 파라미터를 현 계약(2026-09-15 OpenAPI)으로 교체 —
 *   roleId·deploymentId → roleName·areaId(MDC=mdcId / Namespace=TB:{nsId})·resourceType(node|vm|gpu)·resourceId(트리 resourceId).
 *   자원 탐색기 알람 탭이 이 스코프로 조회한다(실측 2026-09-15: areaId=TB:openstack·resourceId 필터 200).
 */
export interface AlarmScopeParams {
  roleName?: string
  areaId?: string
  resourceType?: 'node' | 'vm' | 'gpu'
  resourceId?: string
}

export interface HistoryListParams extends AlarmScopeParams {
  level?: string[]
  policyId?: string
  searchField?: 'ALL' | 'RESOURCE_NAME' | 'POLICY_NAME'
  keyword?: string
  from?: string
  to?: string
  page: number
  size: number
  sort?: string
}

export interface PolicyListParams extends AlarmScopeParams {
  level?: string
  keyword?: string
  page: number
  size: number
  sort?: string
}

export interface ResourceListParams {
  keyword?: string
  page: number
  size: number
}

/** 배열 파라미터(level)는 apiClient 가 스칼라만 받으므로 반복 키를 직접 직렬화한다 */
function withArrayParams(path: string, params: HistoryListParams): { path: string; params: Record<string, string | number | undefined> } {
  const { level, ...rest } = params
  if (level === undefined || level.length === 0) return { path, params: rest }
  const search = level.map((value) => `level=${encodeURIComponent(value)}`).join('&')
  return { path: `${path}?${search}`, params: rest }
}

// ── 발생 이력 ────────────────────────────────────────────────────

export function fetchHistories(params: HistoryListParams, signal?: AbortSignal) {
  const { path, params: rest } = withArrayParams(`${BASE}/histories`, params)
  return apiClient.get<PageResponse<AlarmHistoryListItemResponse>>(path, { params: rest, signal })
}

export function fetchDeliveries(alarmId: string, signal?: AbortSignal) {
  return apiClient.get<AlarmDeliveryResponse[]>(`${BASE}/histories/${encodeURIComponent(alarmId)}/deliveries`, { signal })
}

export function fetchMessageDetail(alarmId: string, deliveryId: string, channel: 'EMAIL' | 'SMS', signal?: AbortSignal) {
  return apiClient.get<AlarmMessageDetailResponse>(
    `${BASE}/histories/${encodeURIComponent(alarmId)}/deliveries/${encodeURIComponent(deliveryId)}/message`,
    { params: { channel }, signal },
  )
}

export function fetchAcknowledgement(alarmId: string, signal?: AbortSignal) {
  return apiClient.get<AlarmAcknowledgementResponse>(`${BASE}/histories/${encodeURIComponent(alarmId)}/acknowledgement`, {
    signal,
  })
}

export function acknowledgeAlarm(alarmId: string, body: AlarmAcknowledgeRequest) {
  return apiClient.post<AlarmAcknowledgementResponse>(`${BASE}/histories/${encodeURIComponent(alarmId)}/acknowledge`, { body })
}

// ── 정책 ────────────────────────────────────────────────────────

export function fetchPolicies(params: PolicyListParams, signal?: AbortSignal) {
  return apiClient.get<PageResponse<AlarmPolicyListItemResponse>>(`${BASE}/policies`, { params: { ...params }, signal })
}

export function fetchPolicy(policyId: string, signal?: AbortSignal) {
  return apiClient.get<AlarmPolicyDetailResponse>(`${BASE}/policies/${encodeURIComponent(policyId)}`, { signal })
}

export function createPolicy(body: AlarmPolicyRequest) {
  return apiClient.post<AlarmPolicyDetailResponse>(`${BASE}/policies`, { body })
}

export function updatePolicy(policyId: string, body: AlarmPolicyRequest) {
  return apiClient.put<AlarmPolicyDetailResponse>(`${BASE}/policies/${encodeURIComponent(policyId)}`, { body })
}

/** DELETE /policies?ids=a,b — 콤마 구분 다중(Swagger). 화면은 1건만 넘긴다(DIFF-027) */
export function deletePolicies(ids: string[]) {
  return apiClient.delete<undefined>(`${BASE}/policies`, { params: { ids: ids.join(',') } })
}

/** 서버가 즉시 새 정책을 생성한다. body 없음 — 원본 ID·생성자 등 읽기 전용 값을 보내지 않는다 */
export function duplicatePolicy(policyId: string) {
  return apiClient.post<AlarmPolicyDetailResponse>(`${BASE}/policies/${encodeURIComponent(policyId)}/duplicate`)
}

export function fetchPolicyResources(policyId: string, params: ResourceListParams, signal?: AbortSignal) {
  return apiClient.get<PageResponse<AlarmPolicyResourceResponse>>(`${BASE}/policies/${encodeURIComponent(policyId)}/resources`, {
    params: { ...params },
    signal,
  })
}

export function fetchPolicyRecipients(policyId: string, signal?: AbortSignal) {
  return apiClient.get<AlarmPolicyRecipientResponse[]>(`${BASE}/policies/${encodeURIComponent(policyId)}/recipients`, { signal })
}

export function fetchRecipientCandidates(keyword: string, signal?: AbortSignal) {
  return apiClient.get<AlarmRecipientCandidatesResponse>(`${BASE}/policies/recipient-candidates`, {
    params: { keyword: keyword === '' ? undefined : keyword },
    signal,
  })
}

export function fetchMetricCatalog(resourceType: string | null, signal?: AbortSignal) {
  return apiClient.get<AlarmMetricCatalogResponse[]>(`${BASE}/policies/metric-catalog`, {
    params: { resourceType: resourceType ?? undefined },
    signal,
  })
}

// ── 필터 옵션 (알람 태그 외 — ALARM-API-UI-DIFF-005 확인 전 매핑 보류) ───────────

export function fetchRoleOptions(signal?: AbortSignal) {
  return apiClient.get<PageResponse<RoleListItemResponse>>('/api/v1/monitoring/resource-explorer/root/roles', {
    params: { page: 1, size: 100 },
    signal,
  })
}

export function fetchDeployZones(signal?: AbortSignal) {
  return apiClient.get<Record<string, unknown>[]>('/api/v1/topology/deploy-zones', { signal })
}
