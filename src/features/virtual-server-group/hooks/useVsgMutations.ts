import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  addGroupServers,
  createGroup,
  deleteGroup,
  removeGroupServer,
  saveNetworkMap,
  updateGroup,
} from '../api/vsgApi'
import { mapGroup, mapNetworkMap, toEdgeRequests, toGroupRequest } from '../api/vsgMapper'
import { mutationToast, toUserErrorMessage, toastMessages } from '../../../shared/notification/mutationToast'
import { vsgKeys } from '../api/vsgQueries'
import type { GroupInput, NetworkMapEdge, VirtualServerGroup } from '../types/virtualServerGroup'

/**
 * 변경 훅 (contracts/api-query-contract.md §3). 성공 콜백에서만 캐시 갱신·닫기·이동을 수행하고,
 * 실패 시 호출부가 입력값·draft를 보존한다. optimistic update 없음.
 *
 * VSG-API-UI-DIFF-024: 소속 해제·그룹 삭제는 vm-groups API만 호출한다(VM 삭제 API 미사용).
 * VSG-API-UI-DIFF-023: 그룹 삭제 cascade(소속·맵)는 서버 소관 — 관련 key만 제거한다.
 * VSG-API-UI-DIFF-021: 새로고침·갱신은 영향받는 key만 invalidate한다.
 *
 * 결과 알림은 공통 Mutation 토스트(meta.toast, specs/025-common-mutation-toast)가 최종 결과에 1회 표시한다.
 * 성공 토스트는 API 성공 직후 뜨며 invalidate(재조회) 결과와 무관하다 — 재조회 실패는 각 화면의 조회 오류 표시가 담당한다.
 */
const GROUP = '가상서버 그룹'

export function useCreateGroup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: GroupInput) => createGroup(toGroupRequest(input)).then((g) => mapGroup(g)),
    meta: mutationToast({ success: toastMessages.created(GROUP), failure: toastMessages.failed('가상서버 그룹 생성') }),
    onSuccess: async (created: VirtualServerGroup) => {
      queryClient.setQueryData(vsgKeys.group(created.id), created)
      await queryClient.invalidateQueries({ queryKey: vsgKeys.list })
    },
  })
}

export function useUpdateGroup(groupId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: GroupInput) => updateGroup(groupId, toGroupRequest(input)).then((g) => mapGroup(g)),
    meta: mutationToast({ success: toastMessages.updated(GROUP), failure: toastMessages.failed('가상서버 그룹 수정') }),
    onSuccess: async (updated: VirtualServerGroup) => {
      queryClient.setQueryData(vsgKeys.group(groupId), updated)
      await queryClient.invalidateQueries({ queryKey: vsgKeys.list })
    },
  })
}

export function useDeleteGroup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (groupId: string) => deleteGroup(groupId).then(() => groupId),
    meta: mutationToast({ success: toastMessages.deleted(GROUP), failure: toastMessages.failed('가상서버 그룹 삭제') }),
    onSuccess: async (groupId: string) => {
      queryClient.removeQueries({ queryKey: vsgKeys.group(groupId) })
      queryClient.removeQueries({ queryKey: vsgKeys.servers(groupId) })
      queryClient.removeQueries({ queryKey: vsgKeys.networkMap(groupId) })
      queryClient.removeQueries({ queryKey: vsgKeys.candidates(groupId) })
      await queryClient.invalidateQueries({ queryKey: vsgKeys.list })
    },
  })
}

/** VSG-API-UI-DIFF-007: 단일 bulk 요청. 노드 생성은 서버 소관 → servers·network-map 재조회 */
export function useAddMembers(groupId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (serverIds: string[]) => addGroupServers(groupId, { serverIds }),
    meta: mutationToast<unknown, string[]>({
      success: (_data, serverIds) => `가상서버 ${serverIds.length}대가 그룹에 추가되었습니다.`,
      failure: toastMessages.failed('가상서버 추가'),
    }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: vsgKeys.servers(groupId) }),
        queryClient.invalidateQueries({ queryKey: vsgKeys.networkMap(groupId) }),
        queryClient.invalidateQueries({ queryKey: vsgKeys.candidates(groupId) }),
        queryClient.invalidateQueries({ queryKey: vsgKeys.list }),
      ])
    },
  })
}

export interface RemoveMembersResult {
  done: string[]
  failed: { memberId: string; message: string } | null
}

/**
 * VSG-API-UI-DIFF-025: bulk 제거 API가 없어 memberId 순차 DELETE. 첫 실패에서 중단하고
 * 성공분·실패 항목을 반환한다(부분 실패를 전체 성공으로 표시하지 않음 — 토스트도 issue 상태로 부분 결과를 알리고
 * 다이얼로그가 실패 항목 상세를 유지한다).
 * VSG-API-UI-DIFF-010: 서버의 간선 cascade 여부가 미확정이라 종료 후 network-map을 재조회한다.
 */
export function useRemoveMembers(groupId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (memberIds: string[]): Promise<RemoveMembersResult> => {
      const done: string[] = []
      for (const memberId of memberIds) {
        try {
          await removeGroupServer(groupId, memberId)
          done.push(memberId)
        } catch (error) {
          // 5xx 내부 문구는 노출하지 않는다(공통 토스트와 같은 기준)
          return { done, failed: { memberId, message: toUserErrorMessage(error, toastMessages.failed('가상서버 소속 해제')) } }
        }
      }
      return { done, failed: null }
    },
    meta: mutationToast<RemoveMembersResult, string[]>({
      success: (result, memberIds) => {
        if (result.failed === null) return `가상서버 ${result.done.length}대의 그룹 소속이 해제되었습니다.`
        if (result.done.length === 0) return { status: 'negative', message: toastMessages.failed('가상서버 소속 해제') }
        return {
          status: 'issue',
          message: `${memberIds.length}대 중 ${result.done.length}대만 소속이 해제되었습니다. 나머지는 해제되지 않았습니다.`,
        }
      },
      // 순차 처리 결과는 항상 resolve 되므로(첫 실패 포함) 실패 토스트는 예상 밖 예외에만 해당한다
      failure: toastMessages.failed('가상서버 소속 해제'),
    }),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: vsgKeys.servers(groupId) }),
        queryClient.invalidateQueries({ queryKey: vsgKeys.networkMap(groupId) }),
        queryClient.invalidateQueries({ queryKey: vsgKeys.candidates(groupId) }),
        queryClient.invalidateQueries({ queryKey: vsgKeys.list }),
      ])
    },
  })
}

/**
 * VSG-API-UI-DIFF-013: 맵 저장 = PUT 1회 전체 교체(edges). 응답 NetworkMap을 최종 상태로 캐시에 반영한다.
 * 서버 원자성은 가정하지 않으며 실패 시 호출부가 draft를 유지한다.
 */
export function useSaveNetworkMap(groupId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (edges: NetworkMapEdge[]) =>
      saveNetworkMap(groupId, { edges: toEdgeRequests(edges) }).then(mapNetworkMap),
    meta: mutationToast({ success: toastMessages.saved('네트워크 맵'), failure: toastMessages.failed('네트워크 맵 저장') }),
    onSuccess: async (saved) => {
      queryClient.setQueryData(vsgKeys.networkMap(groupId), saved)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: vsgKeys.servers(groupId) }),
        queryClient.invalidateQueries({ queryKey: vsgKeys.list }),
      ])
    },
  })
}
