import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mutationToast, toastMessages } from '../../../shared/notification/mutationToast'
import {
  createCollectService,
  deleteCollectService,
  updateCollectService,
  validateCollectService,
  type CollectServiceRequestDto,
} from '../api/resourceExplorerApi'
import { mapServiceDetail, mapValidation } from '../api/resourceExplorerMapper'

/**
 * 수집 서비스 변경 mutation (RESOURCE-EXPLORER-UI-DESIGN-013, FR-051).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-034: 성공 문구는 "설정 저장/삭제" — 실제 수집 시작·수집기 반영으로 표현하지 않는다(상태 컬럼은 서버 원값).
 * - 결과 알림은 공통 Mutation 토스트(`meta.toast`, specs/025) 1회. 성공 토스트는 API 성공 직후이며 재조회 결과와 무관(저장 후 재조회 실패 ≠ 저장 실패).
 * - `validate`는 단계 진행용 — 토스트 없음(meta 없음), 성공을 저장으로 표시하지 않는다.
 * - 성공 시 해당 노드의 `services` 목록만 invalidate.
 */
const TARGET = '수집 서비스 설정'
const servicesKey = (nodeId: string) => ['resource-explorer', 'node', nodeId, 'services'] as const

export function useValidateCollectService(nodeId: string) {
  return useMutation({
    mutationFn: (body: CollectServiceRequestDto) => validateCollectService(nodeId, body).then(mapValidation),
  })
}

export function useCreateCollectService(nodeId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CollectServiceRequestDto) => createCollectService(nodeId, body).then((dto) => mapServiceDetail(dto, 0)),
    meta: mutationToast({ success: toastMessages.saved(TARGET), failure: toastMessages.failed('수집 서비스 추가') }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: servicesKey(nodeId) })
    },
  })
}

export function useUpdateCollectService(nodeId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ serviceId, body }: { serviceId: string; body: CollectServiceRequestDto }) =>
      updateCollectService(nodeId, serviceId, body).then((dto) => mapServiceDetail(dto, 0)),
    meta: mutationToast({ success: toastMessages.saved(TARGET), failure: toastMessages.failed('수집 서비스 편집') }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: servicesKey(nodeId) })
    },
  })
}

export function useDeleteCollectService(nodeId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (serviceId: string) => deleteCollectService(nodeId, serviceId),
    meta: mutationToast({ success: toastMessages.deleted(TARGET), failure: toastMessages.failed('수집 서비스 삭제') }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: servicesKey(nodeId) })
    },
  })
}
