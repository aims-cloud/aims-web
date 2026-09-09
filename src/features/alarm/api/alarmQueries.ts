import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api'
import { mutationToast, toastMessages, type MutationToastMeta } from '../../../shared/notification/mutationToast'
import type { AppliedHistoryQuery, AppliedPolicyQuery, AppliedResourceQuery } from '../model/alarmQuery'
import type { AlarmChannel } from '../types/alarm'
import {
  acknowledgeAlarm,
  createPolicy,
  deletePolicies,
  duplicatePolicy,
  fetchAcknowledgement,
  fetchDeliveries,
  fetchDeployZones,
  fetchHistories,
  fetchMessageDetail,
  fetchMetricCatalog,
  fetchPolicies,
  fetchPolicy,
  fetchPolicyRecipients,
  fetchPolicyResources,
  fetchRecipientCandidates,
  fetchRoleOptions,
  updatePolicy,
  type AlarmAcknowledgeRequest,
  type AlarmPolicyRequest,
} from './alarmApi'
import {
  mapAcknowledgement,
  mapCandidates,
  mapCatalog,
  mapHistoryPage,
  mapMessageDetail,
  mapPolicyDetail,
  mapPolicyPage,
  mapPolicyRecipient,
  mapResourcePage,
  toApiChannel,
  toHistoryParams,
  toPolicyParams,
  toResourceParams,
  mapDelivery,
} from './alarmMapper'

/**
 * 알람 TanStack Query 훅 (specs/010-alarm-management/contracts/api-query-contract.md §4).
 * key 에 결과를 바꾸는 조건 전체를 넣고 signal 을 fetch 에 전달해 이전 응답이 새 결과를 덮어쓰지 않게 한다.
 * placeholderData 미사용, refetchInterval 없음(polling 금지).
 */

export const alarmKeys = {
  all: ['alarms'] as const,
  histories: (query: AppliedHistoryQuery) => ['alarms', 'histories', query] as const,
  deliveries: (alarmId: string) => ['alarms', 'deliveries', alarmId] as const,
  message: (alarmId: string, deliveryId: string, channel: AlarmChannel) =>
    ['alarms', 'message', alarmId, deliveryId, channel] as const,
  ack: (alarmId: string) => ['alarms', 'ack', alarmId] as const,
  policies: (query: AppliedPolicyQuery) => ['alarms', 'policies', query] as const,
  policy: (policyId: string) => ['alarms', 'policy', policyId] as const,
  policyResources: (policyId: string, query: AppliedResourceQuery) => ['alarms', 'policy-resources', policyId, query] as const,
  policyRecipients: (policyId: string) => ['alarms', 'policy-recipients', policyId] as const,
  candidates: (keyword: string) => ['alarms', 'recipient-candidates', keyword] as const,
  catalog: (resourceType: string | null) => ['alarms', 'metric-catalog', resourceType] as const,
  roleOptions: ['alarms', 'options', 'roles'] as const,
  deployZoneOptions: ['alarms', 'options', 'deploy-zones'] as const,
}

const NO_RETRY = new Set([401, 403, 404])
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NO_RETRY.has(error.status)) return false
  return failureCount < 1
}

export const ID_PATTERN = /^\d+$/

// ── 발생 이력 ────────────────────────────────────────────────────

export function useAlarmHistories(query: AppliedHistoryQuery, enabled: boolean) {
  return useQuery({
    queryKey: alarmKeys.histories(query),
    queryFn: ({ signal }) =>
      fetchHistories(toHistoryParams(query), signal).then((page) => mapHistoryPage(page, { page: query.page, size: query.size })),
    enabled,
    retry: shouldRetry,
  })
}

export function useAlarmDeliveries(alarmId: string) {
  return useQuery({
    queryKey: alarmKeys.deliveries(alarmId),
    queryFn: ({ signal }) => fetchDeliveries(alarmId, signal).then((list) => (Array.isArray(list) ? list.map(mapDelivery) : [])),
    retry: shouldRetry,
  })
}

export function useAlarmMessage(alarmId: string, deliveryId: string, channel: AlarmChannel) {
  return useQuery({
    queryKey: alarmKeys.message(alarmId, deliveryId, channel),
    queryFn: ({ signal }) => fetchMessageDetail(alarmId, deliveryId, toApiChannel(channel), signal).then(mapMessageDetail),
    retry: shouldRetry,
  })
}

export function useAlarmAcknowledgement(alarmId: string, enabled = true) {
  return useQuery({
    queryKey: alarmKeys.ack(alarmId),
    queryFn: ({ signal }) => fetchAcknowledgement(alarmId, signal).then(mapAcknowledgement),
    enabled,
    retry: shouldRetry,
  })
}

/**
 * ALARM-API-UI-DIFF-010 (specs/010-alarm-management/api-ui-differences.md) — 성공 시 캐시 갱신 규칙
 * 화면: 확인 = Modal 닫힘만(Phase 1)
 * Swagger: POST acknowledge → AlarmAcknowledgementResponse
 * 처리: 성공 시 확인 내역을 setQueryData 로 채우고 histories 를 invalidate 해 행 상태를 서버 값으로 갱신. 낙관적 업데이트 없음
 * 제한: 이미 확인된 알람 재호출 동작 미기재 — 화면은 unacked 행에서만 호출
 */
export function useAcknowledgeAlarm() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ alarmId, body }: { alarmId: string; body: AlarmAcknowledgeRequest }) =>
      acknowledgeAlarm(alarmId, body).then(mapAcknowledgement),
    meta: mutationToast({ success: '알람이 확인 처리되었습니다.', failure: toastMessages.failed('알람 확인') }),
    onSuccess: async (detail, { alarmId }) => {
      queryClient.setQueryData(alarmKeys.ack(alarmId), detail)
      await queryClient.invalidateQueries({ queryKey: ['alarms', 'histories'] })
    },
  })
}

// ── 정책 ────────────────────────────────────────────────────────
// 결과 알림은 공통 Mutation 토스트(meta.toast, specs/025-common-mutation-toast). 성공은 API 성공 직후, 재조회 결과와 무관.
const POLICY = '알람 정책'

export function useAlarmPolicies(query: AppliedPolicyQuery) {
  return useQuery({
    queryKey: alarmKeys.policies(query),
    queryFn: ({ signal }) =>
      fetchPolicies(toPolicyParams(query), signal).then((page) => mapPolicyPage(page, { page: query.page, size: query.size })),
    retry: shouldRetry,
  })
}

export function useAlarmPolicy(policyId: string | null) {
  const valid = policyId !== null && ID_PATTERN.test(policyId)
  return useQuery({
    queryKey: alarmKeys.policy(policyId ?? ''),
    queryFn: ({ signal }) => fetchPolicy(policyId ?? '', signal).then(mapPolicyDetail),
    enabled: valid,
    retry: shouldRetry,
  })
}

export function useAlarmPolicyResources(policyId: string, query: AppliedResourceQuery) {
  return useQuery({
    queryKey: alarmKeys.policyResources(policyId, query),
    queryFn: ({ signal }) =>
      fetchPolicyResources(policyId, toResourceParams(query), signal).then((page) =>
        mapResourcePage(page, { page: query.page, size: query.size }),
      ),
    retry: shouldRetry,
  })
}

export function useAlarmPolicyRecipients(policyId: string | null) {
  return useQuery({
    queryKey: alarmKeys.policyRecipients(policyId ?? ''),
    queryFn: ({ signal }) =>
      fetchPolicyRecipients(policyId ?? '', signal).then((list) => (Array.isArray(list) ? list.map(mapPolicyRecipient) : [])),
    enabled: policyId !== null && ID_PATTERN.test(policyId),
    retry: shouldRetry,
  })
}

export function useRecipientCandidates(keyword: string) {
  return useQuery({
    queryKey: alarmKeys.candidates(keyword),
    queryFn: ({ signal }) => fetchRecipientCandidates(keyword, signal).then(mapCandidates),
    retry: shouldRetry,
  })
}

export function useMetricCatalog(resourceType: string | null) {
  return useQuery({
    queryKey: alarmKeys.catalog(resourceType),
    queryFn: ({ signal }) => fetchMetricCatalog(resourceType, signal).then(mapCatalog),
    enabled: resourceType !== null,
    retry: shouldRetry,
  })
}

/**
 * ALARM-API-UI-DIFF-005 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 역할·배포영역 필터/선택 Select (fixture 옵션)
 * Swagger: 요청 파라미터 roleId·deploymentId. 옵션 후보 API — root/roles { roleName, name }, topology/deploy-zones Map<String,Object>(키 미정의).
 *          roleId 와 roleName 의 관계, deploy-zones 의 id·표시명 키 미기재
 * 처리: 훅·fetch 는 준비하되 옵션 매핑은 보류. 컴포넌트는 결과를 옵션에 쓰지 않고 Select 를 조회 실패(isError) 비활성으로 표시
 * 제한: 백엔드 확인 후 여기서 OptionItem[] 매핑을 추가하고 컴포넌트 비활성만 해제
 */
export function useRoleOptions() {
  return useQuery({
    queryKey: alarmKeys.roleOptions,
    queryFn: ({ signal }) => fetchRoleOptions(signal),
    enabled: false,
    retry: shouldRetry,
  })
}

export function useDeployZoneOptions() {
  return useQuery({
    queryKey: alarmKeys.deployZoneOptions,
    queryFn: ({ signal }) => fetchDeployZones(signal),
    enabled: false,
    retry: shouldRetry,
  })
}

export function useCreatePolicy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: AlarmPolicyRequest) => createPolicy(body).then(mapPolicyDetail),
    meta: mutationToast({ success: toastMessages.created(POLICY), failure: toastMessages.failed('알람 정책 생성') }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['alarms', 'policies'] })
    },
  })
}

export function useUpdatePolicy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ policyId, body }: { policyId: string; body: AlarmPolicyRequest }) =>
      updatePolicy(policyId, body).then(mapPolicyDetail),
    meta: mutationToast({ success: toastMessages.updated(POLICY), failure: toastMessages.failed('알람 정책 수정') }),
    onSuccess: async (_detail, { policyId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['alarms', 'policies'] }),
        queryClient.invalidateQueries({ queryKey: alarmKeys.policy(policyId) }),
        queryClient.invalidateQueries({ queryKey: alarmKeys.policyRecipients(policyId) }),
        queryClient.invalidateQueries({ queryKey: ['alarms', 'policy-resources', policyId] }),
      ])
    },
  })
}

const DELETE_POLICY_TOAST: MutationToastMeta = {
  success: toastMessages.deleted(POLICY),
  failure: toastMessages.failed('알람 정책 삭제'),
}

/** @param toast 호출 맥락별 문구(복제 취소 정리 등). 생략 시 표준 삭제 문구 */
export function useDeletePolicies(toast: MutationToastMeta = DELETE_POLICY_TOAST) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[]) => deletePolicies(ids),
    meta: mutationToast(toast),
    onSuccess: async (_void, ids) => {
      for (const id of ids) queryClient.removeQueries({ queryKey: alarmKeys.policy(id) })
      await queryClient.invalidateQueries({ queryKey: ['alarms', 'policies'] })
    },
  })
}

/**
 * ALARM-API-UI-DIFF-026 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 복제 = 값 채운 마법사(Phase 1)
 * Swagger: POST /policies/{id}/duplicate — 서버가 즉시 새 정책 생성(body 없음)
 * 처리: 복제 API 호출 후 새 정책의 편집 마법사로 이동(clarify 2026-09-08). 요청에 원본 ID·생성자 등 읽기 전용 값 없음
 * 제한: 마법사 취소 시 새 정책을 삭제 API 로 제거(AlarmPolicyWizardPage)
 */
export function useDuplicatePolicy() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (policyId: string) => duplicatePolicy(policyId).then(mapPolicyDetail),
    meta: mutationToast({ success: '알람 정책이 복제되었습니다. 내용을 확인한 뒤 저장해주세요.', failure: toastMessages.failed('알람 정책 복제') }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['alarms', 'policies'] })
    },
  })
}

// ── 오류 분류 ────────────────────────────────────────────────────

export type AlarmErrorKind = 'not-found' | 'forbidden' | 'network' | 'server'

/**
 * ALARM-API-UI-DIFF-030 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 빈 상태·필수 오류·전송 상태만 구분(Phase 1)
 * Swagger: 오류 응답 미문서화. 023 실측 — 404 {success:false,message}, 권한 403 빈 body, 미인증은 공통 계층이 로그인 이동
 * 처리: 404 → 미존재, 403(토큰 보유) → 권한, 0 → 네트워크, 그 외(MappingError 포함) → 서버 오류. 빈 목록으로 위장하지 않음
 * 제한: 403 은 DIFF-031 해소 전 모든 알람 화면에서 발생
 */
export function classifyAlarmError(error: unknown): AlarmErrorKind {
  if (error instanceof ApiError) {
    if (error.status === 404) return 'not-found'
    if (error.status === 403) return 'forbidden'
    if (error.status === 0) return 'network'
  }
  return 'server'
}

export const ALARM_ERROR_MESSAGES: Record<AlarmErrorKind, string> = {
  'not-found': '요청한 항목이 존재하지 않습니다.',
  forbidden: '조회할 권한이 없습니다.',
  network: '서버에 연결할 수 없습니다.',
  server: '데이터를 불러오지 못했습니다.',
}

export function alarmErrorMessage(error: unknown): string {
  return ALARM_ERROR_MESSAGES[classifyAlarmError(error)]
}

/** 변경 요청 실패 문구 — 서버 message 우선(FR-039) */
export function mutationErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 403) return '권한이 없어 요청을 처리할 수 없습니다.'
    if (error.status === 0) return '서버에 연결할 수 없습니다.'
    return error.message || fallback
  }
  return fallback
}
