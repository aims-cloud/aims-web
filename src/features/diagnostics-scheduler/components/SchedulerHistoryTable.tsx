import { useMemo } from 'react'
import { Table, type ColDef, type PaginationState, type Sorting, type TableRow } from '@innogrid/ui'
import { displayValue } from '../model/schedulerPresentation'
import { RUN_SORT_FIELDS, fromSortParam, toSortParam } from '../model/schedulerQuery'
import type { SchedulerRun } from '../types/scheduler'
import SchedulerStatusBadge from './SchedulerStatusBadge'

interface SchedulerHistoryTableProps {
  /** 현재 페이지 항목(현재 페이지 내 클라이언트 검색이 적용된 결과 — DIFF-019). */
  runs: SchedulerRun[]
  /** 서버 `totalElements`(검색 필터 전) */
  totalCount: number
  /** 현재 페이지 내 검색 적용 여부 — 빈 상태 문구 분기. */
  filterApplied: boolean
  pagination: PaginationState
  onPaginationChange: (next: PaginationState) => void
  sort: string
  onSortChange: (sort: string | null) => void
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/**
 * 실행 이력 테이블 (Figma 10:119383 — 5컬럼) — 목록 하단 실행 이력 탭과 상세 페이지가 공유한다(FR-010/021).
 * SCHEDULER-API-UI-DIFF-019: 서버 페이지·정렬(controlled). 정렬 허용 필드는 Swagger 미기재(R-8a) — 응답 필드명으로 요청하고
 *   400이면 해당 컬럼 정렬을 비활성화한다. 첫 컬럼 "스케줄 ID" = `scheduleKey`(업무 키, DIFF-002). RUNNING이면 종료 시간 '-'.
 */
export default function SchedulerHistoryTable({
  runs,
  totalCount,
  filterApplied,
  pagination,
  onPaginationChange,
  sort,
  onSortChange,
  isLoading = false,
  isError = false,
  errorMessage,
}: SchedulerHistoryTableProps) {
  const columns = useMemo<ColDef<SchedulerRun>[]>(
    () => [
      { id: 'scheduleKey', header: '스케줄 ID', accessorKey: 'scheduleKey' },
      { id: 'startedAt', header: '시작 시간', accessorKey: 'startedAt' },
      { id: 'endedAt', header: '종료 시간', accessorFn: (row: SchedulerRun) => displayValue(row.endedAt) },
      {
        id: 'status',
        header: '처리 상태',
        accessorKey: 'status',
        cell: ({ row }: { row: TableRow<SchedulerRun> }) => (
          <SchedulerStatusBadge status={row.original.status} statusRaw={row.original.statusRaw} />
        ),
        meta: { enableTooltip: false },
      },
      { id: 'message', header: '메시지', accessorFn: (row: SchedulerRun) => displayValue(row.message) },
    ],
    [],
  )

  const sorting = fromSortParam(sort, RUN_SORT_FIELDS)
  const handleSortingChange: React.Dispatch<React.SetStateAction<Sorting>> = (updater) => {
    const next = typeof updater === 'function' ? updater(sorting) : updater
    onSortChange(toSortParam(next, RUN_SORT_FIELDS))
  }
  const handlePaginationChange: React.Dispatch<React.SetStateAction<PaginationState>> = (updater) => {
    const next = typeof updater === 'function' ? updater(pagination) : updater
    onPaginationChange(next)
  }

  return (
    <Table
      columns={columns}
      data={runs}
      totalCount={totalCount}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={handleSortingChange}
      pagination={pagination}
      setPagination={handlePaginationChange}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage={filterApplied ? '현재 페이지에 일치하는 이력이 없습니다.' : '실행 이력이 없습니다.'}
    />
  )
}
