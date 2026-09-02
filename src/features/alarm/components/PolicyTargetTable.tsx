import { useMemo } from 'react'
import { Table, useTablePagination, useTableSort, type ColDef, type TableRow } from '@innogrid/ui'
import type { PolicyTargetViewModel } from '../types/alarm'

interface PolicyTargetTableProps {
  targets: PolicyTargetViewModel[]
  /** 상세 페이지 카드에서는 Figma(10:35625)대로 페이징을 켠다 */
  paginated?: boolean
}

/** 정책 대상 자원 표 (Figma 10:35625 — 이름 링크 시각/별칭/ID, 정렬) */
export default function PolicyTargetTable({ targets, paginated = false }: PolicyTargetTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<PolicyTargetViewModel>[]>(
    () => [
      {
        id: 'name',
        header: '이름',
        accessorKey: 'name',
        cell: ({ row }: { row: TableRow<PolicyTargetViewModel> }) => (
          <span className="truncate text-[13px] font-medium text-status-positive">{row.original.name}</span>
        ),
      },
      { id: 'alias', header: '별칭', accessorKey: 'alias' },
      { id: 'resourceId', header: 'ID', accessorKey: 'resourceId' },
    ],
    [],
  )

  const rowCount = Math.min(targets.length, 10)
  const height = paginated ? 42 * (rowCount + 1) + 52 : 42 * (targets.length + 1) + 2

  return (
    // 가상 스크롤 Table 높이 — 행 수 기반 런타임 계산이라 inline height 사용
    <div className="grid" style={{ height }}>
      <Table
        columns={columns}
        data={targets}
        totalCount={targets.length}
        getRowId={(row) => row.id}
        sorting={sorting}
        setSorting={setSorting}
        emptyMessage="대상 자원이 없습니다."
        {...(paginated
          ? { useClientPagination: true, pagination, setPagination }
          : { usePagination: false })}
      />
    </div>
  )
}
