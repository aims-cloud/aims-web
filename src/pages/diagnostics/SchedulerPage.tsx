import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertDialog, useTableSelection, type RowSelection } from '@innogrid/ui'
import { schedulerErrorMessage } from '../../features/diagnostics-scheduler/api/schedulerQueries'
import SchedulerBottomPanel from '../../features/diagnostics-scheduler/components/SchedulerBottomPanel'
import SchedulerTable from '../../features/diagnostics-scheduler/components/SchedulerTable'
import SchedulerToolbar from '../../features/diagnostics-scheduler/components/SchedulerToolbar'
import { useDeleteSchedules, useRunScheduleNow } from '../../features/diagnostics-scheduler/hooks/useSchedulerMutations'
import { useSchedulesQuery } from '../../features/diagnostics-scheduler/hooks/useSchedulerQueries'
import {
  DEFAULT_LIST_SORT,
  INITIAL_LIST_QUERY,
  withKeyword,
  withPage,
  withSort,
} from '../../features/diagnostics-scheduler/model/schedulerQuery'
import type { Scheduler, SchedulerListQuery } from '../../features/diagnostics-scheduler/types/scheduler'

/**
 * 지능형 예측 진단 > 스케줄러 목록 (Figma 10:115852, specs/017-diagnostics-scheduler Phase 2 API 연동).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - SCHEDULER-API-UI-DIFF-001·005: fixture ↔ `GET /scheduler/schedules` → useSchedulesQuery. 검색·정렬·페이지·전체 건수가
 *   전부 서버 파라미터(listQuery = query key). 클라이언트 필터·페이지 없음. fixture fallback 없음.
 * - SCHEDULER-API-UI-DIFF-009: 자동 재조회 없음 — 새로고침 = 조건 초기화 + 재조회(FR-028).
 * - SCHEDULER-API-UI-DIFF-002·006·007: 선택·라우트·삭제는 서버 PK `id`. 선택은 현재 페이지 응답에서 파생(응답에 없으면 해제, FR-012).
 *   새로고침 = 조건 초기값 복귀 + 재조회 + 선택·툴바 초기화.
 * - SCHEDULER-API-UI-DIFF-016·017·018: 즉시 실행·삭제는 mutation. 실패 시 다이얼로그 유지, 성공 시에만 선택 정리.
 */
export default function SchedulerPage() {
  const navigate = useNavigate()
  const { rowSelection, setRowSelection } = useTableSelection()
  const [listQuery, setListQuery] = useState<SchedulerListQuery>(INITIAL_LIST_QUERY)
  // 새로고침 시 툴바를 재마운트해 검색 입력을 초기화한다(011 선례, FR-028).
  const [toolbarKey, setToolbarKey] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState<Scheduler | null>(null)

  const schedulesQuery = useSchedulesQuery(listQuery)
  const deleteSchedules = useDeleteSchedules()
  const runNow = useRunScheduleNow()

  // 재조회 실패 시 이전 행을 정상처럼 두지 않고 오류 상태만 표시한다(DIFF-023)
  const schedulers = schedulesQuery.isError ? [] : (schedulesQuery.data?.items ?? [])
  const filterApplied = listQuery.keyword !== undefined

  // SCHEDULER-API-UI-DIFF-006: 단일 선택 — 현재 페이지 응답에 없는 선택(삭제·다른 페이지·검색 제외)은 파생적으로 해제된다(FR-012).
  //   서버 필터라 사전 판정이 불가능해 응답 도착 후 items 기준으로 판정한다.
  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedScheduler = schedulers.find((scheduler) => scheduler.id === selectedId) ?? null

  // 같은 Row 재클릭은 선택 유지. 설치본 Table은 다른 Row 클릭 시 객체 {}로 먼저
  // 해제한 뒤 함수 updater로 새 선택을 넣는다(015 dist 검증) — 함수 updater가 만든 빈 선택(재클릭 토글 해제)만 무시한다.
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      if (typeof updater !== 'function') return updater
      const next = updater(prev)
      const hasSelection = Object.values(next).some(Boolean)
      return hasSelection ? next : prev
    })
  }

  const handleSearch = (keyword: string) => {
    setListQuery((prev) => withKeyword(prev, keyword))
    setRowSelection({})
  }

  /** SCHEDULER-API-UI-DIFF-007: 새로고침 — 검색어·정렬·페이지·선택·하단 탭을 초기화하고 서버를 다시 조회한다(FR-028, DIFF-009). */
  const handleRefresh = () => {
    setListQuery(INITIAL_LIST_QUERY)
    setRowSelection({})
    setToolbarKey((key) => key + 1)
    void schedulesQuery.refetch()
  }

  /** SCHEDULER-API-UI-DIFF-018: 삭제 — 성공 시에만 다이얼로그 닫기·선택 해제. 409(실행 중)·오류는 공통 토스트, 다이얼로그 유지 */
  const handleConfirmDelete = (target: Scheduler) => {
    if (deleteSchedules.isPending) return false
    deleteSchedules.mutate([target.id], {
      onSuccess: () => {
        setDeleteTarget(null)
        setRowSelection({})
      },
    })
    return false
  }

  /** SCHEDULER-API-UI-DIFF-016: 즉시 실행 — 응답까지 pending, 중복 클릭 차단. 결과 토스트는 응답 status로만 판정 */
  const handleRunNow = () => {
    if (selectedScheduler === null || runNow.isPending) return
    runNow.mutate(selectedScheduler.id)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <SchedulerToolbar
        key={`toolbar-${toolbarKey}`}
        selectedScheduler={selectedScheduler}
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
        isRunning={runNow.isPending}
        isDeleting={deleteSchedules.isPending}
        isRefreshing={schedulesQuery.isFetching}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
      <div className="grid h-[520px] shrink-0">
        <SchedulerTable
          schedulers={schedulers}
          totalCount={schedulesQuery.isError ? 0 : (schedulesQuery.data?.totalElements ?? 0)}
          filterApplied={filterApplied}
          pagination={{ pageIndex: listQuery.page - 1, pageSize: listQuery.size }}
          onPaginationChange={(next) => {
            setListQuery((prev) => ({ ...withPage(prev, next.pageIndex + 1), size: next.pageSize }))
            setRowSelection({})
          }}
          sort={listQuery.sort}
          onSortChange={(sort) => {
            setListQuery((prev) => withSort(prev, sort, DEFAULT_LIST_SORT))
            setRowSelection({})
          }}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
          isLoading={schedulesQuery.isPending}
          isError={schedulesQuery.isError}
          errorMessage={schedulesQuery.isError ? schedulerErrorMessage(schedulesQuery.error) : undefined}
        />
      </div>
      {selectedScheduler !== null && (
        // key={id}: Row 변경 시 상세 탭 복귀·이력 검색·페이지 초기화(FR-008, Clarifications)
        <SchedulerBottomPanel
          key={selectedScheduler.id}
          scheduler={selectedScheduler}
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
          onClickClose={() => {
            if (!deleteSchedules.isPending) setDeleteTarget(null)
          }}
          onClickConfirm={() => handleConfirmDelete(deleteTarget)}
        >
          {/* SCHEDULER-API-UI-DIFF-018: 대상 명시 + 서버 계약(이력 함께 삭제·실행 중 409) 안내 */}
          {`'${deleteTarget.name}' (${deleteTarget.scheduleKey}) 스케줄러를 삭제하시겠습니까? 실행 이력도 함께 삭제되며, 실행 중인 스케줄은 삭제할 수 없습니다. 삭제된 스케줄러는 복구할 수 없습니다.`}
        </AlertDialog>
      )}
    </div>
  )
}
