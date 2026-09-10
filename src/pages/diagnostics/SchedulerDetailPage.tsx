import { useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertDialog, Button, Tabs } from '@innogrid/ui'
import SchedulerDetailGrid from '../../features/diagnostics-scheduler/components/SchedulerDetailGrid'
import SchedulerHistoryTable from '../../features/diagnostics-scheduler/components/SchedulerHistoryTable'
import SchedulerHistoryToolbar from '../../features/diagnostics-scheduler/components/SchedulerHistoryToolbar'
import { filterRuns } from '../../features/diagnostics-scheduler/model/schedulerPresentation'
import { fixtureSchedulerRepository } from '../../features/diagnostics-scheduler/mocks/fixtureSchedulerRepository'
import type { SchedulerRepository } from '../../features/diagnostics-scheduler/repository/schedulerRepository'
import ContentCard from '../../shared/components/ContentCard'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-031, ui-contract). */
const schedulerRepository: SchedulerRepository = fixtureSchedulerRepository

/**
 * 스케줄러 상세 (Figma 10:119383, specs/017 US5).
 *
 * - breadcrumb·타이틀은 라우트 handle로 AppLayout이 렌더한다.
 * - 상세 정보·실행 이력은 목록 하단 패널과 동일 구성 요소를 공유한다(FR-009/010/021).
 * - repository 구독으로 같은 세션의 편집·즉시 실행 변경이 즉시 반영된다(SC-003).
 */
export default function SchedulerDetailPage() {
  const navigate = useNavigate()
  const { schedulerId } = useParams()
  const schedulers = useSyncExternalStore(schedulerRepository.subscribe, schedulerRepository.list)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [historyKeyword, setHistoryKeyword] = useState('')
  const [historyPageResetKey, setHistoryPageResetKey] = useState(0)
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0)

  const scheduler = schedulers.find((item) => item.id === schedulerId) ?? null

  // 즉시 실행이 대상 객체를 교체하므로 scheduler 참조 변경으로 이력이 함께 갱신된다(FR-027).
  const runs = useMemo(
    () => (scheduler === null ? [] : schedulerRepository.listRuns(scheduler.id)),
    [scheduler],
  )
  const filteredRuns = useMemo(() => filterRuns(runs, historyKeyword), [runs, historyKeyword])

  // 존재하지 않는 schedulerId — 빈 상세 화면 대신 안내와 목록 동선(FR-022)
  if (scheduler === null) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 스케줄러입니다.</p>
        <Link to="/diagnostics/scheduler" className="text-[13px] text-status-positive underline">
          스케줄러 목록으로 이동
        </Link>
      </div>
    )
  }

  const handleHistorySearch = (keyword: string) => {
    setHistoryKeyword(keyword)
    setHistoryPageResetKey((key) => key + 1)
  }

  const handleHistoryRefresh = () => {
    setHistoryKeyword('')
    setHistoryRefreshKey((key) => key + 1)
  }

  const handleConfirmDelete = () => {
    schedulerRepository.remove(scheduler.id)
    setIsDeleteOpen(false)
    navigate('/diagnostics/scheduler')
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button
          color="secondary"
          onClick={() => navigate(`/diagnostics/scheduler/${scheduler.id}/edit`)}
        >
          편집
        </Button>
        <Button color="secondary" onClick={() => setIsDeleteOpen(true)}>
          삭제
        </Button>
        <Button color="secondary" onClick={() => schedulerRepository.runNow(scheduler.id)}>
          즉시 실행
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <SchedulerDetailGrid scheduler={scheduler} />
      </ContentCard>
      <div className="flex flex-col pt-2">
        <Tabs
          labels={['실행 이력']}
          components={[
            <div key="history" className="flex flex-col gap-4 pt-4">
              <SchedulerHistoryToolbar
                key={`history-toolbar-${historyRefreshKey}`}
                onSearch={handleHistorySearch}
                onClickRefresh={handleHistoryRefresh}
              />
              {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
              <div className="grid h-[520px]">
                <SchedulerHistoryTable
                  key={`history-table-${historyRefreshKey}`}
                  runs={filteredRuns}
                  filterApplied={historyKeyword.trim() !== ''}
                  pageResetKey={historyPageResetKey}
                />
              </div>
            </div>,
          ]}
        />
      </div>
      {isDeleteOpen && (
        <AlertDialog
          isOpen
          type="error"
          title="스케줄러 삭제"
          confirmButtonText="삭제"
          cancelButtonText="취소"
          onClickClose={() => setIsDeleteOpen(false)}
          onClickConfirm={handleConfirmDelete}
        >
          {`'${scheduler.name}' 스케줄러를 삭제하시겠습니까? 삭제된 스케줄러는 복구할 수 없습니다.`}
        </AlertDialog>
      )}
    </div>
  )
}
