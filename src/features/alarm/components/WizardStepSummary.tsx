import type { ReactNode } from 'react'
import type { PolicyDraft } from '../types/alarm'
import {
  METRIC_TYPE_OPTIONS,
  RESOURCE_TYPE_OPTIONS,
  TARGET_OPTIONS,
  WIZARD_ROLE_OPTIONS,
  WIZARD_ZONE_OPTIONS,
} from '../model/fixtures'
import { LEVEL_LABELS } from '../model/labels'
import PolicyRecipientTable from './PolicyRecipientTable'
import SectionTitle from './SectionTitle'

const LEVEL_DOT_CLASSES = {
  info: 'bg-status-good',
  warning: 'bg-status-warning',
  critical: 'bg-red-500',
} as const

function optionLabel(options: { value: string; label: string }[], value: string | null): string {
  return options.find((option) => option.value === value)?.label ?? '-'
}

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
}

/**
 * 마법사 4단계 — 요약 (Figma 24:74463).
 * 1~3단계 입력값을 그대로 표시한다(SC-003). 조건 지속 시간은 대응 입력이 없어
 * Figma 표기값 '즉시' 고정(research R-01f — 입력 UI를 발명하지 않는다).
 */
export default function WizardStepSummary({ draft }: WizardStepSummaryProps) {
  const scopeText = draft.targetScope === 'all' ? '전체' : '개별'
  const targetText =
    draft.targetScope === 'all'
      ? '전체'
      : draft.targetIds.map((id) => optionLabel(TARGET_OPTIONS, id)).join(', ') || '-'
  const conditionText =
    draft.threshold !== null && draft.operator !== null ? `${draft.threshold} ${draft.operator} 시` : '-'
  const channelsText =
    [draft.channels.email ? 'Email' : null, draft.channels.sms ? 'SMS' : null]
      .filter((channel) => channel !== null)
      .join(' / ') || '-'

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <SectionTitle>대상 선택</SectionTitle>
        <SummaryBox>
          <SummaryRow label="정책명" value={draft.name || '-'} />
          <SummaryRow label="역할" value={optionLabel(WIZARD_ROLE_OPTIONS, draft.role)} />
          <SummaryRow label="배포영역" value={optionLabel(WIZARD_ZONE_OPTIONS, draft.deployZone)} />
          <SummaryRow label="대상 자원 유형" value={optionLabel(RESOURCE_TYPE_OPTIONS, draft.resourceType)} />
          <SummaryRow label="범위" value={scopeText} />
          <SummaryRow label="대상 자원" value={targetText} />
          <SummaryRow label="설명" value={draft.description || '-'} />
        </SummaryBox>
      </div>

      <div className="flex flex-col gap-3">
        <SectionTitle>조건 설정</SectionTitle>
        <SummaryBox>
          <SummaryRow label="메트릭 유형" value={optionLabel(METRIC_TYPE_OPTIONS, draft.metricType)} />
          <SummaryRow label="메트릭" value={draft.metric ?? '-'} />
          <SummaryRow label="조건" value={conditionText} />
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
          <SummaryRow label="조건 지속 시간" value="즉시" />
          <SummaryRow label="알람 방식" value={channelsText} />
          <div className="pt-1">
            <PolicyRecipientTable recipients={draft.recipients} />
          </div>
        </SummaryBox>
      </div>
    </div>
  )
}
