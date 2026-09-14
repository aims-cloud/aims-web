import { useState } from 'react'
import { Button, Input, Select, Switch, Textarea } from '@innogrid/ui'
import {
  CRON_FIELD_COUNT,
  emptySchedulerDraft,
  validateSchedulerDraft,
  type SchedulerDraftErrors,
} from '../model/schedulerValidation'
import type { CronPreview, ResourceTypeOption, SchedulerDraft } from '../types/scheduler'
import CronHelpModal from './CronHelpModal'

interface OptionItem {
  label: string
  value: string
}

/** 입력 필드 라벨 (010/012 FieldLabel 선례 — 017은 선택 필드가 있어 required 분기). */
function FieldLabel({ children, required = false }: { children: string; required?: boolean }) {
  return (
    <div className="flex items-start gap-0.5">
      <span className="text-[13px] font-semibold text-gray-900">{children}</span>
      {required && <span className="text-[13px] font-semibold text-red-500">*</span>}
    </div>
  )
}

/** SCHEDULER-API-UI-DIFF-012: `updateSchedule` — "스케줄 ID는 업무 키라 변경할 수 없습니다" */
const IMMUTABLE_HINT = '생성 후 변경할 수 없습니다.'
/** SCHEDULER-API-UI-DIFF-011: `enabled` description "끄면 자동 실행과 즉시 실행이 모두 막힌다" */
const ENABLED_HINT = '끄면 자동 실행과 즉시 실행이 모두 막힙니다.'

interface SchedulerFormProps {
  mode: 'create' | 'edit'
  initialDraft?: SchedulerDraft
  /** SCHEDULER-API-UI-DIFF-010: `GET /scheduler/workloads/resource-types` — 페이지가 조회해 주입 */
  resourceTypeOptions: ResourceTypeOption[]
  resourceTypesLoading?: boolean
  resourceTypesError?: boolean
  /** SCHEDULER-API-UI-DIFF-013: 실행 주기 blur 시 서버 검증 결과(미리보기) / 400 message. 입력 변경 시 부모가 초기화 */
  cronPreview: CronPreview | null
  cronPreviewError: string | null
  onValidateCron: (cronExpression: string) => void
  /** 실행 주기 입력 변경 시 이전 미리보기·오류를 비운다(다른 식의 결과가 남지 않게) */
  onChangeCron: () => void
  /** 요청 중 — 저장 버튼 로딩·닫기 차단(중복 제출 방지, FR-018) */
  isSubmitting: boolean
  onSubmit: (draft: SchedulerDraft) => void
  onCancel: () => void
}

/**
 * 스케줄러 생성/편집 폼 (Figma 10:118351 — 7필드 + 하단 취소/생성·저장, specs/017 US3·US6, Phase 2 API 연동).
 * 검증 UX는 012 ReportForm 패턴: 제출 시도 전에는 오류 미표시(showErrors), 제출 시 필드별 문구 표시 후 차단(FR-015).
 * SCHEDULER-API-UI-DIFF-012·013: 클라이언트 검증은 계약 문면(형식·길이·6필드)만 — 구문·간격·중복은 서버(미리보기 + 400/409 message).
 * SCHEDULER-API-UI-DIFF-011: Switch 기본 OFF(Figma) 유지, 항상 명시 boolean 전송. 사용 여부 아래 계약 안내 1줄.
 * SCHEDULER-API-UI-DIFF-014: 실패 시 부모가 이 컴포넌트를 유지해 draft가 보존된다(페이지 폼 — 리마운트 없음).
 * 실행 주기 placeholder의 Figma 비밀번호 문구는 오기 판정 — '실행 주기를 입력해주세요.'(Phase 1 Clarifications).
 */
export default function SchedulerForm({
  mode,
  initialDraft,
  resourceTypeOptions,
  resourceTypesLoading = false,
  resourceTypesError = false,
  cronPreview,
  cronPreviewError,
  onValidateCron,
  onChangeCron,
  isSubmitting,
  onSubmit,
  onCancel,
}: SchedulerFormProps) {
  const [draft, setDraft] = useState<SchedulerDraft>(initialDraft ?? emptySchedulerDraft())
  const [showErrors, setShowErrors] = useState(false)
  const [isCronHelpOpen, setIsCronHelpOpen] = useState(false)

  const isEdit = mode === 'edit'
  const patch = (partial: Partial<SchedulerDraft>) => setDraft((prev) => ({ ...prev, ...partial }))
  const errors: SchedulerDraftErrors = showErrors ? validateSchedulerDraft(draft, mode) : {}

  const resourceOptions: OptionItem[] = resourceTypeOptions.map((option) => ({ value: option.code, label: option.label }))
  // 편집 대상의 리소스 종류가 옵션 목록에 없어도(옵션 조회 오류 등) 현재 값을 잃지 않도록 표시용 옵션을 보강한다
  const selectedResource =
    resourceOptions.find((option) => option.value === draft.resourceType) ??
    (draft.resourceType !== '' ? { value: draft.resourceType, label: draft.resourceType } : null)

  const handleSubmit = () => {
    if (isSubmitting) return
    const nextErrors = validateSchedulerDraft(draft, mode)
    if (Object.keys(nextErrors).length > 0) {
      setShowErrors(true)
      return
    }
    onSubmit(draft)
  }

  const cronErrorMessage = errors.cronExpression ?? cronPreviewError ?? undefined

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-6">
        <div className="flex w-full max-w-[560px] flex-col gap-5 pb-10">
          <div className="flex flex-col gap-2.5">
            <FieldLabel required>스케줄 ID</FieldLabel>
            <Input
              value={draft.scheduleKey}
              onChange={(e) => patch({ scheduleKey: e.target.value })}
              placeholder="스케줄 ID를 입력해주세요."
              customSize={{ width: '100%' }}
              // SCHEDULER-API-UI-DIFF-012: 업무 키는 생성 후 불변 — edit에서 disabled + 안내, 요청에서 생략
              disabled={isEdit}
              description={isEdit ? IMMUTABLE_HINT : undefined}
              variant={errors.scheduleKey ? 'err' : 'default'}
              errMessage={errors.scheduleKey}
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
            {/* SCHEDULER-API-UI-DIFF-010: 서버 enum 옵션(API). 계약은 선택이지만 Figma 필수 표시 유지 */}
            <Select
              options={resourceOptions}
              value={selectedResource}
              onChange={(next) => patch({ resourceType: next?.value ?? '' })}
              placeholder={resourceTypesError ? '리소스 종류를 불러오지 못했습니다.' : '리소스 종류를 입력해주세요.'}
              isLoading={resourceTypesLoading}
              isError={resourceTypesError}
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
            {/* SCHEDULER-API-UI-DIFF-013: blur 시 서버 validateCron — 미리보기는 서버 localTime·timezone 그대로(브라우저 재계산 없음) */}
            <Input
              value={draft.cronExpression}
              onChange={(e) => {
                patch({ cronExpression: e.target.value })
                onChangeCron()
              }}
              onBlur={() => {
                // 클라이언트 규칙(6필드)을 통과한 식만 서버 검증 — 필드 수 오류는 요청 없이 즉시 표시
                const cron = draft.cronExpression.trim()
                if (cron !== '' && cron.split(/\s+/).length === CRON_FIELD_COUNT) onValidateCron(cron)
              }}
              placeholder="실행 주기를 입력해주세요."
              customSize={{ width: '100%' }}
              variant={cronErrorMessage ? 'err' : 'default'}
              errMessage={cronErrorMessage}
            />
            {cronPreview !== null && cronErrorMessage === undefined && cronPreview.nextRuns.length > 0 && (
              <p className="text-[13px] text-gray-600">
                다음 실행: {cronPreview.nextRuns.slice(0, 3).map((run) => `${run.localTime} (${run.dayOfWeek})`).join(', ')}
                {cronPreview.nextRuns.length > 3 ? ' …' : ''} · {cronPreview.timezone || 'Asia/Seoul'} 기준
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2.5">
            <label htmlFor="scheduler-auto-run" className="text-[13px] font-semibold text-gray-900">
              자동 실행
            </label>
            <Switch id="scheduler-auto-run" checked={draft.autoRun} onCheckedChange={(checked) => patch({ autoRun: checked })} />
          </div>
          <div className="flex flex-col gap-2.5">
            <label htmlFor="scheduler-enabled" className="text-[13px] font-semibold text-gray-900">
              사용 여부
            </label>
            <Switch id="scheduler-enabled" checked={draft.enabled} onCheckedChange={(checked) => patch({ enabled: checked })} />
            {/* SCHEDULER-API-UI-DIFF-011: 계약 description 그대로 안내 */}
            <p className="text-[13px] text-gray-400">{ENABLED_HINT}</p>
          </div>
          <div className="flex flex-col gap-2.5">
            <FieldLabel>설명</FieldLabel>
            <Textarea
              value={draft.description}
              onChange={(e) => patch({ description: e.target.value })}
              placeholder="설명을 입력해주세요."
              customSize={{ width: '100%' }}
            />
            {errors.description && <p className="text-xs text-red-500">{errors.description}</p>}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-1.5 border-t border-gray-50 p-6">
        <Button color="secondary" onClick={onCancel} disabled={isSubmitting}>
          취소
        </Button>
        <Button color="primary" onClick={handleSubmit} disabled={isSubmitting} isLoading={isSubmitting}>
          {isEdit ? '저장' : '생성'}
        </Button>
      </div>
      <CronHelpModal isOpen={isCronHelpOpen} onClose={() => setIsCronHelpOpen(false)} />
    </div>
  )
}
