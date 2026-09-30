import { useMemo } from 'react'
import { Table, useTablePagination, useTableSort, type ColDef, type RowSelection } from '@innogrid/ui'
import type { RoleViewModel } from '../types/access'

interface RoleTableProps {
  roles: RoleViewModel[]
  searchApplied: boolean
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/** 역할 목록 테이블 — ACCESS-API-UI-DIFF-002: 정렬·페이징은 클라이언트. */
export default function RoleTable({
  roles,
  searchApplied,
  rowSelection,
  setRowSelection,
  isLoading = false,
  isError = false,
  errorMessage,
}: RoleTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({ initialState: { pageIndex: 0, pageSize: 10 } })

  const columns = useMemo<ColDef<RoleViewModel>[]>(
    () => [
      { id: 'name', header: '이름', accessorKey: 'name' },
      { id: 'description', header: '설명', accessorFn: (row: RoleViewModel) => row.description ?? '-' },
      { id: 'permissionCount', header: '권한 수', accessorKey: 'permissionCount' },
    ],
    [],
  )

  const lastPageIndex = Math.max(0, Math.ceil(roles.length / pagination.pageSize) - 1)
  const clampedPagination = pagination.pageIndex > lastPageIndex ? { ...pagination, pageIndex: lastPageIndex } : pagination

  return (
    <Table
      columns={columns}
      data={roles}
      totalCount={roles.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={clampedPagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '등록된 역할이 없습니다.'}
    />
  )
}
