import { Button } from '@innogrid/ui'
import { useNavigate, useParams } from 'react-router-dom'
import SchedulerForm from '../../features/diagnostics-scheduler/components/SchedulerForm'
import { fixtureSchedulerRepository } from '../../features/diagnostics-scheduler/mocks/fixtureSchedulerRepository'
import type { SchedulerRepository } from '../../features/diagnostics-scheduler/repository/schedulerRepository'
import type { Scheduler, SchedulerDraft } from '../../features/diagnostics-scheduler/types/scheduler'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-031, ui-contract). */
const schedulerRepository: SchedulerRepository = fixtureSchedulerRepository

function draftFromScheduler(scheduler: Scheduler): SchedulerDraft {
  return {
    id: scheduler.id,
    name: scheduler.name,
    resourceType: scheduler.resourceType,
    cronExpression: scheduler.cronExpression,
    autoRun: scheduler.autoRun,
    enabled: scheduler.enabled,
    description: scheduler.description,
  }
}

interface SchedulerFormPageProps {
  mode: 'create' | 'edit'
}

/**
 * 스케줄러 생성/편집 폼 페이지 (Figma 10:118351, specs/017 US3·US6).
 * 생성 `/diagnostics/scheduler/create` · 편집 `/diagnostics/scheduler/:schedulerId/edit`.
 * 생성 완료 → 생성된 상세, 편집 완료 → 해당 상세로 이동한다(FR-016/024, Clarifications).
 */
export default function SchedulerFormPage({ mode }: SchedulerFormPageProps) {
  const navigate = useNavigate()
  const { schedulerId } = useParams()
  const editingScheduler =
    mode === 'edit' && schedulerId !== undefined
      ? (schedulerRepository.get(schedulerId) ?? null)
      : null

  // 편집 대상이 fixture에 없음(직접 URL 접근·세션 초기화) — 안내 후 목록 복귀 동선(FR-022)
  if (mode === 'edit' && editingScheduler === null) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 px-6 pb-6">
        <p className="text-[13px] font-medium text-gray-600">
          존재하지 않는 스케줄러입니다. 목록에서 스케줄러를 선택해주세요.
        </p>
        <Button color="secondary" onClick={() => navigate('/diagnostics/scheduler')}>
          목록으로
        </Button>
      </div>
    )
  }

  const handleSubmit = (draft: SchedulerDraft) => {
    if (mode === 'create') {
      const created = schedulerRepository.create(draft)
      navigate(`/diagnostics/scheduler/${created.id}`)
      return
    }
    if (editingScheduler !== null) {
      const updated = schedulerRepository.update(editingScheduler.id, draft)
      navigate(`/diagnostics/scheduler/${updated?.id ?? editingScheduler.id}`)
    }
  }

  const handleCancel = () => {
    if (mode === 'edit' && editingScheduler !== null) {
      navigate(`/diagnostics/scheduler/${editingScheduler.id}`)
      return
    }
    navigate('/diagnostics/scheduler')
  }

  return (
    <SchedulerForm
      mode={mode}
      initialDraft={editingScheduler !== null ? draftFromScheduler(editingScheduler) : undefined}
      existingIds={schedulerRepository.list().map((scheduler) => scheduler.id)}
      onSubmit={handleSubmit}
      onCancel={handleCancel}
    />
  )
}
