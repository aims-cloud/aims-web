import { useState } from 'react'
import { RadioGroupButton, Select } from '@innogrid/ui'
import { CHART_COLORS, LineChart } from '@innogrid/ui/charts'
import type { AlarmLevel, OptionItem, PolicyDraft } from '../types/alarm'
import {
  METRIC_OPTIONS,
  METRIC_TYPE_OPTIONS,
  OPERATOR_OPTIONS,
  PREVIEW_PERIOD_OPTIONS,
  PREVIEW_SERIES,
  THRESHOLD_OPTIONS,
} from '../model/fixtures'

function FieldLabel({ children, required = false }: { children: string; required?: boolean }) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

function findOption(options: OptionItem[], value: string | null): OptionItem | null {
  return options.find((option) => option.value === value) ?? null
}

const LEVEL_CHOICES = [
  { label: '정보', value: 'info' },
  { label: '주의', value: 'warning' },
  { label: '심각', value: 'critical' },
]

interface WizardStepConditionProps {
  draft: PolicyDraft
  onPatch: (patch: Partial<PolicyDraft>) => void
  showErrors: boolean
}

/**
 * 마법사 2단계 — 조건 설정 (Figma 24:74178·24:74245).
 * 미리보기는 유형·메트릭 선택 전 빈 상태, 선택 후 고정 시계열 차트(PREVIEW_SERIES —
 * 실시간 조회 없음 FR-026).
 */
export default function WizardStepCondition({ draft, onPatch, showErrors }: WizardStepConditionProps) {
  const [previewPeriod, setPreviewPeriod] = useState<OptionItem | null>(null)
  const metricOptions = draft.metricType !== null ? (METRIC_OPTIONS[draft.metricType] ?? []) : []
  const previewReady = draft.metricType !== null && draft.metric !== null

  return (
    <div className="flex w-[560px] flex-col gap-5">
      <div className="flex flex-col gap-2.5">
        <FieldLabel>메트릭 선택</FieldLabel>
        <div className="flex flex-col gap-4 rounded-md border border-gray-75 p-5">
          <div className="flex gap-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <FieldLabel required>유형</FieldLabel>
              <Select
                options={METRIC_TYPE_OPTIONS}
                value={findOption(METRIC_TYPE_OPTIONS, draft.metricType)}
                onChange={(next) => onPatch({ metricType: next?.value ?? null, metric: null })}
                placeholder="선택해주세요."
                errMessage={showErrors && draft.metricType === null ? '유형을 선택해주세요.' : undefined}
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <FieldLabel required>메트릭</FieldLabel>
              <Select
                options={metricOptions}
                value={findOption(metricOptions, draft.metric)}
                onChange={(next) => onPatch({ metric: next?.value ?? null })}
                placeholder="선택해주세요."
                errMessage={showErrors && draft.metric === null ? '메트릭을 선택해주세요.' : undefined}
              />
            </div>
          </div>
          {previewReady ? (
            <div className="flex flex-col gap-3 rounded-md border border-gray-75 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-900">{draft.metric}</span>
                <Select
                  options={PREVIEW_PERIOD_OPTIONS}
                  value={previewPeriod}
                  onChange={setPreviewPeriod}
                  placeholder="선택해주세요."
                  customSize={{ width: 180 }}
                />
              </div>
              <div className="h-[150px]">
                <LineChart<{ time: string; value: number }>
                  data={PREVIEW_SERIES}
                  categoryKey="time"
                  valueKeys={['value']}
                  valueConfig={{
                    value: { name: draft.metric ?? '', color: CHART_COLORS.light[0], showSymbol: false },
                  }}
                  valueDomain={[0, 100]}
                />
              </div>
            </div>
          ) : (
            <div className="flex h-[130px] items-center justify-center rounded-md bg-gray-10">
              <span className="text-[13px] font-medium text-gray-300">유형과 메트릭을 선택해주세요.</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 mb-10">
        <FieldLabel>조건</FieldLabel>
        <div className="flex flex-col gap-4 rounded-md border border-gray-75 p-5">
          <div className="flex gap-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <FieldLabel required>임계값</FieldLabel>
              <Select
                options={THRESHOLD_OPTIONS}
                value={findOption(THRESHOLD_OPTIONS, draft.threshold)}
                onChange={(next) => onPatch({ threshold: next?.value ?? null })}
                placeholder="선택해주세요."
                errMessage={showErrors && draft.threshold === null ? '임계값을 선택해주세요.' : undefined}
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <FieldLabel required>연산자</FieldLabel>
              <Select
                options={OPERATOR_OPTIONS}
                value={findOption(OPERATOR_OPTIONS, draft.operator)}
                onChange={(next) => onPatch({ operator: next?.value ?? null })}
                placeholder="선택해주세요."
                errMessage={showErrors && draft.operator === null ? '연산자를 선택해주세요.' : undefined}
              />
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>알람 레벨</FieldLabel>
            <RadioGroupButton
              id="alarm-level"
              orientation="vertical"
              options={LEVEL_CHOICES}
              value={draft.level}
              onValueChange={(next: string) => onPatch({ level: next as AlarmLevel })}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
