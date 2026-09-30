import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button, Loading } from '@innogrid/ui'
import { parsePermissionKey } from '../../features/access-management/api/accessMapper'
import { ACCESS_ID_PATTERN, accessErrorMessage, classifyAccessError } from '../../features/access-management/api/accessQueries'
import RoleDeleteDialog from '../../features/access-management/components/RoleDeleteDialog'
import RoleFormModal from '../../features/access-management/components/RoleFormModal'
import RolePermissionTable from '../../features/access-management/components/RolePermissionTable'
import { useDeleteRole, useUpdateRole } from '../../features/access-management/hooks/useRoleMutations'
import { useRoleQuery } from '../../features/access-management/hooks/useRoleQueries'
import type { RoleViewModel } from '../../features/access-management/types/access'
import ContentCard from '../../shared/components/ContentCard'
import KeyValueTable from '../../shared/components/KeyValueTable'

function NotFoundMessage({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-start gap-3 px-6 pb-6">
      <p className="text-[13px] text-gray-600">{text}</p>
      <Link to="/access/roles" className="text-[13px] text-status-positive underline">
        역할 목록으로 이동
      </Link>
    </div>
  )
}

/**
 * 역할 상세 (specs/027-permission-management US4, ui-contract §5).
 * 연결된 권한은 역할 응답의 permissions(`리소스:액션` 문자열)를 관대하게 분해해 표시한다(analyze U2).
 * 권한 추가는 권한 페이지에서만 제공한다(`권한 관리로 이동` → ?roleId=).
 */
export default function RoleDetailPage() {
  const { roleId = '' } = useParams()
  const navigate = useNavigate()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<RoleViewModel | null>(null)

  const roleQuery = useRoleQuery(roleId)
  const updateRole = useUpdateRole(roleId)
  const deleteRole = useDeleteRole()

  if (!ACCESS_ID_PATTERN.test(roleId)) {
    return <NotFoundMessage text="존재하지 않는 역할입니다." />
  }

  if (roleQuery.isPending) {
    return (
      <div className="flex items-center justify-center px-6 pb-6 pt-10">
        <Loading label="역할 정보를 불러오는 중입니다." />
      </div>
    )
  }

  if (roleQuery.isError) {
    const kind = classifyAccessError(roleQuery.error)
    if (kind === 'not-found' || kind === 'forbidden') {
      return <NotFoundMessage text={accessErrorMessage(roleQuery.error, '역할')} />
    }
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p role="alert" className="text-[13px] text-red-500">
          {accessErrorMessage(roleQuery.error, '역할')}
        </p>
        <Button color="secondary" onClick={() => void roleQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    )
  }

  const role = roleQuery.data
  const permissions = role.permissions.map(parsePermissionKey)

  const detailItems = [
    { label: '이름', value: role.name },
    { label: '설명', value: role.description ?? '-' },
    { label: '권한 수', value: String(role.permissionCount) },
    { label: '역할 ID', value: role.id },
  ]

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <div className="flex items-center gap-1.5">
        <Button color="secondary" onClick={() => setIsEditOpen(true)}>
          편집
        </Button>
        <Button color="secondary" onClick={() => setDeleteTarget(role)}>
          삭제
        </Button>
        <Button color="tertiary" onClick={() => navigate(`/access/permissions?roleId=${role.id}`)}>
          권한 관리로 이동
        </Button>
      </div>
      <ContentCard title="상세 정보">
        <KeyValueTable items={detailItems} />
      </ContentCard>
      <ContentCard title="권한">
        <RolePermissionTable permissions={permissions} showDescription={false} />
      </ContentCard>
      {isEditOpen && (
        <RoleFormModal
          mode="edit"
          initialValue={{ name: role.name, description: role.description ?? '' }}
          isSubmitting={updateRole.isPending}
          onSubmit={(value) => updateRole.mutate(value, { onSuccess: () => setIsEditOpen(false) })}
          onClose={() => setIsEditOpen(false)}
        />
      )}
      <RoleDeleteDialog
        target={deleteTarget}
        isPending={deleteRole.isPending}
        onConfirm={(target) =>
          deleteRole.mutate(target.id, {
            onSuccess: () => {
              setDeleteTarget(null)
              navigate('/access/roles')
            },
          })
        }
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
