import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, IconButton, Select } from '@innogrid/ui'
import { ACCESS_ID_PATTERN, accessErrorMessage } from '../../features/access-management/api/accessQueries'
import FieldLabel from '../../features/access-management/components/FieldLabel'
import PermissionAddModal from '../../features/access-management/components/PermissionAddModal'
import RolePermissionTable from '../../features/access-management/components/RolePermissionTable'
import { useAddPermission } from '../../features/access-management/hooks/useRoleMutations'
import { useRolePermissionsQuery, useRolesQuery } from '../../features/access-management/hooks/useRoleQueries'
import EmptyTabContent from '../../shared/components/EmptyTabContent'

interface RoleOption {
  value: string
  label: string
}

const ROLE_ID_PARAM = 'roleId'

/** 권한 추가 Modal — 역할 id 에 묶인 useAddPermission 을 쓰기 위해 분리 */
function AddPermissionModal({ roleId, roleName, onClose }: { roleId: string; roleName: string; onClose: () => void }) {
  const addPermission = useAddPermission(roleId)
  return (
    <PermissionAddModal
      roleName={roleName}
      isSubmitting={addPermission.isPending}
      onSubmit={(value) => addPermission.mutate(value, { onSuccess: onClose })}
      onClose={onClose}
    />
  )
}

/**
 * 권한 관리 > 권한 (specs/027-permission-management US5, ui-contract §6).
 * 흐름: 역할 선택(?roleId= 동기화) → 해당 역할 권한 조회 → 권한 추가.
 * ACCESS-API-UI-DIFF-005: 권한 수정·삭제·전체 목록 UI 없음(API 없음).
 * ACCESS-API-UI-DIFF-004: 응답 구조 미문서 → mapper 허용 형태 외는 계약 오류 문구. 설명 열은 항목에 값이 있을 때만.
 */
export default function PermissionPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [isAddOpen, setIsAddOpen] = useState(false)

  const rolesQuery = useRolesQuery()
  const roles = rolesQuery.data ?? []
  const requestedRoleId = searchParams.get(ROLE_ID_PARAM)
  const selectedRole = requestedRoleId !== null ? (roles.find((role) => role.id === requestedRoleId) ?? null) : null
  const roleMissing = requestedRoleId !== null && rolesQuery.isSuccess && selectedRole === null

  const permissionsQuery = useRolePermissionsQuery(selectedRole?.id ?? null)
  const permissions = permissionsQuery.isError ? [] : (permissionsQuery.data ?? [])
  const showDescription = permissions.some((permission) => permission.description !== null)

  const options: RoleOption[] = roles.map((role) => ({ value: role.id, label: role.name }))
  const selectedOption = selectedRole === null ? null : { value: selectedRole.id, label: selectedRole.name }

  const selectRole = (next: RoleOption | null) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev)
        if (next === null || !ACCESS_ID_PATTERN.test(next.value)) params.delete(ROLE_ID_PARAM)
        else params.set(ROLE_ID_PARAM, next.value)
        return params
      },
      { replace: true },
    )
  }

  return (
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <div className="flex items-end justify-between">
        <div className="flex items-end gap-3">
          <div className="flex flex-col gap-2">
            <FieldLabel required>역할</FieldLabel>
            <Select
              options={options}
              value={selectedOption}
              onChange={selectRole}
              placeholder={rolesQuery.isPending ? '역할 목록을 불러오는 중…' : '역할을 선택해주세요.'}
              isError={rolesQuery.isError}
              isDisabled={rolesQuery.isPending || rolesQuery.isError}
              customSize={{ width: 280 }}
            />
          </div>
          <Button color="primary" disabled={selectedRole === null} onClick={() => setIsAddOpen(true)}>
            권한 추가
          </Button>
        </div>
        <IconButton
          icon="refresh"
          tooltip="새로고침"
          disabled={rolesQuery.isFetching || permissionsQuery.isFetching}
          onClick={() => {
            void rolesQuery.refetch()
            if (selectedRole !== null) void permissionsQuery.refetch()
          }}
        />
      </div>
      {rolesQuery.isError && (
        <p role="alert" className="text-[13px] text-red-500">
          {accessErrorMessage(rolesQuery.error, '역할', '역할 목록을 불러오지 못했습니다.')}
        </p>
      )}
      {roleMissing && (
        <p role="alert" className="text-[13px] text-red-500">
          선택한 역할을 찾을 수 없습니다. 목록에서 역할을 다시 선택해주세요.
        </p>
      )}
      {selectedRole === null ? (
        <EmptyTabContent message="역할을 선택하면 권한 목록이 표시됩니다." />
      ) : (
        <RolePermissionTable
          permissions={permissions}
          showDescription={showDescription}
          isLoading={permissionsQuery.isPending}
          isError={permissionsQuery.isError}
          errorMessage={
            permissionsQuery.isError ? accessErrorMessage(permissionsQuery.error, '권한', '권한 목록을 불러오지 못했습니다.') : undefined
          }
        />
      )}
      {isAddOpen && selectedRole !== null && (
        <AddPermissionModal roleId={selectedRole.id} roleName={selectedRole.name} onClose={() => setIsAddOpen(false)} />
      )}
    </div>
  )
}
