import { useState } from 'react'
import { Badge, Button, Select, Tooltip } from '@innogrid/ui'
import { accessErrorMessage } from '../api/accessQueries'
import { useRolesQuery } from '../hooks/useRoleQueries'
import { useAssignRole, useRemoveRole } from '../hooks/useUserMutations'
import { assignableRoles, roleLookup } from '../model/roleLookup'
import RoleRemoveDialog from './RoleRemoveDialog'
import type { RoleViewModel, UserViewModel } from '../types/access'

interface RoleOption {
  value: string
  label: string
}

interface UserRolePanelProps {
  user: UserViewModel
  isSelf: boolean
}

const REASON_TEXT = {
  missing: '역할 목록에서 찾을 수 없어 해제할 수 없습니다.',
  duplicate: '같은 이름의 역할이 여러 개라 해제할 수 없습니다.',
} as const

/**
 * 사용자 상세 역할 영역 (specs/027 ui-contract §3, US3).
 * ACCESS-API-UI-DIFF-003: 역할명 ↔ roleId 대응은 roleLookup. 대응 불가 역할은 해제 버튼 없이 사유 Tooltip.
 * 역할 목록 조회 실패는 "옵션 없음"이 아니라 조회 실패로 표시하고 부여를 비활성화한다.
 */
export default function UserRolePanel({ user, isSelf }: UserRolePanelProps) {
  const rolesQuery = useRolesQuery()
  const assign = useAssignRole(user.id)
  const remove = useRemoveRole(user.id)
  const [selected, setSelected] = useState<RoleOption | null>(null)
  const [removeTarget, setRemoveTarget] = useState<RoleViewModel | null>(null)

  const roles = rolesQuery.data ?? []
  const assignments = roleLookup(user.roles, roles)
  const options: RoleOption[] = assignableRoles(user.roles, roles).map((role) => ({ value: role.id, label: role.name }))
  const rolesUnavailable = rolesQuery.isError || rolesQuery.isPending

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-gray-900">보유 역할</span>
        {assignments.length === 0 ? (
          <p className="text-[13px] text-gray-300">부여된 역할이 없습니다.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-25 border-y border-gray-100">
            {assignments.map((assignment) => (
              <li key={assignment.name} className="flex h-[42px] items-center justify-between px-3.5">
                <span className="text-[13px] font-medium text-gray-700">{assignment.name}</span>
                {assignment.role !== null ? (
                  <Button color="secondary" size="small" onClick={() => setRemoveTarget(assignment.role)} disabled={remove.isPending}>
                    해제
                  </Button>
                ) : (
                  <Tooltip content={rolesQuery.isPending ? '역할 목록을 불러오는 중입니다.' : rolesQuery.isError ? '역할 목록을 불러오지 못해 해제할 수 없습니다.' : REASON_TEXT[assignment.reason ?? 'missing']}>
                    <Badge color="neutral">해제 불가</Badge>
                  </Tooltip>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-semibold text-gray-900">역할 부여</span>
        <div className="flex items-center gap-1.5">
          <Select
            options={options}
            value={selected}
            onChange={setSelected}
            placeholder={rolesQuery.isPending ? '역할 목록을 불러오는 중…' : options.length === 0 ? '부여할 수 있는 역할이 없습니다.' : '역할을 선택해주세요.'}
            isError={rolesQuery.isError}
            isDisabled={rolesUnavailable || options.length === 0}
            customSize={{ width: 280 }}
          />
          <Button
            color="primary"
            disabled={selected === null || rolesUnavailable || assign.isPending}
            onClick={() => {
              if (selected === null) return
              assign.mutate({ roleId: selected.value, isSelf }, { onSuccess: () => setSelected(null) })
            }}
          >
            {assign.isPending ? '부여 중…' : '부여'}
          </Button>
        </div>
        {rolesQuery.isError && (
          <p role="alert" className="text-[13px] text-red-500">
            {accessErrorMessage(rolesQuery.error, '역할', '역할 목록을 불러오지 못했습니다.')}
          </p>
        )}
      </div>
      <RoleRemoveDialog
        target={removeTarget}
        isSelf={isSelf}
        isPending={remove.isPending}
        onConfirm={(role) => remove.mutate({ roleId: role.id, isSelf }, { onSuccess: () => setRemoveTarget(null) })}
        onClose={() => setRemoveTarget(null)}
      />
    </div>
  )
}
