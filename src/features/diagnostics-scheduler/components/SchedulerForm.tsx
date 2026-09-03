import { useState } from 'react'
import { Button, Input, Select, Switch, Textarea } from '@innogrid/ui'
import {
  emptySchedulerDraft,
  validateSchedulerDraft,
  type SchedulerDraftErrors,
} from '../model/schedulerValidation'
import { RESOURCE_TYPE_OPTIONS, type SchedulerDraft } from '../types/scheduler'
import CronHelpModal from './CronHelpModal'

interface OptionItem {
  label: string
  value: string
}

const RESOURCE_OPTIONS: OptionItem[] = RESOURCE_TYPE_OPTIONS.map((value) => ({
  value,
  label: value,
}))

/** 입력 필드 라벨 (010/012 FieldLabel 선례 — 017은 선택 필드가 있어 required 분기). */
function FieldLabel({ children, required = false }: { children: string; required?: boolean }) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

interface SchedulerFormProps {
  mode: 'create' | 'edit'
  initialDraft?: SchedulerDraft
  /** create 스케줄 ID 중복 검사용 — repository 조회는 페이지가 담당한다(FR-031). */
  existingIds: string[]
  onSubmit: (draft: SchedulerDraft) => void
  onCancel: () => void
}

/**
 * 스케줄러 생성/편집 폼 (Figma 10:118351 — 7필드 + 하단 취소/생성·저장, specs/017 US3·US6).
 * 검증 UX는 012 ReportForm 패턴: 제출 시도 전에는 오류 미표시(showErrors),
 * 제출 시 필드별 문구 표시 후 차단(FR-015). 실행 주기 placeholder의 Figma
 * 비밀번호 문구는 오기 판정 — '실행 주기를 입력해주세요.'로 표기(Clarifications).
 */
export default function SchedulerForm({
  mode,
  initialDraft,
  existingIds,
  onSubmit,
  onCancel,
}: SchedulerFormProps) {
  const [draft, setDraft] = useState<SchedulerDraft>(initialDraft ?? emptySchedulerDraft())
  const [showErrors, setShowErrors] = useState(false)
  const [isCronHelpOpen, setIsCronHelpOpen] = useState(false)

  const patch = (partial: Partial<SchedulerDraft>) =>
    setDraft((prev) => ({ ...prev, ...partial }))
  const errors: SchedulerDraftErrors = showErrors
    ? validateSchedulerDraft(draft, { mode, existingIds })
    : {}

  const handleSubmit = () => {
    const nextErrors = validateSchedulerDraft(draft, { mode, existingIds })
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
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>스케줄 ID</FieldLabel>
            <Input
              value={draft.id}
              onChange={(e) => patch({ id: e.target.value })}
              placeholder="스케줄 ID를 입력해주세요."
              customSize={{ width: '100%' }}
              // 스케줄 ID는 식별자 — edit에서 변경 불가(FR-023)
              disabled={mode === 'edit'}
              variant={errors.id ? 'err' : 'default'}
              errMessage={errors.id}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>스케줄명</FieldLabel>
            <Input
              value={draft.name}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="스케줄명을 입력해주세요."
              customSize={{ width: '100%' }}
              variant={errors.name ? 'err' : 'default'}
              errMessage={errors.name}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>리소스 종류</FieldLabel>
            <Select
              options={RESOURCE_OPTIONS}
              value={RESOURCE_OPTIONS.find((option) => option.value === draft.resourceType) ?? null}
              onChange={(next) => patch({ resourceType: next?.value ?? '' })}
              placeholder="리소스 종류를 입력해주세요."
              customSize={{ width: '100%' }}
              errMessage={errors.resourceType}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <FieldLabel required>실행 주기</FieldLabel>
              <Button color="secondary" size="small" onClick={() => setIsCronHelpOpen(true)}>
                자세히
              </Button>
            </div>
            <Input
              value={draft.cronExpression}
              onChange={(e) => patch({ cronExpression: e.target.value })}
              placeholder="실행 주기를 입력해주세요."
              customSize={{ width: '100%' }}
              variant={errors.cronExpression ? 'err' : 'default'}
              errMessage={errors.cronExpression}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <label htmlFor="scheduler-auto-run" className="text-[13px] font-semibold text-gray-900">
              자동 실행
            </label>
            <Switch
              id="scheduler-auto-run"
              checked={draft.autoRun}
              onCheckedChange={(checked) => patch({ autoRun: checked })}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <label htmlFor="scheduler-enabled" className="text-[13px] font-semibold text-gray-900">
              사용 여부
            </label>
            <Switch
              id="scheduler-enabled"
              checked={draft.enabled}
              onCheckedChange={(checked) => patch({ enabled: checked })}
            />
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>설명</FieldLabel>
            <Textarea
              value={draft.description}
              onChange={(e) => patch({ description: e.target.value })}
              placeholder="설명을 입력해주세요."
              customSize={{ width: '100%' }}
            />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-gray-50 p-6">
        <Button color="secondary" onClick={onCancel}>
          취소
        </Button>
        <Button color="primary" onClick={handleSubmit}>
          {mode === 'create' ? '생성' : '저장'}
        </Button>
      </div>
      <CronHelpModal isOpen={isCronHelpOpen} onClose={() => setIsCronHelpOpen(false)} />
    </div>
  )
}
