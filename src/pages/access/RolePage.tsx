import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTableSelection } from '@innogrid/ui'
import { accessErrorMessage } from '../../features/access-management/api/accessQueries'
import RoleBottomPanel from '../../features/access-management/components/RoleBottomPanel'
import RoleDeleteDialog from '../../features/access-management/components/RoleDeleteDialog'
import RoleFormModal from '../../features/access-management/components/RoleFormModal'
import RoleTable from '../../features/access-management/components/RoleTable'
import RoleToolbar from '../../features/access-management/components/RoleToolbar'
import { useCreateRole, useDeleteRole, useUpdateRole } from '../../features/access-management/hooks/useRoleMutations'
import { useRolesQuery } from '../../features/access-management/hooks/useRoleQueries'
import { matchesRoleSearch } from '../../features/access-management/model/roleSearch'
import type { RoleSearchColumn, RoleViewModel } from '../../features/access-management/types/access'

type FormModalState = { mode: 'create' } | { mode: 'edit'; target: RoleViewModel }

function EditRoleModal({ target, onClose }: { target: RoleViewModel; onClose: () => void }) {
  const updateRole = useUpdateRole(target.id)
  return (
    <RoleFormModal
      mode="edit"
      initialValue={{ name: target.name, description: target.description ?? '' }}
      isSubmitting={updateRole.isPending}
      onSubmit={(value) => updateRole.mutate(value, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}

/**
 * 권한 관리 > 역할 목록 (specs/027-permission-management US4, ui-contract §5).
 * ACCESS-API-UI-DIFF-002: GET /roles 파라미터 없음 → 클라이언트 검색·정렬·페이징.
 */
export default function RolePage() {
  const navigate = useNavigate()
  const { rowSelection, setRowSelection } = useTableSelection()
  const [searchColumn, setSearchColumn] = useState<RoleSearchColumn>(null)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [formModal, setFormModal] = useState<FormModalState | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RoleViewModel | null>(null)
  const [toolbarKey, setToolbarKey] = useState(0)

  const rolesQuery = useRolesQuery()
  const createRole = useCreateRole()
  const deleteRole = useDeleteRole()
  const roles = rolesQuery.isError ? [] : (rolesQuery.data ?? [])

  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedRole = roles.find((role) => role.id === selectedId) ?? null
  const filteredRoles = roles.filter((role) => matchesRoleSearch(role, searchKeyword, searchColumn))

  const clearSelectionIfFilteredOut = (keyword: string, column: RoleSearchColumn) => {
    if (selectedRole !== null && !matchesRoleSearch(selectedRole, keyword, column)) setRowSelection({})
  }

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <RoleToolbar
        key={toolbarKey}
        hasSelection={selectedRole !== null}
        onClickCreate={() => setFormModal({ mode: 'create' })}
        onClickEdit={() => selectedRole !== null && setFormModal({ mode: 'edit', target: selectedRole })}
        onClickDelete={() => setDeleteTarget(selectedRole)}
        onChangeSearchColumn={(column) => {
          setSearchColumn(column)
          clearSelectionIfFilteredOut(searchKeyword, column)
        }}
        onSearch={(keyword) => {
          setSearchKeyword(keyword)
          clearSelectionIfFilteredOut(keyword, searchColumn)
        }}
        isRefreshing={rolesQuery.isFetching}
        onClickRefresh={() => {
          setSearchKeyword('')
          setSearchColumn(null)
          setRowSelection({})
          setToolbarKey((key) => key + 1)
          void rolesQuery.refetch()
        }}
      />
      <div className="grid min-h-0 flex-1">
        <RoleTable
          roles={filteredRoles}
          searchApplied={searchKeyword !== ''}
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
          isLoading={rolesQuery.isPending}
          isError={rolesQuery.isError}
          errorMessage={rolesQuery.isError ? accessErrorMessage(rolesQuery.error, '역할') : undefined}
        />
      </div>
      {selectedRole !== null && <RoleBottomPanel role={selectedRole} onClickDetail={(role) => navigate(`/access/roles/${role.id}`)} />}
      {formModal?.mode === 'create' && (
        <RoleFormModal
          mode="create"
          isSubmitting={createRole.isPending}
          onSubmit={(value) => createRole.mutate(value, { onSuccess: () => setFormModal(null) })}
          onClose={() => setFormModal(null)}
        />
      )}
      {formModal?.mode === 'edit' && <EditRoleModal target={formModal.target} onClose={() => setFormModal(null)} />}
      <RoleDeleteDialog
        target={deleteTarget}
        isPending={deleteRole.isPending}
        onConfirm={(target) =>
          deleteRole.mutate(target.id, {
            onSuccess: () => {
              setDeleteTarget(null)
              setRowSelection({})
            },
          })
        }
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  )
}
