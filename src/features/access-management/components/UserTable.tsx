import { useMemo } from 'react'
import { Table, useTablePagination, useTableSort, type ColDef, type RowSelection, type TableRow } from '@innogrid/ui'
import UserStatusBadge from './UserStatusBadge'
import type { UserViewModel } from '../types/access'

interface UserTableProps {
  /** 검색 조건이 적용된 목록 — 필터링은 페이지가 수행한다(globalFilterFn 은 컬럼 변경을 재계산하지 않음, 005 R-11b) */
  users: UserViewModel[]
  searchApplied: boolean
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/** 사용자 목록 테이블 — ACCESS-API-UI-DIFF-002: 정렬·페이징은 클라이언트(innogrid Table 내장). */
export default function UserTable({
  users,
  searchApplied,
  rowSelection,
  setRowSelection,
  isLoading = false,
  isError = false,
  errorMessage,
}: UserTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({ initialState: { pageIndex: 0, pageSize: 10 } })

  const columns = useMemo<ColDef<UserViewModel>[]>(
    () => [
      { id: 'email', header: '이메일', accessorKey: 'email' },
      { id: 'name', header: '이름', accessorKey: 'name' },
      { id: 'organization', header: '소속 기관', accessorFn: (row: UserViewModel) => row.organization ?? '-' },
      {
        id: 'status',
        header: '상태',
        accessorKey: 'status',
        cell: ({ row }: { row: TableRow<UserViewModel> }) => <UserStatusBadge status={row.original.status} statusRaw={row.original.statusRaw} />,
      },
      { id: 'roles', header: '역할', accessorFn: (row: UserViewModel) => (row.roles.length === 0 ? '역할 없음' : row.roles.join(', ')) },
      { id: 'createdAt', header: '생성일시', accessorFn: (row: UserViewModel) => row.createdAt ?? '-' },
    ],
    [],
  )

  // 삭제·필터로 마지막 페이지가 사라지면 pageIndex 를 보정한다
  const lastPageIndex = Math.max(0, Math.ceil(users.length / pagination.pageSize) - 1)
  const clampedPagination = pagination.pageIndex > lastPageIndex ? { ...pagination, pageIndex: lastPageIndex } : pagination

  return (
    <Table
      columns={columns}
      data={users}
      totalCount={users.length}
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
      emptyMessage={searchApplied ? '검색 결과가 없습니다.' : '등록된 사용자가 없습니다.'}
    />
  )
}
