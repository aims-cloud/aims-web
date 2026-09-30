import { useMutation, useQueryClient } from '@tanstack/react-query'
import { logout, revalidateUser } from '../../auth/model/authSession'
import { mutationToast, toastMessages } from '../../../shared/notification/mutationToast'
import { assignRole, changeUserStatus, createUser, deleteUser, removeRole, updateUser } from '../api/accessApi'
import { mapUser } from '../api/accessMapper'
import { accessKeys } from '../api/accessQueries'
import { USER_STATUS_LABELS } from '../model/labels'
import type { UserCreateFormValue, UserEditFormValue, UserStatus, UserViewModel } from '../types/access'

/**
 * 사용자 변경 훅 (specs/027 contracts/api-query-contract.md §4).
 * 결과 알림은 025 공통 Mutation 토스트. 성공 콜백에서만 닫기·이동, 실패 시 호출부가 Modal·입력 유지. optimistic update 없음.
 * ACCESS-API-UI-DIFF-009·010: 본인 대상 작업 — 삭제 성공 시 logout, 역할·상태 변경 성공 시 revalidateUser(표시 역할 갱신, FR-047).
 */
const USER = '사용자'

interface SelfAware {
  /** 대상이 현재 로그인 사용자인지 — 호출부가 useAuth().user.id 와 비교해 넘긴다 */
  isSelf: boolean
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: UserCreateFormValue) =>
      createUser({
        email: value.email.trim(),
        password: value.password,
        name: value.name.trim(),
        ...(value.organization.trim() !== '' ? { organization: value.organization.trim() } : {}),
      }).then((u) => mapUser(u)),
    meta: mutationToast({ success: toastMessages.created(USER), failure: toastMessages.failed('사용자 생성') }),
    onSuccess: async (created: UserViewModel) => {
      queryClient.setQueryData(accessKeys.user(created.id), created)
      await queryClient.invalidateQueries({ queryKey: accessKeys.usersList })
    },
  })
}

/** ACCESS-API-UI-DIFF-007: PUT name·organization 만 — 이메일·비밀번호는 변경 불가 */
export function useUpdateUser(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: UserEditFormValue) =>
      updateUser(userId, { name: value.name.trim(), organization: value.organization.trim() }).then((u) => mapUser(u)),
    meta: mutationToast({ success: toastMessages.updated(USER), failure: toastMessages.failed('사용자 수정') }),
    onSuccess: async (updated: UserViewModel) => {
      queryClient.setQueryData(accessKeys.user(userId), updated)
      await queryClient.invalidateQueries({ queryKey: accessKeys.usersList })
    },
  })
}

/** ACCESS-API-UI-DIFF-006: 전이 규칙 미문서 — 서버 거부(4xx message)는 공통 토스트가 안내 */
export function useChangeUserStatus(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: SelfAware & { status: Exclude<UserStatus, 'unknown'> }) => changeUserStatus(userId, vars.status).then(() => vars),
    meta: mutationToast<SelfAware & { status: UserStatus }, unknown>({
      success: (vars) => `상태가 ${USER_STATUS_LABELS[vars.status]}(으)로 변경되었습니다.`,
      failure: toastMessages.failed('상태 변경'),
    }),
    onSuccess: async (vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: accessKeys.user(userId) }),
        queryClient.invalidateQueries({ queryKey: accessKeys.usersList }),
      ])
      // 본인 상태 변경 — 토큰이 무효화됐다면 validate 401 → 023 규칙으로 세션 정리(analyze U1)
      if (vars.isSelf) await revalidateUser()
    },
  })
}

export function useDeleteUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: SelfAware & { userId: string }) => deleteUser(vars.userId).then(() => vars),
    meta: mutationToast({ success: toastMessages.deleted(USER), failure: toastMessages.failed('사용자 삭제') }),
    onSuccess: async (vars) => {
      if (vars.isSelf) {
        // 본인 삭제 — 캐시 정리는 logout 이 전부 수행하므로 invalidate 를 건너뛴다(analyze C1)
        await logout(queryClient)
        return
      }
      queryClient.removeQueries({ queryKey: accessKeys.user(vars.userId) })
      await queryClient.invalidateQueries({ queryKey: accessKeys.usersList })
    },
  })
}

async function refreshAfterRoleChange(queryClient: ReturnType<typeof useQueryClient>, userId: string, isSelf: boolean) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: accessKeys.user(userId) }),
    queryClient.invalidateQueries({ queryKey: accessKeys.usersList }),
  ])
  if (isSelf) await revalidateUser()
}

export function useAssignRole(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: SelfAware & { roleId: string }) => assignRole(userId, vars.roleId).then(() => vars),
    meta: mutationToast({ success: '역할이 부여되었습니다.', failure: toastMessages.failed('역할 부여') }),
    onSuccess: (vars) => refreshAfterRoleChange(queryClient, userId, vars.isSelf),
  })
}

export function useRemoveRole(userId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (vars: SelfAware & { roleId: string }) => removeRole(userId, vars.roleId).then(() => vars),
    meta: mutationToast({ success: '역할이 해제되었습니다.', failure: toastMessages.failed('역할 해제') }),
    onSuccess: (vars) => refreshAfterRoleChange(queryClient, userId, vars.isSelf),
  })
}
