import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mutationToast, toastMessages } from '../../../shared/notification/mutationToast'
import { createZone, deleteZone, updateZone } from '../api/networkZoneApi'
import { mapZone } from '../api/networkZoneMapper'
import { zoneKeys } from '../api/networkZoneQueries'
import type { NetworkZoneFormValue, NetworkZoneViewModel } from '../types/networkZone'

/**
 * 변경 훅 (specs/005-network-zone/contracts/api-query-contract.md §6).
 *
 * NETWORK-ZONE-API-UI-DIFF-002: 2026-09-09 오후 Swagger 갱신으로 POST/PUT/DELETE /network/zones 확인 → 연동.
 * NETWORK-ZONE-API-UI-DIFF-018: 결과 알림은 025 공통 Mutation 토스트(meta.toast)가 최종 결과에 1회 표시한다.
 *   성공 토스트는 API 성공 직후 뜨며 invalidate(재조회) 결과와 무관하다 — 재조회 실패는 화면의 조회 오류 표시가 담당.
 * 실패 시 호출부가 모달·입력값을 유지하고, 성공 콜백에서만 닫기·이동·선택 정리를 한다. optimistic update 없음.
 */
const ZONE = '네트워크 구역'

function toRequest(value: NetworkZoneFormValue) {
  return { name: value.name.trim(), description: value.description }
}

export function useCreateZone() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: NetworkZoneFormValue) => createZone(toRequest(value)).then((z) => mapZone(z)),
    meta: mutationToast({ success: toastMessages.created(ZONE), failure: toastMessages.failed('네트워크 구역 생성') }),
    onSuccess: async (created: NetworkZoneViewModel) => {
      queryClient.setQueryData(zoneKeys.detail(created.id), created)
      await queryClient.invalidateQueries({ queryKey: zoneKeys.list })
    },
  })
}

/** PUT 전체 교체 — ZoneRequest는 name·description 두 필드가 전부이며 폼이 둘 다 보유해 유실 없음 */
export function useUpdateZone(zoneId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (value: NetworkZoneFormValue) => updateZone(zoneId, toRequest(value)).then((z) => mapZone(z)),
    meta: mutationToast({ success: toastMessages.updated(ZONE), failure: toastMessages.failed('네트워크 구역 수정') }),
    onSuccess: async (updated: NetworkZoneViewModel) => {
      queryClient.setQueryData(zoneKeys.detail(zoneId), updated)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: zoneKeys.list }),
        // 편집도 행위 이력에 기록되므로 함께 갱신(DIFF-004)
        queryClient.invalidateQueries({ queryKey: zoneKeys.histories(zoneId) }),
      ])
    },
  })
}

/**
 * NETWORK-ZONE-API-UI-DIFF-003: 구역 DELETE 1회만. 하위 자원 존재로 거부되면 4xx message를 공통 토스트가 안내하고
 * 프런트는 서브넷·인터페이스를 연쇄 삭제하지 않는다. 성공 시 관련 key 제거 + 목록 invalidate.
 */
export function useDeleteZone() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (zoneId: string) => deleteZone(zoneId).then(() => zoneId),
    meta: mutationToast({ success: toastMessages.deleted(ZONE), failure: toastMessages.failed('네트워크 구역 삭제') }),
    onSuccess: async (zoneId: string) => {
      queryClient.removeQueries({ queryKey: zoneKeys.detail(zoneId) })
      queryClient.removeQueries({ queryKey: zoneKeys.interfaces(zoneId) })
      queryClient.removeQueries({ queryKey: zoneKeys.histories(zoneId) })
      queryClient.removeQueries({ queryKey: ['subnets', 'by-zone', zoneId] })
      await queryClient.invalidateQueries({ queryKey: zoneKeys.list })
    },
  })
}
