import { useEffect, useMemo } from 'react'
import {
  Table,
  useTablePagination,
  useTableSort,
  type PaginationState,
  type RowSelection,
} from '@innogrid/ui'
import type { ResourceUsageItem, ResourceUsageKind } from '../types/resourceUsage'
import { usageListColumns } from '../model/resourceUsageColumns'

interface ResourceUsageTableProps {
  kind: ResourceUsageKind
  /** 필터 적용된 목록 — 필터링은 페이지가 수행한다(011 R-11b 선례) */
  items: ResourceUsageItem[]
  filterActive: boolean
  /** 필터 변경 시 증가 — 첫 페이지 이동(FR-014). 정렬·페이징 훅은 내부(011 렌더 루프 교훈) */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 상단 사용률 목록 공통 테이블 (Figma 10:99826 계열 — kind별 column factory, FR-004~006).
 * 사용률 셀(52px 행)·가로 스크롤·클라이언트 페이징·단일 선택은 Table 내장 기능.
 */
export default function ResourceUsageTable({
  kind,
  items,
  filterActive,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: ResourceUsageTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo(() => usageListColumns(kind), [kind])

  return (
    <Table
      columns={columns}
      data={items}
      totalCount={items.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      rowHeight={52}
      emptyMessage={filterActive ? '검색 결과가 없습니다.' : '리소스 사용률 데이터가 없습니다.'}
    />
  )
}
