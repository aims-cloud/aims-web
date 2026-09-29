import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button, Stepper } from '@innogrid/ui'
import { fetchPolicyResources } from '../../features/alarm/api/alarmApi'
import { draftFromDetail, findOptionByValue, isValidationError, mapResourcePage, toPolicyRequest } from '../../features/alarm/api/alarmMapper'
import {
  alarmErrorMessage,
  useAlarmPolicy,
  useAlarmPolicyRecipients,
  useAreaOptions,
  useCreatePolicy,
  useDeletePolicies,
  useMetricCatalog,
  useRoleOptions,
  useUpdatePolicy,
} from '../../features/alarm/api/alarmQueries'
import WizardStepCondition from '../../features/alarm/components/WizardStepCondition'
import WizardStepSummary from '../../features/alarm/components/WizardStepSummary'
import WizardStepTarget, {
  ROLE_NOT_IN_TOKEN_NOTICE,
  ROLE_OPTIONS_UNAVAILABLE_NOTICE,
} from '../../features/alarm/components/WizardStepTarget'
import WizardStepTransfer from '../../features/alarm/components/WizardStepTransfer'
import type { PolicyDraft, WizardMode } from '../../features/alarm/types/alarm'

const STEPS = [{ title: '대상 선택' }, { title: '조건 설정' }, { title: '전송 설정' }, { title: '요약' }]
const ALARM_PAGE_PATH = '/observability/alarm'

const EMPTY_DRAFT: PolicyDraft = {
  kind: 'metric',
  name: '',
  role: null,
  deployZone: null,
  resourceType: null,
  targetScope: 'all',
  targetIds: [],
  description: '',
  metricType: null,
  metric: null,
  threshold: null,
  operator: null,
  logLevel: null,
  logKeyword: '',
  level: 'info', // Figma 24:74178 기본 선택
  recipients: [],
  channels: { email: false, sms: false },
  sourceCriterion: null,
  preserve: null,
}

/** 단계별 필수 충족 여부 (FR-022 — Figma 필수 표시 항목 + API 변환 가능 여부와 정합, FR-039) */
function isStepValid(step: number, draft: PolicyDraft): boolean {
  switch (step) {
    case 0:
      return (
        draft.name.trim() !== '' &&
        draft.role !== null &&
        draft.deployZone !== null &&
        draft.resourceType !== null &&
        (draft.targetScope === 'all' || draft.targetIds.length > 0)
      )
    case 1:
      if (draft.kind === 'log') return draft.logLevel !== null && draft.logKeyword.trim() !== ''
      return draft.metricType !== null && draft.metric !== null && draft.threshold !== null && draft.operator !== null
    case 2:
      return draft.channels.email || draft.channels.sms
    default:
      return true
  }
}

/** 요청 변환 오류 필드 → 표시 단계 */
const STEP_BY_FIELD: Record<string, number> = {
  name: 0,
  role: 0,
  deployZone: 0,
  resourceType: 0,
  targetIds: 0,
  metricType: 1,
  metric: 1,
  threshold: 1,
  operator: 1,
  logLevel: 1,
  logKeyword: 1,
  channels: 2,
}

interface AlarmPolicyWizardPageProps {
  mode: WizardMode
}

/**
 * 알람 정책 생성·편집 마법사 (Figma 24:74640~24:74463, 별도 라우트).
 * Draft는 이 페이지의 지역 상태로만 살고 라우트 이탈 시 폐기된다(FR-023). 단계 이동은 draft만 바꾸고 최종 제출에서 저장한다.
 *
 * ALARM-API-UI-DIFF-018 / ALARM-API-UI-DIFF-025 / ALARM-API-UI-DIFF-028 / ALARM-API-UI-DIFF-037 (specs/010-alarm-management/api-ui-differences.md)
 * 화면: 완료 = 복귀만(Phase 1). 편집·복제는 fixture 문자열 파싱으로 전 단계 프리필. 필수는 Figma 표기만
 * Swagger: POST /policies·PUT /policies/{id} 동일 body(전체 교체). 상세 응답에 condition 구조 없음. required 배열·오류 스키마 미문서화.
 *          duplicate 는 서버가 즉시 생성
 * 처리: 생성/저장 = mutation 1회, 성공 시 목록 invalidate 후 복귀, 실패 시 단계·입력 유지 + 서버 message.
 *       편집 = 상세·수신자·(INDIVIDUAL) 대상 전량으로 1·3단계 프리필, 2단계는 criterion 참고 + 재입력 필수, alarmType·durationSeconds·대상 보존.
 *       복제 = 패널에서 duplicate 후 `?from=duplicate` 로 이 편집 마법사 진입, 취소 시 새 정책 삭제.
 *       서버 필드 오류는 스키마 미문서화라 message 만 표시(필드 매핑 없음)
 * 제한: 개별 대상(DIFF-019) 후보 API 부재 — INDIVIDUAL 은 편집 보존값만 제출. 역할·배포영역은 2026-09-29 옵션 API 연동(DIFF-043~049)
 */
export default function AlarmPolicyWizardPage({ mode }: AlarmPolicyWizardPageProps) {
  const navigate = useNavigate()
  const { policyId } = useParams()
  const { search } = useLocation()
  const fromDuplicate = new URLSearchParams(search).get('from') === 'duplicate'

  const editId = mode === 'edit' ? (policyId ?? null) : null
  const policy = useAlarmPolicy(editId)
  const recipients = useAlarmPolicyRecipients(editId)
  const createPolicy = useCreatePolicy()
  const updatePolicy = useUpdatePolicy()
  // 복제 취소 정리용 삭제 — 사용자 관점의 작업은 '취소'이므로 성공 토스트 없이 실패만 알린다(DIFF-026)
  const deletePolicies = useDeletePolicies({
    success: null,
    failure: '복제된 정책을 정리하지 못했습니다. 목록에서 삭제해주세요.',
  })

  const [draft, setDraft] = useState<PolicyDraft | null>(mode === 'create' ? EMPTY_DRAFT : null)
  const [prefillError, setPrefillError] = useState<string | null>(null)
  const [step, setStep] = useState(0)
  /** 다음이 차단된 뒤에만 필드 오류를 노출한다(FR-022) */
  const [showErrors, setShowErrors] = useState(false)
  const [conditionNotice, setConditionNotice] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // 편집 프리필 — 상세·수신자 + (INDIVIDUAL) 대상 자원 전량. 부분 실패 시 편집 진입을 오류로 처리(불완전 목록으로 PUT 금지)
  useEffect(() => {
    if (mode !== 'edit' || draft !== null || !policy.isSuccess || !recipients.isSuccess || editId === null) return
    let cancelled = false
    const load = async () => {
      try {
        let targetResourceIds: string[] = []
        if (policy.data.targetScope === 'individual') {
          let page = 1
          for (;;) {
            const result = mapResourcePage(await fetchPolicyResources(editId, { page, size: 100 }), { page, size: 100 })
            targetResourceIds.push(...result.items.map((item) => item.resourceId))
            if (page >= result.totalPages || result.items.length === 0) break
            page += 1
          }
        }
        if (cancelled) return
        targetResourceIds = Array.from(new Set(targetResourceIds))
        setDraft(draftFromDetail(policy.data, recipients.data, targetResourceIds))
      } catch (error) {
        if (!cancelled) setPrefillError(alarmErrorMessage(error))
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [mode, draft, policy.isSuccess, policy.data, recipients.isSuccess, recipients.data, editId])

  const catalog = useMetricCatalog(draft?.kind === 'log' ? null : (draft?.resourceType ?? null))

  // 역할·배포영역 옵션(1단계 Select 와 같은 key 공유) — 요약 라벨과 1단계 진행 가능 판정에 쓴다
  const roleOptions = useRoleOptions()
  const areaOptions = useAreaOptions(draft?.role ?? null, (draft?.role ?? null) !== null)
  const roleOption = findOptionByValue(roleOptions.data ?? [], draft?.role ?? null)
  const areaOption = findOptionByValue(areaOptions.data ?? [], draft?.deployZone ?? null)
  const roleLabel = roleOption?.label ?? policy.data?.role
  const deployZoneLabel = areaOption?.label ?? policy.data?.deployZone
  /**
   * 1단계 진행 불가 사유(DIFF-049·계약 §8.2 "roleName 은 토큰 역할이어야 — 위반 400"):
   * 역할 옵션 조회 실패면 어떤 역할도 검증할 수 없고, 옵션 로드 후 draft.role 이 목록에 없으면(편집 프리필·권한 축소) 저장이 항상 실패한다.
   * 값을 임의로 비우지 않고 안내 + 다음 차단만 한다. 배포영역은 서버 검증 문구가 없어 보존 전송한다.
   */
  const targetNotice =
    roleOptions.isError
      ? ROLE_OPTIONS_UNAVAILABLE_NOTICE
      : roleOptions.isSuccess && draft !== null && draft.role !== null && roleOption === null
        ? ROLE_NOT_IN_TOKEN_NOTICE
        : null
  const selectedMetric =
    catalog.data?.find((group) => group.metricType === draft?.metricType)?.metrics.find((metric) => metric.value === draft?.metric) ?? null

  const isSaving = createPolicy.isPending || updatePolicy.isPending || deletePolicies.isPending

  const patchDraft = (patch: Partial<PolicyDraft>) => {
    setDraft((prev) => {
      if (prev === null) return prev
      if ('resourceType' in patch && patch.resourceType !== prev.resourceType && prev.metricType !== null) {
        setConditionNotice('대상 자원 유형이 변경되어 조건 설정이 초기화되었습니다. 메트릭·연산자·임계값을 다시 선택해주세요.')
      }
      const hadCondition = prev.metricType !== null || prev.logLevel !== null || prev.logKeyword !== ''
      if ('kind' in patch && patch.kind !== prev.kind && hadCondition) {
        setConditionNotice('알람 종류가 변경되어 조건 설정이 초기화되었습니다. 조건을 다시 입력해주세요.')
      }
      return { ...prev, ...patch }
    })
  }

  const exitToAlarmPage = () => navigate(ALARM_PAGE_PATH)

  const handleCancel = () => {
    if (isSaving) return
    if (mode === 'edit' && fromDuplicate && editId !== null) {
      // 복제(duplicate)로 생긴 정책을 사용자가 확정하지 않았으므로 제거한다(DIFF-026)
      deletePolicies.mutate([editId], { onSuccess: exitToAlarmPage })
      return
    }
    exitToAlarmPage()
  }

  const handleSubmit = () => {
    if (draft === null || isSaving) return
    if (targetNotice !== null) {
      setShowErrors(true)
      setStep(0)
      setSubmitError(targetNotice)
      return
    }
    const request = toPolicyRequest(draft)
    if (isValidationError(request)) {
      setShowErrors(true)
      setStep(STEP_BY_FIELD[request.field] ?? 0)
      setSubmitError(request.message)
      return
    }
    setSubmitError(null)
    // 저장 실패는 공통 Mutation 토스트가 알리고 마법사·입력값은 유지된다(specs/025). submitError 는 필드 검증용으로만 남긴다
    if (mode === 'edit' && editId !== null) {
      updatePolicy.mutate({ policyId: editId, body: request }, { onSuccess: exitToAlarmPage })
    } else {
      createPolicy.mutate(request, { onSuccess: exitToAlarmPage })
    }
  }

  const handleNext = () => {
    if (draft === null) return
    if (!isStepValid(step, draft) || (step === 0 && targetNotice !== null)) {
      setShowErrors(true)
      return
    }
    if (step === STEPS.length - 1) {
      handleSubmit()
      return
    }
    setShowErrors(false)
    if (step === 1) setConditionNotice(null)
    setStep((current) => current + 1)
  }

  const handlePrev = () => {
    setShowErrors(false)
    setStep((current) => Math.max(0, current - 1))
  }

  if (mode === 'edit' && (editId === null || !/^\d+$/.test(editId))) {
    return <Message text="존재하지 않는 알람 정책입니다. 알람 페이지의 정책 목록에서 다시 선택해주세요." />
  }
  if (mode === 'edit' && draft === null) {
    if (policy.isError) return <Message text={alarmErrorMessage(policy.error)} alert />
    if (recipients.isError) return <Message text={alarmErrorMessage(recipients.error)} alert />
    if (prefillError !== null) return <Message text={prefillError} alert />
    return <Message text="알람 정책을 불러오는 중입니다." />
  }
  if (draft === null) return null

  const submitLabel = mode === 'edit' ? '저장' : '생성'

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 gap-6 overflow-y-auto px-6">
        <div className="w-[224px] shrink-0 border-r border-gray-50 pt-1">
          <Stepper step={step} steps={STEPS} />
        </div>
        <div className="min-w-0 flex-1 pb-10">
          {step === 0 && (
            <WizardStepTarget
              draft={draft}
              onPatch={patchDraft}
              showErrors={showErrors}
              roleLabel={policy.data?.role}
              deployZoneLabel={policy.data?.deployZone}
              notice={targetNotice}
            />
          )}
          {step === 1 && <WizardStepCondition draft={draft} onPatch={patchDraft} showErrors={showErrors} notice={conditionNotice} />}
          {step === 2 && <WizardStepTransfer draft={draft} onPatch={patchDraft} showErrors={showErrors} />}
          {step === 3 && (
            <WizardStepSummary
              draft={draft}
              metricLabel={selectedMetric?.label ?? null}
              metricUnit={selectedMetric?.unit ?? null}
              roleLabel={roleLabel}
              deployZoneLabel={deployZoneLabel}
            />
          )}
        </div>
      </div>
      {submitError !== null && (
        <p role="alert" className="px-6 pb-2 text-xs font-medium text-red-500">
          {submitError}
        </p>
      )}
      <div className="flex items-center justify-between border-t border-gray-50 p-6">
        <Button color="secondary" size="large" onClick={handleCancel} disabled={isSaving}>
          취소
        </Button>
        <div className="flex items-center gap-1.5">
          <Button color="tertiary" size="large" disabled={step === 0 || isSaving} onClick={handlePrev}>
            이전
          </Button>
          <Button color="primary" size="large" onClick={handleNext} disabled={isSaving} isLoading={isSaving && step === STEPS.length - 1}>
            {step === STEPS.length - 1 ? submitLabel : '다음'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Message({ text, alert = false }: { text: string; alert?: boolean }) {
  return (
    <div role={alert ? 'alert' : undefined} className="px-6 pb-6 text-[13px] font-medium text-gray-600">
      {text}
    </div>
  )
}
