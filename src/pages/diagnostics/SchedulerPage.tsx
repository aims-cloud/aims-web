import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertDialog, useTableSelection, type RowSelection } from '@innogrid/ui'
import SchedulerBottomPanel from '../../features/diagnostics-scheduler/components/SchedulerBottomPanel'
import SchedulerTable from '../../features/diagnostics-scheduler/components/SchedulerTable'
import SchedulerToolbar from '../../features/diagnostics-scheduler/components/SchedulerToolbar'
import { filterSchedulers } from '../../features/diagnostics-scheduler/model/schedulerPresentation'
import { fixtureSchedulerRepository } from '../../features/diagnostics-scheduler/mocks/fixtureSchedulerRepository'
import type { SchedulerRepository } from '../../features/diagnostics-scheduler/repository/schedulerRepository'
import type { Scheduler } from '../../features/diagnostics-scheduler/types/scheduler'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-031, ui-contract). */
const schedulerRepository: SchedulerRepository = fixtureSchedulerRepository

/**
 * 지능형 예측 진단 > 스케줄러 목록 (Figma 10:115852, specs/017-diagnostics-scheduler).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 생성·편집·삭제·즉시 실행은 fixture repository 세션 상태를 변경한다 —
 *   구독으로 목록·하단 패널·상세에 즉시 반영(SC-003).
 */
export default function SchedulerPage() {
  const navigate = useNavigate()
  const schedulers = useSyncExternalStore(schedulerRepository.subscribe, schedulerRepository.list)
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  // 새로고침 시 툴바·표를 재마운트해 검색 입력·정렬·페이지를 초기화한다(011 선례, FR-028).
  const [refreshKey, setRefreshKey] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState<Scheduler | null>(null)

  // 참조 고정 — 매 렌더 새 배열이면 Table(tanstack)이 pageIndex를 자동 리셋한다(013 교훈).
  const filtered = useMemo(
    () => filterSchedulers(schedulers, searchKeyword),
    [schedulers, searchKeyword],
  )
  const filterApplied = searchKeyword.trim() !== ''

  // 단일 선택 — 검색 결과에서 제외되거나 삭제된 선택은 해제한다(FR-012).
  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedScheduler = filtered.find((scheduler) => scheduler.id === selectedId) ?? null

  // 즉시 실행은 대상 스케줄러 객체를 교체하므로(fixture) selectedScheduler 참조 변경으로
  // 이력이 함께 갱신된다(FR-027). useMemo 참조 고정은 tanstack pageIndex 리셋 방지(013 교훈).
  const selectedRuns = useMemo(
    () => (selectedScheduler === null ? [] : schedulerRepository.listRuns(selectedScheduler.id)),
    [selectedScheduler],
  )

  useEffect(() => {
    if (selectedId !== null && selectedScheduler === null) {
      setRowSelection({})
    }
  }, [selectedId, selectedScheduler, setRowSelection])

  // 같은 Row 재클릭은 선택 유지. 설치본 Table은 다른 Row 클릭 시 객체 {}로 먼저
  // 해제한 뒤 함수 updater로 새 선택을 넣는다(015 dist 검증) — 객체 전달은 그대로
  // 적용하고, 함수 updater가 만든 빈 선택(재클릭 토글 해제)만 무시한다.
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      if (typeof updater !== 'function') return updater
      const next = updater(prev)
      const hasSelection = Object.values(next).some(Boolean)
      return hasSelection ? next : prev
    })
  }

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    setPageResetKey((key) => key + 1)
  }

  /** 새로고침 — 검색어·정렬·페이지·선택·하단 탭 상태를 초기 상태로 복원(FR-028). */
  const handleRefresh = () => {
    setSearchKeyword('')
    setRowSelection({})
    setRefreshKey((key) => key + 1)
  }

  /** 삭제 확인 — fixture에서 제거하고 선택·하단 패널을 해제한다(FR-025). */
  const handleConfirmDelete = (target: Scheduler) => {
    schedulerRepository.remove(target.id)
    setDeleteTarget(null)
    setRowSelection({})
  }

  /** 즉시 실행 — 실제 작업 없이 결정적 fixture 이력 1건 추가(FR-026/027). */
  const handleRunNow = () => {
    if (selectedScheduler !== null) {
      schedulerRepository.runNow(selectedScheduler.id)
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <SchedulerToolbar
        key={`toolbar-${refreshKey}`}
        hasSelection={selectedScheduler !== null}
        onClickCreate={() => navigate('/diagnostics/scheduler/create')}
        onClickEdit={() => {
          if (selectedScheduler !== null) {
            navigate(`/diagnostics/scheduler/${selectedScheduler.id}/edit`)
          }
        }}
        onClickDelete={() => setDeleteTarget(selectedScheduler)}
        onClickRunNow={handleRunNow}
        onSearch={handleSearch}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
      <div className="grid h-[520px] shrink-0">
        <SchedulerTable
          key={`table-${refreshKey}`}
          schedulers={filtered}
          filterApplied={filterApplied}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
        />
      </div>
      {selectedScheduler !== null && (
        // key={id}: Row 변경 시 상세 탭 복귀·이력 검색·페이지 초기화(FR-008, Clarifications)
        <SchedulerBottomPanel
          key={selectedScheduler.id}
          scheduler={selectedScheduler}
          runs={selectedRuns}
          onClickDetail={(scheduler) => navigate(`/diagnostics/scheduler/${scheduler.id}`)}
        />
      )}
      {deleteTarget !== null && (
        <AlertDialog
          isOpen
          type="error"
          title="스케줄러 삭제"
          confirmButtonText="삭제"
          cancelButtonText="취소"
          onClickClose={() => setDeleteTarget(null)}
          onClickConfirm={() => handleConfirmDelete(deleteTarget)}
        >
          {`'${deleteTarget.name}' 스케줄러를 삭제하시겠습니까? 삭제된 스케줄러는 복구할 수 없습니다.`}
        </AlertDialog>
      )}
    </div>
  )
}
