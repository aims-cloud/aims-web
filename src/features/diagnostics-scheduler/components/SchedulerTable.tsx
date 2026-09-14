import { useMemo } from 'react'
import { Table, type ColDef, type PaginationState, type RowSelection, type Sorting, type TableRow } from '@innogrid/ui'
import { displayValue, formatBoolean } from '../model/schedulerPresentation'
import { SCHEDULE_SORT_FIELDS, fromSortParam, toSortParam } from '../model/schedulerQuery'
import type { Scheduler } from '../types/scheduler'
import SchedulerStatusBadge from './SchedulerStatusBadge'

interface SchedulerTableProps {
  /** 현재 페이지 항목 — 검색·정렬·페이지는 서버가 수행한다(DIFF-005). */
  schedulers: Scheduler[]
  /** 서버 `totalElements` */
  totalCount: number
  /** 검색 적용 여부 — 데이터 없음과 검색 0건 문구 구분(FR-005). */
  filterApplied: boolean
  /** 서버 페이지(0-based pageIndex ↔ query.page-1) */
  pagination: PaginationState
  onPaginationChange: (next: PaginationState) => void
  /** 서버 정렬 '{필드},{asc|desc}' */
  sort: string
  onSortChange: (sort: string | null) => void
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  /** SCHEDULER-API-UI-DIFF-023: 조회 상태 — 빈 목록으로 위장하지 않는다 */
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/**
 * 스케줄러 목록 테이블 (Figma 10:115852 — 10컬럼 균등 폭, 전 컬럼 정렬).
 * SCHEDULER-API-UI-DIFF-005: 정렬·페이지는 controlled — Table은 표시 상태만 갖고 서버 query를 갱신한다(011 LogTable 동형).
 *   `useClientPagination` 없음(서버/클라이언트 중복 금지). 컬럼 id는 SCHEDULE_SORT_FIELDS 키와 일치.
 * SCHEDULER-API-UI-DIFF-002: 행 id = 서버 PK(`getRowId`), 첫 컬럼 "스케줄 ID"는 업무 키 `scheduleKey`.
 * 처리 상태는 Badge 셀(FR-006, DIFF-004), 시작/종료 null은 '-'(Running·실행 전). Row 클릭 단일 선택은 부모 wrapper가 처리한다.
 */
export default function SchedulerTable({
  schedulers,
  totalCount,
  filterApplied,
  pagination,
  onPaginationChange,
  sort,
  onSortChange,
  rowSelection,
  setRowSelection,
  isLoading = false,
  isError = false,
  errorMessage,
}: SchedulerTableProps) {
  const columns = useMemo<ColDef<Scheduler>[]>(
    () => [
      { id: 'scheduleKey', header: '스케줄 ID', accessorKey: 'scheduleKey' },
      { id: 'name', header: '스케줄명', accessorKey: 'name' },
      {
        id: 'resourceType',
        header: '리소스 종류',
        // SCHEDULER-API-UI-DIFF-010: 저장값이 비어 있으면 '-'(VM으로 위장하지 않음)
        accessorFn: (row: Scheduler) => displayValue(row.resourceType),
      },
      { id: 'cronExpression', header: '실행 주기', accessorKey: 'cronExpression' },
      { id: 'description', header: '설명', accessorFn: (row: Scheduler) => displayValue(row.description) },
      { id: 'autoRun', header: '자동 실행 여부', accessorFn: (row: Scheduler) => formatBoolean(row.autoRun) },
      { id: 'enabled', header: '사용 여부', accessorFn: (row: Scheduler) => formatBoolean(row.enabled) },
      { id: 'lastRunStartedAt', header: '시작 시간', accessorFn: (row: Scheduler) => displayValue(row.lastRunStartedAt) },
      { id: 'lastRunEndedAt', header: '종료 시간', accessorFn: (row: Scheduler) => displayValue(row.lastRunEndedAt) },
      {
        id: 'status',
        header: '처리 상태',
        accessorKey: 'status',
        cell: ({ row }: { row: TableRow<Scheduler> }) => (
          <SchedulerStatusBadge status={row.original.status} statusRaw={row.original.statusRaw} />
        ),
        meta: { enableTooltip: false },
      },
    ],
    [],
  )

  // 서버 sort ↔ Table Sorting 상호 변환(controlled). 서버 정렬만 존재하므로 Table은 표시 상태만 갖는다.
  const sorting = fromSortParam(sort, SCHEDULE_SORT_FIELDS)
  const handleSortingChange: React.Dispatch<React.SetStateAction<Sorting>> = (updater) => {
    const next = typeof updater === 'function' ? updater(sorting) : updater
    onSortChange(toSortParam(next, SCHEDULE_SORT_FIELDS))
  }
  const handlePaginationChange: React.Dispatch<React.SetStateAction<PaginationState>> = (updater) => {
    const next = typeof updater === 'function' ? updater(pagination) : updater
    onPaginationChange(next)
  }

  return (
    <Table
      columns={columns}
      data={schedulers}
      totalCount={totalCount}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={handleSortingChange}
      pagination={pagination}
      setPagination={handlePaginationChange}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '등록된 스케줄러가 없습니다.'}
    />
  )
}
