import { useMemo } from 'react'
import { Table, type ColDef } from '@innogrid/ui'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import type { PermissionViewModel } from '../types/access'

interface RolePermissionTableProps {
  permissions: PermissionViewModel[]
  /** 서버가 설명을 제공할 때만 열 표시(DIFF-004 실측 전: 항목에 description 이 하나라도 있으면 true) */
  showDescription: boolean
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/**
 * 역할 권한 테이블 — 역할 상세·권한 페이지 공용 (specs/027 ui-contract §5·§6).
 * ACCESS-API-UI-DIFF-005: 수정·삭제 열 없음(API 없음). 페이지네이션 없음(역할당 권한 수는 작다고 가정).
 */
export default function RolePermissionTable({
  permissions,
  showDescription,
  isLoading = false,
  isError = false,
  errorMessage,
}: RolePermissionTableProps) {
  const columns = useMemo<ColDef<PermissionViewModel>[]>(
    () => [
      { id: 'resource', header: '리소스', accessorKey: 'resource' },
      { id: 'action', header: '액션', accessorKey: 'action' },
      ...(showDescription
        ? [{ id: 'description', header: '설명', accessorFn: (row: PermissionViewModel) => row.description ?? '-' } satisfies ColDef<PermissionViewModel>]
        : []),
    ],
    [showDescription],
  )

  if (!isLoading && !isError && permissions.length === 0) {
    return <EmptyTabContent message="연결된 권한이 없습니다." />
  }

  return (
    <div className="grid h-[320px]">
      <Table
        columns={columns}
        data={permissions}
        totalCount={permissions.length}
        getRowId={(row) => row.key}
        usePagination={false}
        isLoading={isLoading}
        isError={isError}
        errorMessage={errorMessage}
        emptyMessage="연결된 권한이 없습니다."
      />
    </div>
  )
}
