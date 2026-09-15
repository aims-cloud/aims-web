import { useMutation, useQueryClient } from '@tanstack/react-query'
import { mutationToast, toastMessages } from '../../../shared/notification/mutationToast'
import { updateThresholds, type UpdateGpuThresholdRequest } from '../api/gpuDashboardApi'
import { mapThresholds } from '../api/gpuDashboardMapper'
import { gpuDashboardKeys } from '../api/gpuDashboardQueries'

/**
 * 임계값 저장 (query contract §7).
 *
 * GPU-DASHBOARD-API-UI-DIFF-008: Figma 세션 로컬 임계값 ↔ `PUT /thresholds`(서버 공용 정책) →
 *   3필드 전체 전송, 성공 시 임계치·통합 조회 invalidate(서버가 재집계). 결과는 공통 Mutation 토스트 1회.
 *   클라이언트가 집계값을 임계치로 다시 계산하지 않는다(개별 GPU 데이터 없음).
 */
export function useGpuThresholdMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateGpuThresholdRequest) => updateThresholds(body).then(mapThresholds),
    meta: mutationToast({
      success: toastMessages.updated('임계값'),
      failure: toastMessages.failed('임계값 저장'),
    }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: gpuDashboardKeys.thresholds() }),
        queryClient.invalidateQueries({ queryKey: gpuDashboardKeys.dashboards() }),
      ])
    },
  })
}
