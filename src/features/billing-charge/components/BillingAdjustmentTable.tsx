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
import { formatKrwUnit, signedAmount } from '../model/billingChargePresentation'
import type { BillingAdjustment } from '../types/billingCharge'

interface BillingAdjustmentTableProps {
  /** 사유 검색이 적용된 목록 — 필터링은 패널이 사전 수행한다. */
  adjustments: BillingAdjustment[]
  searchApplied: boolean
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/** 첨부 파일 다운로드 seam — fixture에 실제 다운로드 대상이 없다(FR-034). */
function handleDownloadAttachment() {
  // no-op: 실제 다운로드는 API 연동 범위(specs/015 US12) — 임의 원격 URL 금지
}

/**
 * 금액 보정 목록 테이블 (Figma 10:108733 하단 — 금액·사유·파일).
 * 금액은 방향을 포함한 부호 있는 숫자 기준으로 표시·정렬한다(FR-026).
 * 파일 컬럼은 정렬하지 않는다(spec FR-026 우선 — research R-1e-3).
 */
export default function BillingAdjustmentTable({
  adjustments,
  searchApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: BillingAdjustmentTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<BillingAdjustment>[]>(
    () => [
      {
        id: 'amount',
        header: '금액',
        accessorFn: (row: BillingAdjustment) => signedAmount(row),
        cell: ({ row }: { row: TableRow<BillingAdjustment> }) =>
          formatKrwUnit(signedAmount(row.original)),
      },
      { id: 'reason', header: '사유', accessorKey: 'reason' },
      {
        id: 'attachment',
        header: '파일',
        enableSorting: false,
        cell: ({ row }: { row: TableRow<BillingAdjustment> }) =>
          row.original.attachment !== null ? (
            // 다운로드 클릭이 보정 Row 선택을 바꾸지 않게 분리한다(FR-035)
            <div data-skip-row-click="">
              <Button
                size="small"
                color="secondary"
                aria-label={`${row.original.attachment.name} 다운로드`}
                onClick={handleDownloadAttachment}
              >
                다운로드
              </Button>
            </div>
          ) : (
            '-'
          ),
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={adjustments}
      totalCount={adjustments.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '금액 보정 내역이 없습니다.'}
    />
  )
}
