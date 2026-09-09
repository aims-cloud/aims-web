import { useQuery } from '@tanstack/react-query'
import {
  fetchCandidates,
  fetchDeployZones,
  fetchGroup,
  fetchGroupServers,
  fetchGroups,
  fetchNetworkMap,
} from '../api/vsgApi'
import { mapCandidates, mapDeployZones, mapGroup, mapGroups, mapMembers, mapNetworkMap } from '../api/vsgMapper'
import { GROUP_ID_PATTERN, shouldRetry, vsgKeys } from '../api/vsgQueries'

/**
 * 조회 훅 (contracts/api-query-contract.md §2). 자동 재조회 전부 차단(FR-068):
 * refetchInterval 없음, windowFocus·reconnect off. 새로고침 = refetch().
 */
const COMMON = { retry: shouldRetry, refetchOnWindowFocus: false, refetchOnReconnect: false } as const

export function useGroupsQuery() {
  return useQuery({
    queryKey: vsgKeys.list,
    queryFn: ({ signal }) => fetchGroups(signal).then(mapGroups),
    ...COMMON,
  })
}

export function useGroupQuery(groupId: string) {
  return useQuery({
    queryKey: vsgKeys.group(groupId),
    queryFn: ({ signal }) => fetchGroup(groupId, signal).then((g) => mapGroup(g)),
    enabled: GROUP_ID_PATTERN.test(groupId),
    ...COMMON,
  })
}

export function useGroupMembersQuery(groupId: string, enabled = true) {
  return useQuery({
    queryKey: vsgKeys.servers(groupId),
    queryFn: ({ signal }) => fetchGroupServers(groupId, signal).then(mapMembers),
    enabled: enabled && GROUP_ID_PATTERN.test(groupId),
    ...COMMON,
  })
}

/** 선택 모달이 열릴 때만 요청 */
export function useCandidatesQuery(groupId: string, open: boolean) {
  return useQuery({
    queryKey: vsgKeys.candidates(groupId),
    queryFn: ({ signal }) => fetchCandidates(groupId, signal).then(mapCandidates),
    enabled: open && GROUP_ID_PATTERN.test(groupId),
    ...COMMON,
  })
}

export function useNetworkMapQuery(groupId: string) {
  return useQuery({
    queryKey: vsgKeys.networkMap(groupId),
    queryFn: ({ signal }) => fetchNetworkMap(groupId, signal).then(mapNetworkMap),
    enabled: GROUP_ID_PATTERN.test(groupId),
    ...COMMON,
  })
}

/** 그룹 폼 모달이 열릴 때만 요청 */
export function useDeployZonesQuery(open: boolean) {
  return useQuery({
    queryKey: vsgKeys.deployZones,
    queryFn: ({ signal }) => fetchDeployZones(signal).then(mapDeployZones),
    enabled: open,
    ...COMMON,
  })
}
