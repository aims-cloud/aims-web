import { useEffect, useMemo } from 'react'
import {
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type PaginationState,
  type TableRow,
} from '@innogrid/ui'
import { displayValue, toTimestamp } from '../model/schedulerPresentation'
import type { SchedulerRun } from '../types/scheduler'
import SchedulerStatusBadge from './SchedulerStatusBadge'

interface SchedulerHistoryTableProps {
  /** 검색이 적용된 이력 — 필터링은 부모가 사전 수행한다. */
  runs: SchedulerRun[]
  /** 검색 적용 여부 — 빈 상태 문구 분기. */
  filterApplied: boolean
  /** 증가 시 1페이지로 이동 — 검색 조건 변경. */
  pageResetKey: number
}

/**
 * 실행 이력 테이블 (Figma 10:119383 — 5컬럼) — 목록 하단 실행 이력 탭과
 * 상세 페이지가 공유한다(FR-010/021, 008 AlarmHistoryTable 구조).
 */
export default function SchedulerHistoryTable({
  runs,
  filterApplied,
  pageResetKey,
}: SchedulerHistoryTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<SchedulerRun>[]>(
    () => [
      { id: 'schedulerId', header: '스케줄 ID', accessorKey: 'schedulerId' },
      { id: 'startedAt', header: '시작 시간', accessorKey: 'startedAt' },
      {
        id: 'endedAt',
        header: '종료 시간',
        accessorFn: (row: SchedulerRun) => toTimestamp(row.endedAt),
        cell: ({ row }: { row: TableRow<SchedulerRun> }) => displayValue(row.original.endedAt),
      },
      {
        id: 'status',
        header: '처리 상태',
        accessorKey: 'status',
        cell: ({ row }: { row: TableRow<SchedulerRun> }) => (
          <SchedulerStatusBadge status={row.original.status} />
        ),
        meta: { enableTooltip: false },
      },
      {
        id: 'message',
        header: '메시지',
        accessorFn: (row: SchedulerRun) => displayValue(row.message),
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={runs}
      totalCount={runs.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '실행 이력이 없습니다.'}
    />
  )
}
