import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertDialog, Button, Tabs } from '@innogrid/ui'
import {
  SCHEDULE_ID_PATTERN,
  classifyScheduleError,
  schedulerErrorMessage,
} from '../../features/diagnostics-scheduler/api/schedulerQueries'
import SchedulerDetailGrid from '../../features/diagnostics-scheduler/components/SchedulerDetailGrid'
import SchedulerHistorySection from '../../features/diagnostics-scheduler/components/SchedulerHistorySection'
import { useDeleteSchedules, useRunScheduleNow } from '../../features/diagnostics-scheduler/hooks/useSchedulerMutations'
import { useScheduleQuery } from '../../features/diagnostics-scheduler/hooks/useSchedulerQueries'
import ContentCard from '../../shared/components/ContentCard'

function NotFoundMessage({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p className="text-[13px] text-gray-600">{text}</p>
      <Link to="/diagnostics/scheduler" className="text-[13px] text-status-positive underline">
        스케줄러 목록으로 이동
      </Link>
    </div>
  )
}

/**
 * 스케줄러 상세 (Figma 10:119383, specs/017 US5, Phase 2 API 연동).
 *
 * - breadcrumb·타이틀은 라우트 handle로 AppLayout이 렌더한다.
 * - SCHEDULER-API-UI-DIFF-022: `GET /scheduler/schedules/{id}`(useScheduleQuery, 목록 캐시 initialData). 직접 URL·새로고침 진입(FR-022).
 *   비숫자 id는 서버 400("기대 형식: Long") → 요청 없이 미존재 안내(DIFF-002).
 * - SCHEDULER-API-UI-DIFF-023: 로딩 / 미존재(404) / 권한(403) / 그 외 오류(다시 시도) / 성공 5상태 분기.
 * - SCHEDULER-API-UI-DIFF-019: 실행 이력은 SchedulerHistorySection(서버 페이지, 현재 페이지 검색) 공유(FR-021).
 * - SCHEDULER-API-UI-DIFF-016·017·018: 즉시 실행(사용 중지·실행 중 비활성)·삭제(성공 시 목록 이동). 결과는 025 공통 토스트.
 */
export default function SchedulerDetailPage() {
  const navigate = useNavigate()
  const { schedulerId = '' } = useParams()
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  const scheduleQuery = useScheduleQuery(schedulerId)
  const deleteSchedules = useDeleteSchedules()
  const runNow = useRunScheduleNow()

  if (!SCHEDULE_ID_PATTERN.test(schedulerId)) {
    return <NotFoundMessage text="존재하지 않는 스케줄러입니다." />
  }

  if (scheduleQuery.isPending) {
    return <p className="px-6 pb-6 text-[13px] text-gray-300">스케줄러 정보를 불러오는 중입니다.</p>
  }

  if (scheduleQuery.isError) {
    const kind = classifyScheduleError(scheduleQuery.error)
    if (kind === 'not-found' || kind === 'forbidden') {
      return <NotFoundMessage text={schedulerErrorMessage(scheduleQuery.error)} />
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

  // SCHEDULER-API-UI-DIFF-017: 사용 중지·실행 중은 서버 409 → 사전 비활성 + 툴팁. 편집은 실행 중에도 허용(Clarify Q4)
  const runBlockedReason = !scheduler.enabled
    ? '사용 여부가 꺼진 스케줄은 즉시 실행할 수 없습니다.'
    : scheduler.status === 'Running'
      ? '실행 중입니다.'
      : undefined

  const handleConfirmDelete = () => {
    if (deleteSchedules.isPending) return false
    deleteSchedules.mutate([scheduler.id], {
      onSuccess: () => {
        setIsDeleteOpen(false)
        navigate('/diagnostics/scheduler')
      },
    })
    return false
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" onClick={() => navigate(`/diagnostics/scheduler/${scheduler.id}/edit`)}>
          편집
        </Button>
        <Button color="secondary" disabled={deleteSchedules.isPending || runNow.isPending} onClick={() => setIsDeleteOpen(true)}>
          삭제
        </Button>
        <span title={runBlockedReason}>
          <Button
            color="secondary"
            disabled={runBlockedReason !== undefined || runNow.isPending || deleteSchedules.isPending}
            isLoading={runNow.isPending}
            onClick={() => {
              // SCHEDULER-API-UI-DIFF-016: 응답까지 pending·중복 클릭 차단. 결과는 응답 status로만 토스트
              if (!runNow.isPending) runNow.mutate(scheduler.id)
            }}
          >
            즉시 실행
          </Button>
        </span>
      </div>
      <ContentCard title="상세 정보">
        <SchedulerDetailGrid scheduler={scheduler} />
      </ContentCard>
      <div className="flex flex-col pt-2">
        <Tabs
          labels={['실행 이력']}
          components={[<SchedulerHistorySection key="history" schedulerId={scheduler.id} active height={520} />]}
        />
      </div>
      {isDeleteOpen && (
        <AlertDialog
          isOpen
          type="error"
          title="스케줄러 삭제"
          confirmButtonText="삭제"
          cancelButtonText="취소"
          onClickClose={() => {
            if (!deleteSchedules.isPending) setIsDeleteOpen(false)
          }}
          onClickConfirm={handleConfirmDelete}
        >
          {/* SCHEDULER-API-UI-DIFF-018: 대상 명시 + 서버 계약(이력 함께 삭제·실행 중 409) 안내 */}
          {`'${scheduler.name}' (${scheduler.scheduleKey}) 스케줄러를 삭제하시겠습니까? 실행 이력도 함께 삭제되며, 실행 중인 스케줄은 삭제할 수 없습니다. 삭제된 스케줄러는 복구할 수 없습니다.`}
        </AlertDialog>
      )}
    </div>
  )
}
