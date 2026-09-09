import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { mutationToast, toastMessages } from '../../../shared/notification/mutationToast'
import { createSubnet, deleteSubnet, updateSubnet } from '../api/subnetApi'
import { mapSubnet, toSubnetRequest } from '../api/subnetMapper'
import { RELATED_CACHE_KEYS, subnetKeys } from '../api/subnetQueries'
import type { SubnetFormValue, SubnetViewModel } from '../types/subnet'

/**
 * 서브넷 변경 훅 (specs/006-subnet/contracts/api-query-contract.md §5).
 *
 * SUBNET-API-UI-DIFF-009·010·011: 생성 POST / 편집 PUT(구역·CIDR 불변 — 폼 잠금, 4필드 전체 전송) / 삭제 DELETE 1회.
 * SUBNET-API-UI-DIFF-012: 결과 알림은 025 공통 Mutation 토스트(meta.toast)가 최종 결과에 1회 표시. inline 문구 없음.
 *   성공 토스트는 API 성공 직후이며 재조회 실패는 화면의 조회 오류 표시가 담당한다.
 * 실패 시 호출부가 모달·다이얼로그·입력값을 유지하고 성공 콜백에서만 닫기·이동·선택 정리를 한다. optimistic update 없음.
 */
const SUBNET = '서브넷'

/** 서브넷 변경이 영향을 주는 query만 갱신 — 006 목록(전체·해당 구역) + 005 구역 상세 서브넷 탭·구역 subnetCount */
async function invalidateSubnetLists(queryClient: QueryClient, zoneId: string) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: subnetKeys.list(null) }),
    queryClient.invalidateQueries({ queryKey: subnetKeys.list(zoneId) }),
    queryClient.invalidateQueries({ queryKey: subnetKeys.byZone(zoneId) }),
    queryClient.invalidateQueries({ queryKey: RELATED_CACHE_KEYS.zoneList }),
    queryClient.invalidateQueries({ queryKey: RELATED_CACHE_KEYS.zoneDetail(zoneId) }),
  ])
}

export function useCreateSubnet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: SubnetFormValue) => createSubnet(toSubnetRequest(value)).then((s) => mapSubnet(s)),
    meta: mutationToast({ success: toastMessages.created(SUBNET), failure: toastMessages.failed('서브넷 생성') }),
    onSuccess: async (created: SubnetViewModel) => {
      queryClient.setQueryData(subnetKeys.detail(created.id), created)
      await invalidateSubnetLists(queryClient, created.zoneId)
    },
  })
}

export function useUpdateSubnet(subnetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: SubnetFormValue) => updateSubnet(subnetId, toSubnetRequest(value)).then((s) => mapSubnet(s)),
    meta: mutationToast({ success: toastMessages.updated(SUBNET), failure: toastMessages.failed('서브넷 수정') }),
    onSuccess: async (updated: SubnetViewModel) => {
      queryClient.setQueryData(subnetKeys.detail(subnetId), updated)
      await Promise.all([
        invalidateSubnetLists(queryClient, updated.zoneId),
        queryClient.invalidateQueries({ queryKey: subnetKeys.histories(subnetId) }),
      ])
    },
  })
}

/**
 * SUBNET-API-UI-DIFF-011: 서브넷 DELETE 1회만. 할당·예약 IP 보유로 거부되면 4xx message를 공통 토스트가 안내하고
 * 프런트는 IP 해제·삭제를 임의 실행하지 않는다. 성공 시 상세·이력·IP 목록 캐시 제거 + 관련 목록 invalidate.
 */
export function useDeleteSubnet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (target: Pick<SubnetViewModel, 'id' | 'zoneId'>) => deleteSubnet(target.id).then(() => target),
    meta: mutationToast({ success: toastMessages.deleted(SUBNET), failure: toastMessages.failed('서브넷 삭제') }),
    onSuccess: async (target) => {
      queryClient.removeQueries({ queryKey: subnetKeys.detail(target.id) })
      queryClient.removeQueries({ queryKey: subnetKeys.histories(target.id) })
      queryClient.removeQueries({ queryKey: RELATED_CACHE_KEYS.ipsBySubnet(target.id) })
      await invalidateSubnetLists(queryClient, target.zoneId)
    },
  })
}
