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
import type { LogEntry } from '../types/log'
import { displayValue } from '../model/logPresentation'
import LogResultBadge from './LogResultBadge'

interface LogTableProps {
  /** 필터 적용된 목록 — 필터링은 페이지가 수행한다(R-11b 선례) */
  logs: LogEntry[]
  filterActive: boolean
  /** 시작>종료 — 목록 조회 미수행 + 오류 상태(FR-011, TBL-FEEDBACK-SWITCH) */
  invalidRange: boolean
  /**
   * 필터 변경 시 증가 — 첫 페이지로 이동(FR-014).
   * 정렬·페이징 훅은 테이블 내부에 둔다(005·010 선례 — 페이지 레벨로 올리면
   * Table 내부 갱신과 페이지 재렌더가 맞물려 렌더 루프가 발생, 011 구현 검증).
   */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 로그 목록 테이블 (Figma 10:37545 — 8컬럼 균등 폭·전 컬럼 정렬·단일 선택).
 * 정렬·클라이언트 페이징·빈/오류 상태·행 선택은 Table 내장 기능(005 선례).
 * 전체 건수·페이지 수는 totalCount(배열 길이)에서 계산된다(하드코딩 금지).
 */
export default function LogTable({
  logs,
  filterActive,
  invalidRange,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: LogTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  // 필터 변경 신호 → 첫 페이지 이동(FR-014)
  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<LogEntry>[]>(
    () => [
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAtText' },
      {
        id: 'completedAt',
        header: '완료 일시',
        accessorFn: (row: LogEntry) => displayValue(row.completedAtText),
      },
      { id: 'user', header: '사용자', accessorKey: 'userDisplayName' },
      { id: 'screen', header: '화면', accessorFn: (row: LogEntry) => displayValue(row.screen) },
      { id: 'action', header: '작업', accessorKey: 'action' },
      { id: 'content', header: '내용', accessorKey: 'content' },
      {
        id: 'result',
        header: '결과',
        accessorKey: 'result',
        cell: ({ row }: { row: TableRow<LogEntry> }) => <LogResultBadge result={row.original.result} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'description',
        header: '설명',
        accessorFn: (row: LogEntry) => displayValue(row.description),
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={invalidRange ? [] : logs}
      totalCount={invalidRange ? 0 : logs.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      isError={invalidRange}
      errorMessage="유효하지 않은 기간입니다. 시작일과 종료일을 확인해주세요."
      emptyMessage={filterActive ? '검색 결과가 없습니다.' : '로그 데이터가 없습니다.'}
    />
  )
}
