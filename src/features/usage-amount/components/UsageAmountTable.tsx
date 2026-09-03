import { useEffect, useMemo } from 'react'
import {
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type PaginationState,
  type TableRow,
} from '@innogrid/ui'
import { formatKrwUnit } from '../model/usageAmountPresentation'
import type { UsageAmountSummary } from '../types/usageAmount'
import ResourceTypeCell from './ResourceTypeCell'

interface UsageAmountTableProps {
  /** 검색이 적용된 목록 — 필터링은 페이지가 사전 수행한다(011 선례). */
  summaries: UsageAmountSummary[]
  searchApplied: boolean
  pageResetKey: number
  onClickScope: (scopeId: string) => void
}

/**
 * 이용 금액 현황 목록 테이블 (Figma 10:113885 — 5컬럼).
 * 상세 이동은 배포영역 링크만 수행하고 Row 선택·전체 클릭 이동은 없다(Clarifications)
 * — rowSelection 미사용. 링크 셀은 data-skip-row-click + text-status-positive 버튼
 * (ip-address 확립 패턴, FR-006). 금액 정렬은 accessorFn 숫자 기준(FR-003).
 */
export default function UsageAmountTable({
  summaries,
  searchApplied,
  pageResetKey,
  onClickScope,
}: UsageAmountTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  // 검색 적용·초기화 시 첫 페이지로 이동한다(FR-005 — 011 pageResetKey 선례).
  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<UsageAmountSummary>[]>(
    () => [
      {
        id: 'deploymentZone',
        header: '배포영역',
        accessorFn: (row: UsageAmountSummary) => row.deploymentZone,
        cell: ({ row }: { row: TableRow<UsageAmountSummary> }) => (
          // 링크 스타일 텍스트 셀 — 텍스트 링크형 컴포넌트 부재(ip-address R-07 기확인).
          // data-skip-row-click으로 Table 내부 행 클릭 처리와 분리한다(FR-006).
          <span data-skip-row-click="">
            <button
              type="button"
              className="cursor-pointer truncate text-status-positive"
              aria-label={`${row.original.deploymentZone} 이용 금액 상세 보기`}
              onClick={() => onClickScope(row.original.scopeId)}
            >
              {`${row.original.deploymentZone} (${row.original.resourceTypeLabel})`}
            </button>
          </span>
        ),
      },
      {
        id: 'resourceType',
        header: '타입',
        accessorFn: (row: UsageAmountSummary) => row.resourceTypeLabel,
        cell: ({ row }: { row: TableRow<UsageAmountSummary> }) => (
          <ResourceTypeCell label={row.original.resourceTypeLabel} />
        ),
      },
      {
        id: 'currentMonthUsageAmount',
        header: '당월 이용 금액',
        // 값 없음(null)은 -1로 최하위 정렬(013 선례), 표시는 "-"(FR-002)
        accessorFn: (row: UsageAmountSummary) => row.currentMonthUsageAmount ?? -1,
        cell: ({ row }: { row: TableRow<UsageAmountSummary> }) =>
          formatKrwUnit(row.original.currentMonthUsageAmount),
      },
      {
        id: 'previousMonthChargeAmount',
        header: '전월 청구 금액',
        accessorFn: (row: UsageAmountSummary) => row.previousMonthChargeAmount ?? -1,
        cell: ({ row }: { row: TableRow<UsageAmountSummary> }) =>
          formatKrwUnit(row.original.previousMonthChargeAmount),
      },
      {
        id: 'twoMonthsAgoChargeAmount',
        header: '전전월 청구 금액',
        accessorFn: (row: UsageAmountSummary) => row.twoMonthsAgoChargeAmount ?? -1,
        cell: ({ row }: { row: TableRow<UsageAmountSummary> }) =>
          formatKrwUnit(row.original.twoMonthsAgoChargeAmount),
      },
    ],
    [onClickScope],
  )

  return (
    <Table
      columns={columns}
      data={summaries}
      totalCount={summaries.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '이용 금액 현황 데이터가 없습니다.'}
    />
  )
}
