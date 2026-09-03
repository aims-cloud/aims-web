import { useMemo } from 'react'
import { Table, useTablePagination, useTableSort } from '@innogrid/ui'
import type { PeriodUsageItem, ResourceUsageKind } from '../types/resourceUsage'
import { periodUsageColumns } from '../model/resourceUsageColumns'

interface PeriodUsageTableProps {
  kind: ResourceUsageKind
  rows: PeriodUsageItem[]
}

/**
 * 하단 기간별 사용률 표 (Figma 16:189401 하단 — FR-009).
 * 정렬·페이징 훅은 자체 보유 — 상단 목록과 완전히 독립(FR-011).
 * 선택 변경 시 부모가 key로 재마운트해 상태를 초기화한다.
 */
export default function PeriodUsageTable({ kind, rows }: PeriodUsageTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })
  const columns = useMemo(() => periodUsageColumns(kind), [kind])

  return (
    <Table
      columns={columns}
      data={rows}
      totalCount={rows.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowHeight={52}
      emptyMessage="기간별 사용률 데이터가 없습니다."
    />
  )
}
