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
import { FLOATING_IP_COLUMN_LABELS } from '../model/detailTabs'
import { EMPTY_LIST_MESSAGE, EMPTY_SEARCH_MESSAGE, textOrDash } from '../model/openstackFloatingIpPresentation'
import type { OsFloatingIp } from '../types/openstackFloatingIp'
import FloatingIpStatusBadge from './FloatingIpStatusBadge'
import TruncatedText from './TruncatedText'

interface OpenstackFloatingIpTableProps {
  /** 검색이 적용된 목록 — 필터링은 페이지가 useMemo로 사전 수행한다 */
  floatingIps: readonly OsFloatingIp[]
  searchApplied: boolean
  /** 증가 시 1페이지로 이동 */
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

const [ZONE, POOL, IP_ADDRESS, FIXED_ADDRESS, STATUS] = FLOATING_IP_COLUMN_LABELS

/**
 * 유동 IP 목록 테이블 (Figma 611:24532 — 5컬럼 균등 폭, 모든 헤더 정렬 아이콘, 상태 Badge, 선택 행 하이라이트,
 * specs/032 contracts/ui-contract.md §2.2). 체크박스 컬럼 없음.
 * Fixed 주소는 `textOrDash` 결과를 정렬 accessor로 써서 "-"도 문자열 정렬에 포함되고, 상세 "Fixed IP"와 같은 값이다(FR-013·031).
 * 상태는 상세 항목과 같은 FloatingIpStatusBadge를 쓴다(FR-018). 단일 선택은 useMultiSelect 미지정(029~031 선례).
 * 초기 정렬 없음·10건·1페이지. ColDef.size 미지정.
 */
export default function OpenstackFloatingIpTable({
  floatingIps,
  searchApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: OpenstackFloatingIpTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<OsFloatingIp>[]>(
    () => [
      { id: 'deploymentZone', header: ZONE, accessorKey: 'deploymentZone' },
      { id: 'pool', header: POOL, accessorKey: 'pool' },
      {
        id: 'ipAddress',
        header: IP_ADDRESS,
        accessorKey: 'ipAddress',
        cell: ({ row }: { row: TableRow<OsFloatingIp> }) => <TruncatedText text={row.original.ipAddress} />,
      },
      {
        id: 'fixedIpAddress',
        header: FIXED_ADDRESS,
        accessorFn: (row: OsFloatingIp) => textOrDash(row.fixedIpAddress),
        cell: ({ row }: { row: TableRow<OsFloatingIp> }) => <TruncatedText text={textOrDash(row.original.fixedIpAddress)} />,
      },
      {
        id: 'status',
        header: STATUS,
        accessorKey: 'status',
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<OsFloatingIp> }) => <FloatingIpStatusBadge status={row.original.status} />,
      },
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={floatingIps as OsFloatingIp[]}
      totalCount={floatingIps.length}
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
