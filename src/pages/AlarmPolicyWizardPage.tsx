import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Stepper } from '@innogrid/ui'
import WizardStepCondition from '../features/alarm/components/WizardStepCondition'
import WizardStepSummary from '../features/alarm/components/WizardStepSummary'
import WizardStepTarget from '../features/alarm/components/WizardStepTarget'
import WizardStepTransfer from '../features/alarm/components/WizardStepTransfer'
import { ALARM_POLICIES } from '../features/alarm/model/fixtures'
import type { AlarmPolicyViewModel, PolicyDraft, WizardMode } from '../features/alarm/types/alarm'

const STEPS = [{ title: '대상 선택' }, { title: '조건 설정' }, { title: '전송 설정' }, { title: '요약' }]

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
  level: 'info', // Figma 24:74178 기본 선택
  recipients: [],
  channels: { email: false, sms: false },
}

const RESOURCE_TYPE_VALUE: Record<string, string> = { 노드: 'node', 가상머신: 'vm', GPU: 'gpu' }

/**
 * 편집·복제 프리필 — 정책 ViewModel의 표시 문자열을 Draft 옵션 값으로 파생한다
 * (기준 문자열 'Memory Used > 80%' → 유형/임계값/연산자, fixture 편의 매핑 — FR-014).
 */
function draftFromPolicy(policy: AlarmPolicyViewModel): PolicyDraft {
  const metricType = policy.criterion.startsWith('CPU')
    ? 'CPU'
    : policy.criterion.startsWith('Memory')
      ? 'Memory'
      : policy.criterion.startsWith('FS')
        ? 'File System'
        : null
  const thresholdMatch = /(\d+)%/.exec(policy.criterion)
  return {
    ...EMPTY_DRAFT,
    name: policy.name,
    role: policy.role,
    deployZone: policy.deployZone,
    resourceType: RESOURCE_TYPE_VALUE[policy.resourceType] ?? null,
    targetScope: 'individual',
    targetIds: policy.targets.map((target) => target.name),
    description: policy.description,
    metricType,
    metric: metricType !== null ? `${metricType === 'File System' ? 'FS' : metricType} Used(%)` : null,
    threshold: thresholdMatch !== null ? thresholdMatch[1] : null,
    operator: policy.criterion.includes('>') ? '초과' : null,
    level: policy.level,
    recipients: policy.recipients.map((recipient) => ({ ...recipient })),
    channels: {
      email: policy.notifyMethodsText.includes('Email'),
      sms: policy.notifyMethodsText.includes('SMS'),
    },
  }
}

/** 단계별 필수 충족 여부 (FR-022 — Figma 필수 표시 항목만) */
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
      return (
        draft.metricType !== null &&
        draft.metric !== null &&
        draft.threshold !== null &&
        draft.operator !== null
      )
    case 2:
      return draft.channels.email || draft.channels.sms
    default:
      return true
  }
}

interface AlarmPolicyWizardPageProps {
  mode: WizardMode
}

/**
 * 알람 정책 생성·편집·복제 마법사 (Figma 24:74640~24:74463, 별도 라우트).
 * Draft는 이 페이지의 지역 상태로만 살고 라우트 이탈 시 폐기된다(FR-023, plan 상태 관리).
 * 완료·취소 모두 알람 페이지로 복귀하며 fixture는 불변이다(R-06 — 순수 UI 데모).
 */
export default function AlarmPolicyWizardPage({ mode }: AlarmPolicyWizardPageProps) {
  const navigate = useNavigate()
  const { policyId } = useParams()
  const sourcePolicy =
    mode === 'create' ? null : (ALARM_POLICIES.find((policy) => policy.id === policyId) ?? null)

  const [draft, setDraft] = useState<PolicyDraft>(() =>
    sourcePolicy !== null ? draftFromPolicy(sourcePolicy) : EMPTY_DRAFT,
  )
  const [step, setStep] = useState(0)
  /** 다음이 차단된 뒤에만 필드 오류를 노출한다(FR-022) */
  const [showErrors, setShowErrors] = useState(false)

  const patchDraft = (patch: Partial<PolicyDraft>) => setDraft((prev) => ({ ...prev, ...patch }))
  const exitToAlarmPage = () => navigate('/observability/alarm')

  const handleNext = () => {
    if (!isStepValid(step, draft)) {
      setShowErrors(true)
      return
    }
    if (step === STEPS.length - 1) {
      // 순수 UI 데모 — 저장 없이 복귀만 한다(FR-016)
      exitToAlarmPage()
      return
    }
    setShowErrors(false)
    setStep((current) => current + 1)
  }

  const handlePrev = () => {
    setShowErrors(false)
    setStep((current) => Math.max(0, current - 1))
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 gap-6 overflow-y-auto px-6">
        <div className="w-[224px] shrink-0 border-r border-gray-50 pt-1">
          <Stepper step={step} steps={STEPS} />
        </div>
        <div className="min-w-0 flex-1 pb-10">
          {step === 0 && <WizardStepTarget draft={draft} onPatch={patchDraft} showErrors={showErrors} />}
          {step === 1 && <WizardStepCondition draft={draft} onPatch={patchDraft} showErrors={showErrors} />}
          {step === 2 && <WizardStepTransfer draft={draft} onPatch={patchDraft} showErrors={showErrors} />}
          {step === 3 && <WizardStepSummary draft={draft} />}
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-gray-50 p-6">
        <Button color="secondary" size="large" onClick={exitToAlarmPage}>
          취소
        </Button>
        <div className="flex items-center gap-1.5">
          <Button color="tertiary" size="large" disabled={step === 0} onClick={handlePrev}>
            이전
          </Button>
          <Button color="primary" size="large" onClick={handleNext}>
            {step === STEPS.length - 1 ? '생성' : '다음'}
          </Button>
        </div>
      </div>
    </div>
  )
}
