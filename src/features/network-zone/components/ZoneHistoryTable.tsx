import { useMemo } from 'react'
import { Table, useTablePagination, useTableSort, type ColDef } from '@innogrid/ui'
import type { ZoneHistoryViewModel } from '../types/networkZone'

interface ZoneHistoryTableProps {
  histories: ZoneHistoryViewModel[]
  isLoading: boolean
  isError: boolean
  errorMessage?: string
}

const dash = (value: string) => (value === '' ? '-' : value)

/**
 * 상세 — 행위 이력 탭 (임시 표).
 * NETWORK-ZONE-API-UI-DIFF-004: Figma 1:44314는 탭만 정의하고 표 디자인이 없다 ↔ `GET /network/zones/{zoneId}/histories`
 *   `HistoryRow{performedBy,clientIp,target,action,result,detail,startedAt,completedAt}` → 사용자 지시(2026-09-09)로
 *   innogrid Table 표준형 8컬럼 임시 표. action·result·target은 enum 미기재라 서버 원문을 그대로 표시한다(라벨 추측 금지).
 */
export default function ZoneHistoryTable({ histories, isLoading, isError, errorMessage }: ZoneHistoryTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({ initialState: { pageIndex: 0, pageSize: 10 } })

  const columns = useMemo<ColDef<ZoneHistoryViewModel>[]>(
    () => [
      { id: 'startedAt', header: '시작 일시', accessorFn: (row: ZoneHistoryViewModel) => dash(row.startedAt) },
      { id: 'completedAt', header: '완료 일시', accessorFn: (row: ZoneHistoryViewModel) => dash(row.completedAt) },
      { id: 'performedBy', header: '수행자', accessorFn: (row: ZoneHistoryViewModel) => dash(row.performedBy) },
      { id: 'clientIp', header: '클라이언트 IP', accessorFn: (row: ZoneHistoryViewModel) => dash(row.clientIp) },
      { id: 'target', header: '대상', accessorFn: (row: ZoneHistoryViewModel) => dash(row.target) },
      { id: 'action', header: '동작', accessorFn: (row: ZoneHistoryViewModel) => dash(row.action) },
      { id: 'result', header: '결과', accessorFn: (row: ZoneHistoryViewModel) => dash(row.result) },
      { id: 'detail', header: '상세', accessorFn: (row: ZoneHistoryViewModel) => dash(row.detail) },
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
