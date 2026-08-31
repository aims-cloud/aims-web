import { useCallback, useMemo, useState } from 'react'
import type {
  GpuDashboardFilter,
  GpuDashboardViewModel,
  ThresholdSettings,
} from '../types/dashboard'
import { getGpuDashboardData } from '../model/getGpuDashboardData'

/**
 * 페이지가 대시보드 데이터를 얻는 유일한 진입점(research D-5).
 *
 * mock 단계에서는 동기 순수 함수를 감싼 파생값이다. API 연동 시
 * 이 훅 내부만 서버 조회(TanStack Query)로 교체하면 화면은 그대로 동작한다.
 */
export function useGpuDashboardData(filter: GpuDashboardFilter, thresholds: ThresholdSettings) {
  // 새로고침 트리거. mock에서는 재계산, API 연동 시 refetch로 대체된다.
  const [version, setVersion] = useState(0)

  const data: GpuDashboardViewModel = useMemo(() => {
    void version
    return getGpuDashboardData(filter, thresholds)
  }, [filter, thresholds, version])

  const refresh = useCallback(() => {
    setVersion((current) => current + 1)
  }, [])

  return { data, refresh }
}
