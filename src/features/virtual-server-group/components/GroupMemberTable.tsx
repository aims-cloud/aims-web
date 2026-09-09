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
import { connectionsText, statusBadgeColor, statusLabel } from '../model/virtualServerGroupPresentation'
import type { GroupMember } from '../types/virtualServerGroup'

interface GroupMemberTableProps {
  members: GroupMember[]
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  pageResetKey: number
  searchApplied: boolean
  isLoading: boolean
  isError: boolean
  errorMessage?: string
}

/**
 * 상세 > 가상서버 소속 표 (Figma 1:51354).
 * VSG-API-UI-DIFF-005: API GroupServer에 생성 일시가 없어 해당 컬럼을 제거(7→6컬럼)하고,
 * 연결(IP:PORT) 컬럼은 간선 파생 계산 대신 서버가 계산한 `connections`를 표시한다. IP는 단일 문자열.
 */
export default function GroupMemberTable({
  members,
  rowSelection,
  setRowSelection,
  pageResetKey,
  searchApplied,
  isLoading,
  isError,
  errorMessage,
}: GroupMemberTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<GroupMember>[]>(
    () => [
      {
        id: 'select',
        size: 45,
        header: ({ table }: HeaderCheckboxProps<GroupMember>) => <HeaderCheckbox table={table} />,
        cell: ({ row }: { row: TableRow<GroupMember> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      { id: 'host', header: 'Host', accessorFn: (row: GroupMember) => (row.host === '' ? '-' : row.host) },
      { id: 'name', header: '가상서버명', accessorKey: 'name' },
      { id: 'ip', header: 'IP', accessorFn: (row: GroupMember) => (row.ip === '' ? '-' : row.ip) },
      { id: 'connection', header: '연결 (IP:PORT)', enableSorting: false, accessorFn: connectionsText },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: GroupMember) => statusLabel(row.status),
        cell: ({ row }: { row: TableRow<GroupMember> }) => (
          <Badge color={statusBadgeColor(row.original.status)}>{statusLabel(row.original.status)}</Badge>
        ),
      },
    ],
    [],
  )

  return (
    <Table
      useMultiSelect
      columns={columns}
      data={members}
      totalCount={members.length}
      getRowId={(row) => row.memberId}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '소속된 가상서버가 없습니다.'}
    />
  )
}
