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
import {
  EMPTY_LIST_MESSAGE,
  EMPTY_SEARCH_MESSAGE,
  formatMemory,
  gb,
  yesNo,
} from '../model/openstackFlavorPresentation'
import type { OsFlavor } from '../types/openstackFlavor'

interface OpenstackFlavorTableProps {
  /** 검색이 적용된 목록 — 필터링은 페이지가 useMemo로 사전 수행한다 */
  flavors: readonly OsFlavor[]
  searchApplied: boolean
  /** 증가 시 1페이지로 이동 */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 사양 목록 테이블 (Figma 608:198933 — 9컬럼 균등 폭, 모든 헤더 정렬 아이콘, 선택 행 하이라이트,
 * specs/029 contracts/ui-contract.md §2.2).
 * 정렬 accessor는 원시 숫자(MB·GB), 셀만 포맷한다(D-8). 단일 선택은 useMultiSelect 미지정(028 선례).
 * 초기 정렬 없음·10건·1페이지. ColDef.size는 설치본이 반영하지 않아 지정하지 않는다.
 */
export default function OpenstackFlavorTable({
  flavors,
  searchApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: OpenstackFlavorTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<OsFlavor>[]>(
    () => [
      { id: 'deploymentZone', header: '배포영역', accessorKey: 'deploymentZone' },
      { id: 'name', header: '사양명', accessorKey: 'name' },
      { id: 'vcpus', header: 'vCores', accessorKey: 'vcpus' },
      {
        id: 'memoryMb',
        header: 'Memory',
        accessorKey: 'memoryMb',
        cell: ({ row }: { row: TableRow<OsFlavor> }) => formatMemory(row.original.memoryMb),
      },
      {
        id: 'rootDiskGb',
        header: '디스크 총계',
        accessorKey: 'rootDiskGb',
        cell: ({ row }: { row: TableRow<OsFlavor> }) => gb(row.original.rootDiskGb),
      },
      {
        id: 'ephemeralDiskGb',
        header: 'Ephemeral 디스크',
        accessorKey: 'ephemeralDiskGb',
        cell: ({ row }: { row: TableRow<OsFlavor> }) => gb(row.original.ephemeralDiskGb),
      },
      {
        id: 'swapDiskGb',
        header: 'Swap 디스크',
        accessorKey: 'swapDiskGb',
        cell: ({ row }: { row: TableRow<OsFlavor> }) => gb(row.original.swapDiskGb),
      },
      { id: 'rxTxFactor', header: 'RX/TX 요인', accessorKey: 'rxTxFactor' },
      {
        id: 'isPublic',
        header: '공용',
        accessorFn: (row: OsFlavor) => (row.isPublic ? 1 : 0),
        cell: ({ row }: { row: TableRow<OsFlavor> }) => yesNo(row.original.isPublic),
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={flavors as OsFlavor[]}
      totalCount={flavors.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      emptyMessage={searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_LIST_MESSAGE}
    />
  )
}
