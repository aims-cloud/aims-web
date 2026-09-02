import { useState } from 'react'
import { Button, DateField, Input, RadioGroupButton, Select, type DateValue } from '@innogrid/ui'
import type { ReportDraft, ReportFrequency, ReportKind, ReportResourceType } from '../types/report'
import { validateDraft, type DraftErrors } from '../model/reportValidation'
import { FREQUENCY_LABELS, KIND_LABELS, RESOURCE_TYPE_LABELS } from '../model/reportPresentation'
import ReportTargetSelector from './ReportTargetSelector'

interface OptionItem {
  label: string
  value: string
}

const KIND_OPTIONS: OptionItem[] = (Object.keys(KIND_LABELS) as ReportKind[]).map((value) => ({
  value,
  label: KIND_LABELS[value],
}))

const FREQUENCY_OPTIONS: OptionItem[] = (Object.keys(FREQUENCY_LABELS) as ReportFrequency[]).map(
  (value) => ({ value, label: FREQUENCY_LABELS[value] }),
)

const RESOURCE_TYPE_OPTIONS: OptionItem[] = (
  Object.keys(RESOURCE_TYPE_LABELS) as ReportResourceType[]
).map((value) => ({ value, label: RESOURCE_TYPE_LABELS[value] }))

const CHART_OPTIONS: OptionItem[] = [
  { label: '포함', value: 'include' },
  { label: '미포함', value: 'exclude' },
]

/** 입력 필드 라벨 (Figma 입력 필드_타이틀 — 010 FieldLabel 선례) */
function FieldLabel({ children }: { children: string }) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      <span className="text-[13px] font-semibold text-red-500">*</span>
    </div>
  )
}

function FieldError({ message }: { message: string | undefined }) {
  if (!message) return null
  return <span className="text-xs font-medium text-red-500">{message}</span>
}

interface ReportFormProps {
  mode: 'create' | 'edit'
  initialDraft: ReportDraft
  onSubmit: (draft: ReportDraft) => void
  onCancel: () => void
}

/**
 * 통합 보고서 생성/수정 폼 (Figma 10:97196 — 7필드 + 하단 취소/제출 푸터).
 * 검증 UX는 010 마법사 패턴: 제출 시도 전에는 오류 미표시(showErrors),
 * 제출 시 필드별 문구(색+텍스트, FR-020) 표시 후 차단(FR-012).
 */
export default function ReportForm({ mode, initialDraft, onSubmit, onCancel }: ReportFormProps) {
  const [draft, setDraft] = useState<ReportDraft>(initialDraft)
  const [showErrors, setShowErrors] = useState(false)

  const patch = (partial: Partial<ReportDraft>) => setDraft((prev) => ({ ...prev, ...partial }))
  const errors: DraftErrors = showErrors ? validateDraft(draft) : {}

  const handleSubmit = () => {
    const nextErrors = validateDraft(draft)
    if (Object.keys(nextErrors).length > 0) {
      setShowErrors(true)
      return
    }
    onSubmit(draft)
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-6">
        <div className="flex w-full max-w-[560px] flex-col gap-5 pb-10">
          <div className="flex w-[280px] flex-col gap-2.5">
            <FieldLabel>종류</FieldLabel>
            <Select
              options={KIND_OPTIONS}
              value={KIND_OPTIONS.find((option) => option.value === draft.kind) ?? null}
              onChange={(next) => patch({ kind: (next?.value as ReportKind | undefined) ?? null })}
              placeholder="선택해주세요."
              customSize={{ width: '100%' }}
              errMessage={errors.kind}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>주기</FieldLabel>
            <RadioGroupButton
              id="report-frequency"
              orientation="vertical"
              options={FREQUENCY_OPTIONS}
              value={draft.frequency ?? ''}
              onValueChange={(next: string) => patch({ frequency: next as ReportFrequency })}
            />
            <FieldError message={errors.frequency} />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>기간</FieldLabel>
            <div className="w-[280px]">
              <DateField
                isRange
                type="date"
                variant={errors.period ? 'err' : 'default'}
                startDate={draft.startDate as DateValue}
                endDate={draft.endDate as DateValue}
                onChange={([nextStart, nextEnd]) =>
                  patch({ startDate: nextStart, endDate: nextEnd })
                }
              />
            </div>
            {/* DateField에 errMessage prop 부재(011 R-8) — 문구 직접 표기 */}
            <FieldError message={errors.period} />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>제목</FieldLabel>
            <Input
              value={draft.title}
              onChange={(e) => patch({ title: e.target.value })}
              placeholder="제목을 입력해주세요."
              customSize={{ width: '100%' }}
              variant={errors.title ? 'err' : 'default'}
              errMessage={errors.title}
            />
          </div>
          <div className="flex w-[280px] flex-col gap-2.5">
            <FieldLabel>유형</FieldLabel>
            <Select
              options={RESOURCE_TYPE_OPTIONS}
              value={
                RESOURCE_TYPE_OPTIONS.find((option) => option.value === draft.resourceType) ?? null
              }
              onChange={(next) =>
                patch({ resourceType: (next?.value as ReportResourceType | undefined) ?? null })
              }
              placeholder="선택해주세요."
              customSize={{ width: '100%' }}
              errMessage={errors.resourceType}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>대상</FieldLabel>
            <ReportTargetSelector
              targetIds={draft.targetIds}
              onChange={(targetIds) => patch({ targetIds })}
            />
            <FieldError message={errors.targetIds} />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>차트</FieldLabel>
            <RadioGroupButton
              id="report-include-charts"
              orientation="vertical"
              options={CHART_OPTIONS}
              value={draft.includeCharts === null ? '' : draft.includeCharts ? 'include' : 'exclude'}
              onValueChange={(next: string) => patch({ includeCharts: next === 'include' })}
            />
            <FieldError message={errors.includeCharts} />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-gray-50 p-6">
        <Button color="secondary" onClick={onCancel}>
          취소
        </Button>
        <Button color="primary" onClick={handleSubmit}>
          {mode === 'create' ? '생성' : '수정'}
        </Button>
      </div>
    </div>
  )
}
