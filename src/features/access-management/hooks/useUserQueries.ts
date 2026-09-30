import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchUser, fetchUsers } from '../api/accessApi'
import { mapUser, mapUsers } from '../api/accessMapper'
import { ACCESS_ID_PATTERN, accessKeys, shouldRetry } from '../api/accessQueries'
import type { UserViewModel } from '../types/access'

/** 조회 훅 (specs/027 contracts/api-query-contract.md §2). 자동 재조회 없음, 새로고침 = refetch(). */
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

export function useUsersQuery() {
  return useQuery({
    queryKey: accessKeys.usersList,
    queryFn: ({ signal }) => fetchUsers(signal).then(mapUsers),
    ...COMMON,
  })
}

/** 상세 = 목록 항목과 동일 스키마 → 목록 캐시로 즉시 표시 후 staleTime 0 으로 재확인 */
export function useUserQuery(userId: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: accessKeys.user(userId),
    queryFn: ({ signal }) => fetchUser(userId, signal).then((u) => mapUser(u)),
    enabled: ACCESS_ID_PATTERN.test(userId),
    initialData: () => queryClient.getQueryData<UserViewModel[]>(accessKeys.usersList)?.find((user) => user.id === userId),
    staleTime: 0,
    ...COMMON,
  })
}
