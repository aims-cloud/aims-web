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
import { formatKrw, getResourcePrice, textOrDash, toTimestamp } from '../model/pricePolicyPresentation'
import type { PricePolicy, ResourceType } from '../types/pricePolicy'

interface PricePolicyTableProps {
  /** 검색이 적용된 목록 — 필터링은 페이지가 사전 수행한다(011 선례). */
  policies: PricePolicy[]
  /** 검색 적용 여부. 데이터 없음과 검색 결과 없음 문구 구분에만 쓴다(FR-005). */
  searchApplied: boolean
  /** 증가 시 1페이지로 이동한다 — 검색 적용·초기화(FR-005, 011 선례). */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/** 가격 컬럼 공통 정의 — accessorFn은 숫자를 반환해 표시 문자열이 아닌 수치로 정렬한다
 * (FR-003, SC-003). 값 없음(null)은 -1로 최하위(013 선례). */
function priceColumn(id: string, header: string, resourceType: ResourceType): ColDef<PricePolicy> {
  return {
    id,
    header,
    accessorFn: (row: PricePolicy) => getResourcePrice(row, resourceType) ?? -1,
    cell: ({ row }: { row: TableRow<PricePolicy> }) =>
      formatKrw(getResourcePrice(row.original, resourceType)),
  }
}

/**
 * 가격 정책 목록 테이블 (Figma 10:104015 — 헤더 10:104037, 행 10:104044).
 * 정렬·클라이언트 페이지네이션·빈 상태·단일 선택 하이라이트는
 * innogrid-ui Table 내장 기능을 사용한다(specs/014 research R-2).
 */
export default function PricePolicyTable({
  policies,
  searchApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: PricePolicyTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  // 검색 적용·초기화 시 첫 페이지로 이동한다(FR-005 — 011 pageResetKey 선례).
  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<PricePolicy>[]>(
    () => [
      { id: 'name', header: '이름', accessorKey: 'name' },
      priceColumn('vcorePrice', 'vCore (원)', 'vcore'),
      priceColumn('memoryPrice', '메모리 (원)', 'memory'),
      priceColumn('diskPrice', '디스크 (원)', 'disk'),
      {
        id: 'effectiveDate',
        header: '적용일',
        // 날짜값 기준 정렬(FR-003) — 표시는 저장 텍스트 그대로(YYYY-MM-DD, R-1d)
        accessorFn: (row: PricePolicy) => toTimestamp(row.effectiveDate),
        cell: ({ row }: { row: TableRow<PricePolicy> }) => textOrDash(row.original.effectiveDate),
      },
      {
        id: 'creator',
        header: '생성자',
        accessorFn: (row: PricePolicy) => textOrDash(row.creator),
      },
      {
        id: 'createdAt',
        header: '생성 일시',
        accessorFn: (row: PricePolicy) => toTimestamp(row.createdAt),
        cell: ({ row }: { row: TableRow<PricePolicy> }) => textOrDash(row.original.createdAt),
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={policies}
      totalCount={policies.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '가격 정책이 없습니다.'}
    />
  )
}
