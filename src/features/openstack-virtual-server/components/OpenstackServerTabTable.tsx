import { useEffect } from 'react'
import {
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type PaginationState,
  type RowSelection,
} from '@innogrid/ui'
import { EMPTY_SEARCH_MESSAGE, EMPTY_TAB_MESSAGE } from '../model/openstackServerPresentation'

interface OpenstackServerTabTableProps<T> {
  columns: ColDef<T>[]
  /** 탭 컴포넌트가 검색을 적용한 뒤 넘긴다(참조 고정은 호출측 useMemo 책임) */
  rows: readonly T[]
  getRowId: (row: T) => string
  searchApplied: boolean
  /** 증가 시 1페이지로 이동 */
  pageResetKey: number
  /** 알람 탭만 사용 — 체크박스 선택은 어떤 동작과도 연결되지 않는다(FR-043) */
  useMultiSelect?: boolean
  rowSelection?: RowSelection
  setRowSelection?: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 상세 탭 공용 표 (specs/028 ui-contract §3.1, research R-03).
 * 가상 스크롤 Table은 확정 높이가 필요하다 — 헤더 42 + 본문 + 페이징 32 ≈ 300.
 * 초기 정렬 없음·10건·1페이지(clarify Q2). 서버 전환 시 부모가 key로 재마운트해 상태를 초기화한다.
 */
export default function OpenstackServerTabTable<T>({
  columns,
  rows,
  getRowId,
  searchApplied,
  pageResetKey,
  useMultiSelect,
  rowSelection,
  setRowSelection,
}: OpenstackServerTabTableProps<T>) {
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
        useMultiSelect={useMultiSelect}
        rowSelection={rowSelection}
        setRowSelection={setRowSelection}
        emptyMessage={searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_TAB_MESSAGE}
      />
    </div>
  )
}
