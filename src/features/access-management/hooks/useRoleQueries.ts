import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchRole, fetchRolePermissions, fetchRoles } from '../api/accessApi'
import { mapPermissions, mapRole, mapRoles } from '../api/accessMapper'
import { ACCESS_ID_PATTERN, accessKeys, shouldRetry } from '../api/accessQueries'
import type { RoleViewModel } from '../types/access'

const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

/**
 * ACCESS-API-UI-DIFF-015: 알람 role-candidates·자원 탐색기 roles 는 배포 인프라 역할이라 재사용하지 않는다.
 * 사용자 상세(부여 옵션)·권한 페이지(역할 선택)·역할 목록이 공유하므로 staleTime 60s.
 */
export function useRolesQuery(enabled = true) {
  return useQuery({
    queryKey: accessKeys.rolesList,
    queryFn: ({ signal }) => fetchRoles(signal).then(mapRoles),
    enabled,
    staleTime: 60_000,
    ...COMMON,
  })
}

export function useRoleQuery(roleId: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: accessKeys.role(roleId),
    queryFn: ({ signal }) => fetchRole(roleId, signal).then((r) => mapRole(r)),
    enabled: ACCESS_ID_PATTERN.test(roleId),
    initialData: () => queryClient.getQueryData<RoleViewModel[]>(accessKeys.rolesList)?.find((role) => role.id === roleId),
    staleTime: 0,
    ...COMMON,
  })
}

/** ACCESS-API-UI-DIFF-004: 응답 구조 미문서 → mapPermissions 가 허용 형태만 통과시킨다 */
export function useRolePermissionsQuery(roleId: string | null) {
  return useQuery({
    queryKey: accessKeys.rolePermissions(roleId ?? ''),
    queryFn: ({ signal }) => fetchRolePermissions(roleId ?? '', signal).then(mapPermissions),
    enabled: roleId !== null && ACCESS_ID_PATTERN.test(roleId),
    ...COMMON,
  })
}
