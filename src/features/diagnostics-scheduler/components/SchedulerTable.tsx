import { useEffect, useMemo } from 'react'
import {
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type PaginationState,
  type RowSelection,
  type TableRow,
} from '@innogrid/ui'
import { displayValue, formatBoolean, toTimestamp } from '../model/schedulerPresentation'
import type { Scheduler } from '../types/scheduler'
import SchedulerStatusBadge from './SchedulerStatusBadge'

interface SchedulerTableProps {
  /** 필터가 적용된 목록 — 필터링은 페이지가 사전 수행한다(011/014 선례). */
  schedulers: Scheduler[]
  /** 검색 적용 여부 — 데이터 없음과 검색 0건 문구 구분(FR-005). */
  filterApplied: boolean
  /** 증가 시 1페이지로 이동 — 검색 조건 변경(FR-004). */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 스케줄러 목록 테이블 (Figma 10:115852 — 10컬럼 균등 폭, 전 컬럼 정렬).
 * 시작/종료 시간 정렬은 timestamp accessorFn(null → -1 최하위, 013 선례),
 * 처리 상태는 Badge 셀(FR-006), Row 클릭 단일 선택은 부모의 유지 wrapper가 처리한다.
 */
export default function SchedulerTable({
  schedulers,
  filterApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: SchedulerTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  // 검색 조건 변경 시 첫 페이지로 이동한다(FR-004 — 011 pageResetKey 선례).
  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<Scheduler>[]>(
    () => [
      { id: 'id', header: '스케줄 ID', accessorKey: 'id' },
      { id: 'name', header: '스케줄명', accessorKey: 'name' },
      { id: 'resourceType', header: '리소스 종류', accessorKey: 'resourceType' },
      { id: 'cronExpression', header: '실행 주기', accessorKey: 'cronExpression' },
      {
        id: 'description',
        header: '설명',
        accessorFn: (row: Scheduler) => displayValue(row.description),
      },
      {
        id: 'autoRun',
        header: '자동 실행 여부',
        accessorFn: (row: Scheduler) => formatBoolean(row.autoRun),
      },
      {
        id: 'enabled',
        header: '사용 여부',
        accessorFn: (row: Scheduler) => formatBoolean(row.enabled),
      },
      {
        id: 'lastRunStartedAt',
        header: '시작 시간',
        accessorFn: (row: Scheduler) => toTimestamp(row.lastRunStartedAt),
        cell: ({ row }: { row: TableRow<Scheduler> }) => displayValue(row.original.lastRunStartedAt),
      },
      {
        id: 'lastRunEndedAt',
        header: '종료 시간',
        accessorFn: (row: Scheduler) => toTimestamp(row.lastRunEndedAt),
        cell: ({ row }: { row: TableRow<Scheduler> }) => displayValue(row.original.lastRunEndedAt),
      },
      {
        id: 'status',
        header: '처리 상태',
        accessorKey: 'status',
        cell: ({ row }: { row: TableRow<Scheduler> }) => (
          <SchedulerStatusBadge status={row.original.status} />
        ),
        meta: { enableTooltip: false },
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={schedulers}
      totalCount={schedulers.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '등록된 스케줄러가 없습니다.'}
    />
  )
}
