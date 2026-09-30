import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mutationToast, toastMessages } from '../../../shared/notification/mutationToast'
import { addPermission, createRole, deleteRole, updateRole } from '../api/accessApi'
import { mapRole } from '../api/accessMapper'
import { accessKeys } from '../api/accessQueries'
import type { PermissionFormValue, RoleFormValue, RoleViewModel } from '../types/access'

/**
 * 역할·권한 변경 훅 (specs/027 contracts/api-query-contract.md §4).
 * ACCESS-API-UI-DIFF-005: 권한은 추가만(수정·삭제 API 없음). DIFF-016: 역할 수정은 PUT 전체 교체.
 */
const ROLE = '역할'

function toRequest(value: RoleFormValue) {
  return { name: value.name.trim(), description: value.description.trim() }
}

export function useCreateRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: RoleFormValue) => createRole(toRequest(value)).then((r) => mapRole(r)),
    meta: mutationToast({ success: toastMessages.created(ROLE), failure: toastMessages.failed('역할 생성') }),
    onSuccess: async (created: RoleViewModel) => {
      queryClient.setQueryData(accessKeys.role(created.id), created)
      await queryClient.invalidateQueries({ queryKey: accessKeys.rolesList })
    },
  })
}

/** 역할명이 바뀌면 사용자 응답의 roles(이름)도 달라지므로 사용자 캐시를 함께 갱신한다 */
export function useUpdateRole(roleId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: RoleFormValue) => updateRole(roleId, toRequest(value)).then((r) => mapRole(r)),
    meta: mutationToast({ success: toastMessages.updated(ROLE), failure: toastMessages.failed('역할 수정') }),
    onSuccess: async (updated: RoleViewModel) => {
      queryClient.setQueryData(accessKeys.role(roleId), updated)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: accessKeys.rolesList }),
        queryClient.invalidateQueries({ queryKey: accessKeys.users }),
      ])
    },
  })
}

/** ACCESS-API-UI-DIFF-011: 배정된 사용자 처리 미문서 — 서버 응답에 따르고 사용자 캐시를 재조회한다 */
export function useDeleteRole() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (roleId: string) => deleteRole(roleId).then(() => roleId),
    meta: mutationToast({ success: toastMessages.deleted(ROLE), failure: toastMessages.failed('역할 삭제') }),
    onSuccess: async (roleId: string) => {
      queryClient.removeQueries({ queryKey: accessKeys.role(roleId) })
      queryClient.removeQueries({ queryKey: accessKeys.rolePermissions(roleId) })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: accessKeys.rolesList }),
        queryClient.invalidateQueries({ queryKey: accessKeys.users }),
      ])
    },
  })
}

/** ACCESS-API-UI-DIFF-012: 중복·허용값 검증은 서버 소관(후보 API 없음). 성공 시 권한 목록·역할 상세·역할 목록(권한 수) 갱신 */
export function useAddPermission(roleId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: PermissionFormValue) =>
      addPermission(roleId, {
        resource: value.resource.trim(),
        action: value.action.trim(),
        ...(value.description.trim() !== '' ? { description: value.description.trim() } : {}),
      }),
    meta: mutationToast({ success: '권한이 추가되었습니다.', failure: toastMessages.failed('권한 추가') }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: accessKeys.rolePermissions(roleId) }),
        queryClient.invalidateQueries({ queryKey: accessKeys.role(roleId) }),
        queryClient.invalidateQueries({ queryKey: accessKeys.rolesList }),
      ])
    },
  })
}
