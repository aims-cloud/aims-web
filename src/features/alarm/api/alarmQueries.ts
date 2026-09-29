import { useEffect, useRef } from 'react'
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api'
import { mutationToast, toastMessages, type MutationToastMeta } from '../../../shared/notification/mutationToast'
import type { AppliedHistoryQuery, AppliedPolicyQuery, AppliedResourceQuery } from '../model/alarmQuery'
import type { AlarmChannel, OptionItem } from '../types/alarm'
import {
  acknowledgeAlarm,
  createPolicy,
  deletePolicies,
  duplicatePolicy,
  fetchAcknowledgement,
  fetchAreaCandidates,
  fetchDeliveries,
  fetchHistories,
  fetchMessageDetail,
  fetchMetricCatalog,
  fetchPolicies,
  fetchPolicy,
  fetchPolicyRecipients,
  fetchPolicyResources,
  fetchRecipientCandidates,
  fetchRoleCandidates,
  updatePolicy,
  type AlarmAcknowledgeRequest,
  type AlarmPolicyRequest,
} from './alarmApi'
import {
  mapAcknowledgement,
  mapAreaOptions,
  mapCandidates,
  mapCatalog,
  mapHistoryPage,
  mapMessageDetail,
  mapPolicyDetail,
  mapPolicyPage,
  mapPolicyRecipient,
  mapResourcePage,
  mapRoleOptions,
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
  options: ['alarms', 'options'] as const,
  roleOptions: ['alarms', 'options', 'roles'] as const,
  /** roleName 이 조회 범위를 정하므로 key 에 포함 — 역할 전환 시 이전 역할 응답이 다른 key 에 남는다(R-23b) */
  areaOptions: (roleName: string | null) => ['alarms', 'options', 'areas', roleName] as const,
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

// ── 역할·배포영역 옵션 (2026-09-29, DIFF-043·044·049) ──────────────────

/** 옵션은 토큰 역할·원장 변경 시에만 바뀐다 — 화면 이동마다 재요청하지 않는다. 로그아웃은 authSession 이 캐시 전체를 비운다(R-23c) */
const OPTIONS_STALE_TIME = 5 * 60_000

/** 역할 옵션(List, 페이징 없음). 필터·마법사가 같은 key 를 공유하고 선택 상태는 각자 갖는다 */
export function useRoleOptions(enabled = true) {
  return useQuery({
    queryKey: alarmKeys.roleOptions,
    queryFn: ({ signal }) => fetchRoleCandidates(signal),
    select: mapRoleOptions,
    enabled,
    staleTime: OPTIONS_STALE_TIME,
    retry: shouldRetry,
  })
}

/**
 * 배포영역 옵션 — roleName 종속. null 이면 토큰 역할 전체의 영역(필터 '전체').
 * placeholderData 미사용: 역할 전환 중 이전 역할 옵션이 잔류하지 않는다(R-23b). 이전 요청은 useQuery 가 signal 로 중단한다.
 * 토큰에 없는(회수된) 역할은 404·403 — 역할 옵션 캐시가 오래됐을 수 있어 1회 invalidate 한다(T109 ②). 재실패는 그대로 오류 표시
 */
export function useAreaOptions(roleName: string | null, enabled = true) {
  const queryClient = useQueryClient()
  const result = useQuery({
    queryKey: alarmKeys.areaOptions(roleName),
    queryFn: ({ signal }) => fetchAreaCandidates(roleName, signal),
    select: mapAreaOptions,
    enabled,
    staleTime: OPTIONS_STALE_TIME,
    retry: shouldRetry,
  })
  const handledError = useRef<unknown>(null)
  useEffect(() => {
    if (!result.isError || handledError.current === result.error) return
    handledError.current = result.error
    const kind = classifyAlarmError(result.error)
    if (kind === 'forbidden' || kind === 'not-found') {
      void queryClient.invalidateQueries({ queryKey: alarmKeys.roleOptions })
    }
  }, [result.isError, result.error, queryClient])
  return result
}

export interface OptionSelectState {
  isLoading: boolean
  isError: boolean
  /** 조회 실패 사유(권한 부족은 별도 문구) — Select description */
  description?: string
  placeholder: string
}

/**
 * ALARM-API-UI-DIFF-049 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 옵션 로딩·없음·오류 구분 없음(Phase 1 fixture)
 * Swagger: 옵션 API 403 빈 body(권한·미인증 동일), area-candidates 404(토큰에 없는 역할), 빈 배열 = 정상(영역 없음)
 * 처리: 조회 중 isLoading, 실패 isError + 사유(권한 부족 분리), 0건은 options=[] 만 전달해 컴포넌트 기본 비활성·없음 문구에 맡긴다.
 *       옵션 실패가 목록 조회를 막지 않는다(필터 null 유지). 토스트 없음(025 는 Mutation 전용)
 * 제한: 문구는 ALARM_ERROR_MESSAGES 재사용
 */
export function toOptionSelectState(result: UseQueryResult<OptionItem[], unknown>, mode: 'filter' | 'wizard'): OptionSelectState {
  const placeholder = mode === 'filter' ? '전체' : '선택해주세요.'
  if (result.isPending) return { isLoading: true, isError: false, placeholder }
  if (result.isError) return { isLoading: false, isError: true, description: alarmErrorMessage(result.error), placeholder }
  return { isLoading: false, isError: false, placeholder }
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
