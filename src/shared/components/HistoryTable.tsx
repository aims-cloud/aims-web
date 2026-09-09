import { useMemo } from 'react'
import { Table, useTablePagination, useTableSort, type ColDef } from '@innogrid/ui'
import type { HistoryViewModel } from '../api/historyMapper'

interface HistoryTableProps {
  histories: HistoryViewModel[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
}

const dash = (value: string) => (value === '' ? '-' : value)

/**
 * 공용 행위 이력 임시 표 — 구역(005)·서브넷(006)·IP(007)가 같은 HistoryRow를 표시한다.
 * NETWORK-ZONE-API-UI-DIFF-004 · SUBNET-API-UI-DIFF-017: Figma에 표 디자인이 없어 innogrid Table 표준형 8컬럼으로
 *   임시 표시(사용자 지시 2026-09-09). action·result·target은 서버 원문. 디자인 확정 시 컬럼·상태 표현 조정.
 */
export default function HistoryTable({ histories, isLoading, isError, errorMessage }: HistoryTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({ initialState: { pageIndex: 0, pageSize: 10 } })

  const columns = useMemo<ColDef<HistoryViewModel>[]>(
    () => [
      { id: 'startedAt', header: '시작 일시', accessorFn: (row: HistoryViewModel) => dash(row.startedAt) },
      { id: 'completedAt', header: '완료 일시', accessorFn: (row: HistoryViewModel) => dash(row.completedAt) },
      { id: 'performedBy', header: '수행자', accessorFn: (row: HistoryViewModel) => dash(row.performedBy) },
      { id: 'clientIp', header: '클라이언트 IP', accessorFn: (row: HistoryViewModel) => dash(row.clientIp) },
      { id: 'target', header: '대상', accessorFn: (row: HistoryViewModel) => dash(row.target) },
      { id: 'action', header: '동작', accessorFn: (row: HistoryViewModel) => dash(row.action) },
      { id: 'result', header: '결과', accessorFn: (row: HistoryViewModel) => dash(row.result) },
      { id: 'detail', header: '상세', accessorFn: (row: HistoryViewModel) => dash(row.detail) },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={histories}
      totalCount={histories.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage="행위 이력이 없습니다."
    />
  )
}
