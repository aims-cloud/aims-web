import { useEffect } from 'react'
import { Table, useTablePagination, useTableSort, type ColDef, type PaginationState } from '@innogrid/ui'

interface OpenstackFlavorTabTableProps<T> {
  columns: ColDef<T>[]
  /** 탭 컴포넌트가 검색을 적용한 뒤 넘긴다(참조 고정은 호출측 useMemo 책임) */
  rows: readonly T[]
  getRowId: (row: T) => string
  emptyMessage: string
  /** 증가 시 1페이지로 이동 */
  pageResetKey: number
}

/**
 * 하단 탭 공용 표 래퍼 (specs/029 ui-contract §2.3, 028 OpenstackServerTabTable과 같은 형태).
 * 가상 스크롤 Table은 확정 높이가 필요하다 — 헤더 42 + 본문 + 페이징 32 ≈ 300.
 * 초기 정렬 없음·10건·1페이지. 사양 전환 시 부모가 key로 재마운트해 상태를 초기화한다.
 */
export default function OpenstackFlavorTabTable<T>({
  columns,
  rows,
  getRowId,
  emptyMessage,
  pageResetKey,
}: OpenstackFlavorTabTableProps<T>) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  return (
    <div className="grid h-[300px]">
      <Table
        columns={columns}
        data={rows as T[]}
        totalCount={rows.length}
        getRowId={getRowId}
        sorting={sorting}
        setSorting={setSorting}
        useClientPagination
        pagination={pagination}
        setPagination={setPagination}
        emptyMessage={emptyMessage}
      />
    </div>
  )
}
