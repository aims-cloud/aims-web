import { useMemo } from 'react'
import {
  Table,
  type ColDef,
  type PaginationState,
  type RowSelection,
  type Sorting,
  type TableRow,
} from '@innogrid/ui'
import type { LogSort } from '../model/logQuery'
import { displayValue } from '../model/logPresentation'
import type { LogEntry } from '../types/log'
import LogResultBadge from './LogResultBadge'

interface LogTableProps {
  /** 현재 페이지 항목 — 서버가 필터·정렬·페이징한 결과 */
  items: LogEntry[]
  /** 서버 totalElements */
  totalCount: number
  /** 0-based pageIndex (applied.page - 1) */
  pagination: PaginationState
  onPaginationChange: (pagination: PaginationState) => void
  sort: LogSort | null
  onSortChange: (sort: LogSort | null) => void
  isLoading: boolean
  isError: boolean
  errorMessage: string
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 로그 목록 테이블 (Figma 10:37545 — 8컬럼 균등 폭·단일 선택).
 *
 * LOG-API-UI-DIFF-006 (specs/011-log-management/api-ui-differences.md)
 * 화면: 페이징 세트 — 전체 건수·페이지 이동 (FR-005→FR-024)
 * Swagger: getAuditLogs page(1-based, min 1)·size(≤100)·data.totalElements
 * 처리: useClientPagination 제거, pagination/setPagination 을 controlled 로 받아 pageIndex+1 → page, totalCount=totalElements
 * 제한: 클라이언트 정렬·필터 없음 — 현재 페이지 데이터만 보유하며 전체처럼 정렬하지 않는다
 *
 * LOG-API-UI-DIFF-007
 * 화면: 8컬럼 전부 정렬 아이콘 (10:39992)
 * Swagger: sort 허용 필드 미기재(기본 startedAt,desc)
 * 처리: 생성 일시(createdAt→startedAt)만 enableSorting, 나머지 7컬럼 enableSorting:false
 * 제한: 실측으로 허용 필드가 확인되면 mapper.SORT_FIELD_BY_COLUMN·LogSortColumn 확장 후 해제
 */
export default function LogTable({
  items,
  totalCount,
  pagination,
  onPaginationChange,
  sort,
  onSortChange,
  isLoading,
  isError,
  errorMessage,
  rowSelection,
  setRowSelection,
}: LogTableProps) {
  const columns = useMemo<ColDef<LogEntry>[]>(
    () => [
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAtText', enableSorting: true },
      {
        id: 'completedAt',
        header: '완료 일시',
        accessorFn: (row: LogEntry) => displayValue(row.completedAtText),
        enableSorting: false,
      },
      { id: 'user', header: '사용자', accessorKey: 'userDisplayName', enableSorting: false },
      { id: 'screen', header: '화면', accessorFn: (row: LogEntry) => displayValue(row.screen), enableSorting: false },
      { id: 'action', header: '작업', accessorKey: 'action', enableSorting: false },
      { id: 'content', header: '내용', accessorKey: 'content', enableSorting: false },
      {
        id: 'result',
        header: '결과',
        accessorKey: 'result',
        enableSorting: false,
        cell: ({ row }: { row: TableRow<LogEntry> }) => <LogResultBadge result={row.original.result} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'description',
        header: '설명',
        accessorFn: (row: LogEntry) => displayValue(row.description),
        enableSorting: false,
      },
    ],
    [],
  )

  // applied.sort ↔ Table Sorting 상호 변환(controlled). 서버 정렬만 존재하므로 Table 은 표시 상태만 갖는다.
  const sorting: Sorting = sort === null ? [] : [{ id: sort.column, desc: sort.direction === 'desc' }]
  const handleSortingChange: React.Dispatch<React.SetStateAction<Sorting>> = (updater) => {
    const next = typeof updater === 'function' ? updater(sorting) : updater
    const first = next.find((item: Sorting[number]) => item.id === 'createdAt')
    onSortChange(first === undefined ? null : { column: 'createdAt', direction: first.desc ? 'desc' : 'asc' })
  }
  const handlePaginationChange: React.Dispatch<React.SetStateAction<PaginationState>> = (updater) => {
    const next = typeof updater === 'function' ? updater(pagination) : updater
    onPaginationChange(next)
  }

  return (
    <Table
      columns={columns}
      data={items}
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
      emptyMessage="검색 결과가 없습니다."
    />
  )
}
