import type { ReactNode } from 'react'
import { LEVEL_LABELS } from '../model/labels'
import { RESOURCE_TYPE_OPTIONS } from '../model/options'
import type { PolicyDraft } from '../types/alarm'
import PolicyRecipientTable from './PolicyRecipientTable'
import SectionTitle from './SectionTitle'

const LEVEL_DOT_CLASSES = {
  info: 'bg-status-good',
  warning: 'bg-status-warning',
  critical: 'bg-red-500',
} as const

function SummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <span className="w-[120px] shrink-0 text-[13px] font-semibold text-gray-900">{label}</span>
      <span className="min-w-0 flex-1 text-[13px] font-medium text-gray-600">{value}</span>
    </div>
  )
}

function SummaryBox({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3 rounded-md border border-gray-75 p-5">{children}</div>
}

interface WizardStepSummaryProps {
  draft: PolicyDraft
  /** 2단계 카탈로그에서 얻은 메트릭 라벨·단위(없으면 값 그대로) */
  metricLabel: string | null
  metricUnit: string | null
  /** 옵션 캐시 label 우선, 없으면 값(부모 AlarmPolicyWizardPage 가 계산) */
  roleLabel?: string
  deployZoneLabel?: string
}

/**
 * 마법사 4단계 — 요약 (Figma 24:74463). 1~3단계 입력값을 그대로 표시한다(SC-003).
 * 조건 지속 시간은 입력 UI 가 없어 '즉시'(durationSeconds 0) — 편집 보존 값이 0 이 아니면 초 단위로 표시
 * (ALARM-API-UI-DIFF-024·037 은 alarmMapper.toPolicyRequest 참조).
 */
export default function WizardStepSummary({ draft, metricLabel, metricUnit, roleLabel, deployZoneLabel }: WizardStepSummaryProps) {
  const scopeText = draft.targetScope === 'all' ? '전체' : '개별'
  const targetText = draft.targetScope === 'all' ? '전체' : draft.targetIds.join(', ') || '-'
  const unitText = metricUnit === null ? '' : metricUnit
  const conditionText =
    draft.threshold !== null && draft.operator !== null ? `${draft.threshold}${unitText} ${draft.operator} 시` : '-'
  const channelsText =
    [draft.channels.email ? 'Email' : null, draft.channels.sms ? 'SMS' : null].filter((channel) => channel !== null).join(' / ') ||
    '-'
  const resourceTypeText = RESOURCE_TYPE_OPTIONS.find((option) => option.value === draft.resourceType)?.label ?? draft.resourceType ?? '-'
  const durationText =
    draft.preserve !== null && draft.preserve.durationSeconds > 0 ? `${draft.preserve.durationSeconds}초` : '즉시'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <SectionTitle>대상 선택</SectionTitle>
        <SummaryBox>
          <SummaryRow label="알람 종류" value={draft.kind === 'log' ? '로그 알람' : '메트릭 알람'} />
          <SummaryRow label="정책명" value={draft.name || '-'} />
          <SummaryRow label="역할" value={roleLabel ?? draft.role ?? '-'} />
          <SummaryRow label="배포영역" value={deployZoneLabel ?? draft.deployZone ?? '-'} />
          <SummaryRow label="대상 자원 유형" value={resourceTypeText} />
          {draft.targetScope === 'individual' && (
            <>
              <SummaryRow label="범위" value={scopeText} />
              <SummaryRow label="대상 자원" value={targetText} />
            </>
          )}
          <SummaryRow label="설명" value={draft.description || '-'} />
        </SummaryBox>
      </div>

      <div className="flex flex-col gap-3">
        <SectionTitle>조건 설정</SectionTitle>
        <SummaryBox>
          {draft.kind === 'log' ? (
            <>
              <SummaryRow label="로그 레벨" value={draft.logLevel === null ? '-' : LEVEL_LABELS[draft.logLevel]} />
              <SummaryRow label="키워드" value={draft.logKeyword.trim() || '-'} />
            </>
          ) : (
            <>
              <SummaryRow label="메트릭 유형" value={draft.metricType ?? '-'} />
              <SummaryRow label="메트릭" value={metricLabel ?? draft.metric ?? '-'} />
              <SummaryRow label="조건" value={conditionText} />
            </>
          )}
          <SummaryRow
            label="알람 레벨"
            value={
              <span className="flex items-center gap-1.5">
                <span className={`size-1.5 rounded-full ${LEVEL_DOT_CLASSES[draft.level]}`} />
                {LEVEL_LABELS[draft.level]}
              </span>
            }
          />
        </SummaryBox>
      </div>

      <div className="flex flex-col gap-3 mb-10">
        <SectionTitle>전송 설정</SectionTitle>
        <SummaryBox>
          <SummaryRow label="조건 지속 시간" value={durationText} />
          <SummaryRow label="알람 방식" value={channelsText} />
          <div className="pt-1">
            <PolicyRecipientTable recipients={draft.recipients} />
          </div>
        </SummaryBox>
      </div>
    </div>
  )
}
