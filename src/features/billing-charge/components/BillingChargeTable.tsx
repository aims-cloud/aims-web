import { useEffect, useMemo } from 'react'
import {
  Button,
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type PaginationState,
  type RowSelection,
  type TableRow,
} from '@innogrid/ui'
import {
  BILLING_STATUS_LABELS,
  formatKrwUnit,
  sumSignedAmounts,
  textOrDash,
  toMonthTimestamp,
} from '../model/billingChargePresentation'
import type { BillingCharge } from '../types/billingCharge'

interface BillingChargeTableProps {
  /** 필터가 적용된 목록 — 필터링은 페이지가 사전 수행한다(011/014 선례). */
  charges: BillingCharge[]
  /** 필터 적용 여부. 데이터 없음과 검색 결과 없음 문구 구분에만 쓴다(FR-007). */
  filterApplied: boolean
  /** 증가 시 1페이지로 이동 — 월·검색 조건 변경(FR-007). */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  onClickInvoice: (charge: BillingCharge) => void
}

/**
 * 청구 금액 목록 테이블 (Figma 10:108733 — 8컬럼).
 * 금액 셀은 '원' suffix 포함 표기(R-1a), 정렬은 accessorFn의 숫자/timestamp 기준(FR-003).
 * 청구서 보기 버튼은 Table 내장 data-skip-row-click으로 Row 선택과 분리한다
 * (FR-014 — 설치본 런타임 검증 R-2, 상수가 public export가 아니라 문자열로 지정).
 */
export default function BillingChargeTable({
  charges,
  filterApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
  onClickInvoice,
}: BillingChargeTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  // 필터 조건 변경 시 첫 페이지로 이동한다(FR-007 — 011 pageResetKey 선례).
  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<BillingCharge>[]>(
    () => [
      {
        id: 'deploymentZone',
        header: '배포영역',
        accessorFn: (row: BillingCharge) => textOrDash(row.deploymentZone),
      },
      {
        id: 'billingMonth',
        header: '청구 년월',
        accessorFn: (row: BillingCharge) => toMonthTimestamp(row.billingMonth),
        cell: ({ row }: { row: TableRow<BillingCharge> }) => textOrDash(row.original.billingMonth),
      },
      {
        id: 'usageAmount',
        header: '이용 금액',
        accessorFn: (row: BillingCharge) => row.usageAmount,
        cell: ({ row }: { row: TableRow<BillingCharge> }) => formatKrwUnit(row.original.usageAmount),
      },
      {
        id: 'adjustmentAmount',
        header: '보정 금액',
        // 보정 금액은 보정 목록 합계 파생(Clarifications) — 부호 있는 숫자로 정렬
        accessorFn: (row: BillingCharge) => sumSignedAmounts(row.adjustments),
        cell: ({ row }: { row: TableRow<BillingCharge> }) =>
          formatKrwUnit(sumSignedAmounts(row.original.adjustments)),
      },
      {
        id: 'vatAmount',
        header: '부가세',
        // 값 없음(null)은 -1로 최하위 정렬(013 선례), 표시는 "-"(FR-002)
        accessorFn: (row: BillingCharge) => row.vatAmount ?? -1,
        cell: ({ row }: { row: TableRow<BillingCharge> }) => formatKrwUnit(row.original.vatAmount),
      },
      {
        id: 'finalAmount',
        header: '실 청구 금액',
        accessorFn: (row: BillingCharge) => row.finalAmount,
        cell: ({ row }: { row: TableRow<BillingCharge> }) => formatKrwUnit(row.original.finalAmount),
      },
      {
        id: 'status',
        header: '상태',
        // Figma가 plain text — Badge 시각이 아니다(R-2)
        accessorFn: (row: BillingCharge) => BILLING_STATUS_LABELS[row.status],
      },
      {
        id: 'invoice',
        header: '청구서 상세 보기',
        enableSorting: false,
        cell: ({ row }: { row: TableRow<BillingCharge> }) => (
          // Table 내장 skip 속성 — 이 래퍼 내부 클릭은 Row 선택을 발생시키지 않는다(FR-014)
          <div data-skip-row-click="">
            <Button size="small" color="secondary" onClick={() => onClickInvoice(row.original)}>
              청구서 보기
            </Button>
          </div>
        ),
      },
    ],
    [onClickInvoice],
  )

  return (
    <Table
      columns={columns}
      data={charges}
      totalCount={charges.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '청구 금액이 없습니다.'}
    />
  )
}
