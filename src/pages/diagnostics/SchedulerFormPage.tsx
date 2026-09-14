import { useState } from 'react'
import { Button } from '@innogrid/ui'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '../../shared/api'
import {
  SCHEDULE_ID_PATTERN,
  classifyScheduleError,
  schedulerErrorMessage,
} from '../../features/diagnostics-scheduler/api/schedulerQueries'
import SchedulerForm from '../../features/diagnostics-scheduler/components/SchedulerForm'
import {
  useCreateSchedule,
  useUpdateSchedule,
  useValidateCron,
} from '../../features/diagnostics-scheduler/hooks/useSchedulerMutations'
import { useResourceTypesQuery, useScheduleQuery } from '../../features/diagnostics-scheduler/hooks/useSchedulerQueries'
import type { CronPreview, Scheduler, SchedulerDraft } from '../../features/diagnostics-scheduler/types/scheduler'

function draftFromScheduler(scheduler: Scheduler): SchedulerDraft {
  return {
    scheduleKey: scheduler.scheduleKey,
    name: scheduler.name,
    resourceType: scheduler.resourceType ?? '',
    cronExpression: scheduler.cronExpression,
    autoRun: scheduler.autoRun,
    enabled: scheduler.enabled,
    description: scheduler.description,
  }
}

function NotFoundMessage({ text, onBack }: { text: string; onBack: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 px-6 pb-6">
      <p className="text-[13px] font-medium text-gray-600">{text}</p>
      <Button color="secondary" onClick={onBack}>
        목록으로
      </Button>
    </div>
  )
}

interface CronValidationState {
  preview: CronPreview | null
  error: string | null
}

/**
 * 폼 + 리소스 종류·Cron 검증 연결. 편집은 대상 id에 묶인 useUpdateSchedule을 쓰므로 별도 컴포넌트로 분리한다.
 * SCHEDULER-API-UI-DIFF-013: 실행 주기 blur → `POST /validate-cron`. 200 → 미리보기(서버 localTime·timezone 그대로), 400 → 서버 message 인라인.
 *   네트워크·5xx는 미리보기 실패 문구만(제출은 서버 create/update 400이 최종 판정). 토스트 없음.
 * SCHEDULER-API-UI-DIFF-014: 실패 시 폼을 리마운트하지 않아 draft가 유지된다. 성공 콜백에서만 서버 PK로 상세 이동(FR-016/024).
 */
function SchedulerFormConnector({
  mode,
  initialDraft,
  isSubmitting,
  onSubmit,
  onCancel,
}: {
  mode: 'create' | 'edit'
  initialDraft?: SchedulerDraft
  isSubmitting: boolean
  onSubmit: (draft: SchedulerDraft) => void
  onCancel: () => void
}) {
  const resourceTypesQuery = useResourceTypesQuery()
  const validateCron = useValidateCron()
  const [cronValidation, setCronValidation] = useState<CronValidationState>({ preview: null, error: null })

  const handleValidateCron = (cronExpression: string) => {
    // 같은 식을 다시 blur하면 재요청하지 않는다(응답 재사용)
    if (cronValidation.preview?.cronExpression === cronExpression) return
    validateCron.mutate(cronExpression, {
      onSuccess: (preview) => setCronValidation({ preview, error: null }),
      onError: (error) => {
        const message =
          error instanceof ApiError && error.status === 400 && error.message !== ''
            ? error.message
            : '실행 주기 미리보기를 확인하지 못했습니다. 저장 시 서버가 다시 검증합니다.'
        setCronValidation({ preview: null, error: message })
      },
    })
  }

  return (
    <SchedulerForm
      mode={mode}
      initialDraft={initialDraft}
      resourceTypeOptions={resourceTypesQuery.data ?? []}
      resourceTypesLoading={resourceTypesQuery.isPending}
      resourceTypesError={resourceTypesQuery.isError}
      cronPreview={cronValidation.preview}
      cronPreviewError={cronValidation.error}
      onValidateCron={handleValidateCron}
      onChangeCron={() => setCronValidation({ preview: null, error: null })}
      isSubmitting={isSubmitting}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  )
}

function CreateSchedulerPage() {
  const navigate = useNavigate()
  const createSchedule = useCreateSchedule()
  return (
    <SchedulerFormConnector
      mode="create"
      isSubmitting={createSchedule.isPending}
      onSubmit={(draft) => {
        if (createSchedule.isPending) return
        // SCHEDULER-API-UI-DIFF-002: 생성 응답의 서버 PK로 상세 이동(업무 키 아님)
        createSchedule.mutate(draft, { onSuccess: (created) => navigate(`/diagnostics/scheduler/${created.id}`) })
      }}
      onCancel={() => navigate('/diagnostics/scheduler')}
    />
  )
}

function EditSchedulerPage({ schedulerId }: { schedulerId: string }) {
  const navigate = useNavigate()
  const scheduleQuery = useScheduleQuery(schedulerId)
  const updateSchedule = useUpdateSchedule(schedulerId)

  if (!SCHEDULE_ID_PATTERN.test(schedulerId)) {
    return <NotFoundMessage text="존재하지 않는 스케줄러입니다. 목록에서 스케줄러를 선택해주세요." onBack={() => navigate('/diagnostics/scheduler')} />
  }
  if (scheduleQuery.isPending) {
    return <p className="px-6 pb-6 text-[13px] text-gray-300">스케줄러 정보를 불러오는 중입니다.</p>
  }
  if (scheduleQuery.isError) {
    const kind = classifyScheduleError(scheduleQuery.error)
    if (kind === 'not-found' || kind === 'forbidden') {
      return <NotFoundMessage text={schedulerErrorMessage(scheduleQuery.error)} onBack={() => navigate('/diagnostics/scheduler')} />
    }
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p role="alert" className="text-[13px] text-red-500">
          {schedulerErrorMessage(scheduleQuery.error)}
        </p>
        <Button color="secondary" onClick={() => void scheduleQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  const scheduler = scheduleQuery.data
  return (
    // key: 대상이 바뀌면 draft를 다시 채운다. 재조회로 같은 id의 데이터가 갱신되어도 입력 중 draft는 덮어쓰지 않는다
    <SchedulerFormConnector
      key={scheduler.id}
      mode="edit"
      initialDraft={draftFromScheduler(scheduler)}
      isSubmitting={updateSchedule.isPending}
      onSubmit={(draft) => {
        if (updateSchedule.isPending) return
        updateSchedule.mutate(draft, { onSuccess: (updated) => navigate(`/diagnostics/scheduler/${updated.id}`) })
      }}
      onCancel={() => navigate(`/diagnostics/scheduler/${scheduler.id}`)}
    />
  )
}

interface SchedulerFormPageProps {
  mode: 'create' | 'edit'
}

/**
 * 스케줄러 생성/편집 폼 페이지 (Figma 10:118351, specs/017 US3·US6, Phase 2 API 연동).
 * 생성 `/diagnostics/scheduler/create` · 편집 `/diagnostics/scheduler/:schedulerId/edit`(직접 URL·새로고침 진입 — useScheduleQuery, FR-022).
 * SCHEDULER-API-UI-DIFF-012·015: 편집은 `PUT /{id}` — scheduleId 생략(불변), 폼 밖 필드는 생략해 서버 기존 값 유지.
 */
export default function SchedulerFormPage({ mode }: SchedulerFormPageProps) {
  const { schedulerId = '' } = useParams()
  if (mode === 'create') return <CreateSchedulerPage />
  return <EditSchedulerPage schedulerId={schedulerId} />
}
