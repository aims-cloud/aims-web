import { useEffect, useMemo } from 'react'
import {
  Badge,
  CellCheckbox,
  HeaderCheckbox,
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type HeaderCheckboxProps,
  type PaginationState,
  type RowSelection,
  type TableRow,
} from '@innogrid/ui'
import { statusBadgeColor, statusLabel } from '../model/virtualServerGroupPresentation'
import type { VirtualServer } from '../types/virtualServerGroup'

interface GroupMemberTableProps {
  members: VirtualServer[]
  connectionTextOf: (virtualServerId: string) => string
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  pageResetKey: number
  searchApplied: boolean
}

/**
 * 상세 > 가상서버 소속 표 (Figma 1:51354 — 체크박스 + Host·가상서버명·IP·연결·상태·생성 일시).
 * 연결 컬럼은 맵 간선에서 파생된 문자열이다(FR-031).
 */
export default function GroupMemberTable({
  members,
  connectionTextOf,
  rowSelection,
  setRowSelection,
  pageResetKey,
  searchApplied,
}: GroupMemberTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<VirtualServer>[]>(
    () => [
      {
        id: 'select',
        size: 45,
        header: ({ table }: HeaderCheckboxProps<VirtualServer>) => <HeaderCheckbox table={table} />,
        cell: ({ row }: { row: TableRow<VirtualServer> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      { id: 'host', header: 'Host', accessorKey: 'host' },
      { id: 'name', header: '가상서버명', accessorKey: 'name' },
      { id: 'ip', header: 'IP', accessorFn: (row: VirtualServer) => row.ipAddresses.join(', ') },
      {
        id: 'connection',
        header: '연결 (IP:PORT)',
        enableSorting: false,
        accessorFn: (row: VirtualServer) => connectionTextOf(row.id),
      },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: VirtualServer) => statusLabel(row.status),
        cell: ({ row }: { row: TableRow<VirtualServer> }) => (
          <Badge color={statusBadgeColor(row.original.status)}>
            {statusLabel(row.original.status)}
          </Badge>
        ),
      },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt' },
    ],
    [connectionTextOf],
  )

  return (
    <Table
      useMultiSelect
      columns={columns}
      data={members}
      totalCount={members.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '소속된 가상서버가 없습니다.'}
    />
  )
}
