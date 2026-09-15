import type { UseQueryResult } from '@tanstack/react-query'
import { gpuDashboardErrorMessage } from '../api/gpuDashboardQueries'

/**
 * 위젯별 표시 상태 (query contract §6).
 *
 * GPU-DASHBOARD-API-UI-DIFF-019: Figma에 로딩·오류 표현 없음 ↔ 실서버 조회는 실패할 수 있음 →
 *   최초 로딩(Skeleton) / 오류(문구 + 다시 시도) / 갱신 실패(이전 데이터 유지 + "마지막 갱신 HH:mm · 갱신 실패" 배지)를 구분한다.
 * GPU-DASHBOARD-API-UI-DIFF-022: 미수집(null)·조회 결과 없음(빈 배열)은 데이터 상태이므로 여기서 다루지 않고 각 위젯이 값으로 판정한다.
 */
export interface WidgetStatus {
  /** 최초 로딩(데이터 없음) */
  isPending: boolean
  /** 진행 중(이전 데이터 유무 무관) */
  isFetching: boolean
  isError: boolean
  hasData: boolean
  errorMessage: string | null
  /** 마지막으로 성공한 시각 — 갱신 실패 배지에 표시 */
  lastUpdatedAt: Date | null
  retry: () => void
}

/**
 * `hasData`·`lastSuccessAt`은 호출자(useWidgetQuery)가 넘긴다 — 오류 시 이전 성공 데이터를 유지하므로
 * query.data만으로는 판정할 수 없다.
 */
export function deriveWidgetStatus<T>(
  query: UseQueryResult<T, unknown>,
  hasData: boolean,
  lastSuccessAt: Date | null,
): WidgetStatus {
  return {
    isPending: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    hasData,
    errorMessage: query.isError ? gpuDashboardErrorMessage(query.error) : null,
    lastUpdatedAt: hasData ? lastSuccessAt : null,
    retry: () => {
      void query.refetch()
    },
  }
}

/** 갱신 실패: 이전 데이터를 유지하되 오래된 값임을 표시해야 하는 상태 */
export const isStale = (status: WidgetStatus): boolean => status.isError && status.hasData

/** 최초 실패: 표시할 데이터 없이 실패 */
export const isInitialError = (status: WidgetStatus): boolean => status.isError && !status.hasData
