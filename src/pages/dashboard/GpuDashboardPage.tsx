import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DashboardFilterBar from '../../features/gpu-dashboard/components/DashboardFilterBar'
import DistributionSection from '../../features/gpu-dashboard/components/DistributionSection'
import SummaryCardRow from '../../features/gpu-dashboard/components/SummaryCardRow'
import TopRankCard from '../../features/gpu-dashboard/components/TopRankCard'
import {
  AUTO_REFRESH_INTERVAL_MS,
  gpuDashboardErrorMessage,
  normalizeFilter,
} from '../../features/gpu-dashboard/api/gpuDashboardQueries'
import {
  useGpuDashboardQuery,
  useGpuFilterOptionsQuery,
  useGpuRankingQuery,
  useGpuThresholdsQuery,
  useVmNameById,
} from '../../features/gpu-dashboard/hooks/useGpuDashboardQueries'
import { useGpuThresholdMutation } from '../../features/gpu-dashboard/hooks/useGpuThresholdMutation'
import { toRange } from '../../features/gpu-dashboard/model/period'
import { useWidgetQuery } from '../../shared/hooks/useWidgetQuery'
import type { AppliedFilter, TopRankKind } from '../../features/gpu-dashboard/types/dashboard'

/**
 * GPU 대시보드 (Figma 1:14127·1:19119·1:20450·386:75572, specs/003-gpu-dashboard Phase 2).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 MainContent 슬롯에 렌더한다(router.tsx pageHandles).
 * - 조회 조건은 URL Search Params로 관리한다(research D-4). 미선택 = 전체 범위(FR-016).
 *
 * GPU-DASHBOARD-API-UI-DIFF-001: mock 공급 계층 ↔ 실서버 → 통합 조회 1 + 순위 2(+ 차트 보기 시 시계열). fixture fallback 없음.
 * GPU-DASHBOARD-API-UI-DIFF-006: 기간은 항상 선택(기본 1h). `AppliedRange`는 새로고침 시점(진입·필터 변경·수동·자동)에
 *   1회 계산해 상태로 고정하고 모든 위젯이 같은 `from/to`를 공유한다. 렌더마다 Date.now()를 부르지 않는다.
 * GPU-DASHBOARD-API-UI-DIFF-018: 자동 갱신 = 이 페이지의 타이머 1개(60초, Clarify)가 range를 갱신 → 모든 쿼리 key가 함께 바뀜.
 *   hidden 탭은 tick 생략, OFF·언마운트 시 clearInterval. `refetchInterval` 미사용.
 * GPU-DASHBOARD-API-UI-DIFF-008: 임계값은 서버 쿼리 + mutation(로컬 useState·DEFAULT_THRESHOLDS 제거).
 */
const TOP_RANK_ORDER: TopRankKind[] = [
  'vmGpuUtil',
  'vmVramUtil',
  'gpuGpuUtil',
  'gpuVramUtil',
  'gpuVramUsed',
  'gpuPeakVram',
]

export default function GpuDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  // GPU-DASHBOARD-API-UI-DIFF-003: URL → 정규형(정렬·중복 제거). 선택 순서만 바뀌면 key가 같아 재조회하지 않는다.
  const filter = useMemo(
    () =>
      normalizeFilter({
        role: searchParams.get('role'),
        zone: searchParams.get('zone'),
        vms: searchParams.get('vms'),
        types: searchParams.get('types'),
        period: searchParams.get('period'),
      }),
    [searchParams],
  )

  // 초기 진입 시 period가 URL에 없으면 기본값을 기록한다(기간 드롭다운 선택 상태 표시).
  useEffect(() => {
    if (searchParams.get('period') === null) {
      const params = new URLSearchParams(searchParams)
      params.set('period', filter.period)
      setSearchParams(params, { replace: true })
    }
  }, [searchParams, setSearchParams, filter.period])

  const handleChangeFilter = (next: AppliedFilter) => {
    const params = new URLSearchParams()
    if (next.role !== null) params.set('role', next.role)
    if (next.deploymentId !== null) params.set('zone', next.deploymentId)
    if (next.vmIds.length > 0) params.set('vms', next.vmIds.join(','))
    if (next.gpuTypes.length > 0) params.set('types', next.gpuTypes.join(','))
    params.set('period', next.period)
    setSearchParams(params, { replace: true })
  }

  // 하나의 기간 — 필터(정규형) 변경 시 렌더 중 재계산(파생 상태 조정), 새로고침·자동 갱신 tick에서 갱신
  const filterKey = JSON.stringify(filter)
  const [rangeState, setRangeState] = useState(() => ({
    key: filterKey,
    range: toRange(new Date(), filter.period),
  }))
  let range = rangeState.range
  if (rangeState.key !== filterKey) {
    range = toRange(new Date(), filter.period)
    setRangeState({ key: filterKey, range })
  }
  const applyRange = useCallback(
    () => setRangeState({ key: filterKey, range: toRange(new Date(), filter.period) }),
    [filterKey, filter.period],
  )

  const [autoRefresh, setAutoRefresh] = useState(true)
  useEffect(() => {
    if (!autoRefresh) return
    const id = window.setInterval(() => {
      if (document.visibilityState === 'hidden') return
      applyRange()
    }, AUTO_REFRESH_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [autoRefresh, applyRange])

  const options = useGpuFilterOptionsQuery()
  const vmNameById = useVmNameById(options.data)
  const thresholds = useGpuThresholdsQuery()
  const dashboard = useGpuDashboardQuery(filter, range, vmNameById)
  const vramUsedRanking = useGpuRankingQuery('VRAM_USED', filter, range, vmNameById)
  const peakVramRanking = useGpuRankingQuery('PEAK_VRAM', filter, range, vmNameById)
  const thresholdMutation = useGpuThresholdMutation()

  // 갱신 실패 시 이전 성공 데이터를 유지한다(DIFF-019)
  const { data: dashboardData, status: dashboardStatus } = useWidgetQuery(dashboard, gpuDashboardErrorMessage)
  const { data: vramUsedItems, status: vramUsedStatus } = useWidgetQuery(vramUsedRanking, gpuDashboardErrorMessage)
  const { data: peakVramItems, status: peakVramStatus } = useWidgetQuery(peakVramRanking, gpuDashboardErrorMessage)

  // GPU-DASHBOARD-API-UI-DIFF-013: ①~④는 통합 응답, ⑤⑥은 개별 순위 조회
  const topRank = (kind: TopRankKind) => {
    switch (kind) {
      case 'vmGpuUtil':
        return { items: dashboardData?.vmGpuUtilizationTop, status: dashboardStatus }
      case 'vmVramUtil':
        return { items: dashboardData?.vmVramUtilizationTop, status: dashboardStatus }
      case 'gpuGpuUtil':
        return { items: dashboardData?.gpuUtilizationTop, status: dashboardStatus }
      case 'gpuVramUtil':
        return { items: dashboardData?.gpuVramUtilizationTop, status: dashboardStatus }
      case 'gpuVramUsed':
        return { items: vramUsedItems, status: vramUsedStatus }
      case 'gpuPeakVram':
        return { items: peakVramItems, status: peakVramStatus }
    }
  }

  return (
    <div className="px-6 pb-6">
      <DashboardFilterBar
        options={options.data}
        optionsStatus={{
          isLoading: options.isPending,
          isError: options.isError,
          errorMessage: options.isError ? gpuDashboardErrorMessage(options.error, '조회 조건을 불러오지 못했습니다.') : null,
        }}
        filter={filter}
        onChangeFilter={handleChangeFilter}
        autoRefresh={autoRefresh}
        onChangeAutoRefresh={setAutoRefresh}
        onRefresh={applyRange}
        isRefreshing={dashboard.isFetching}
      />
      <div className="mt-6 flex flex-col gap-4">
        <SummaryCardRow
          summary={dashboardData?.summary}
          status={dashboardStatus}
          thresholds={thresholds.data}
          thresholdsReady={thresholds.isSuccess}
          isSubmittingThresholds={thresholdMutation.isPending}
          onSaveThresholds={(body, onSuccess) => thresholdMutation.mutate(body, { onSuccess })}
        />
        <hr className="border-gray-75" />
        <DistributionSection
          vmDistribution={dashboardData?.vmDistribution}
          typeDistribution={dashboardData?.typeDistribution}
          status={dashboardStatus}
        />
        <hr className="border-gray-75" />
        <div className="grid grid-cols-2 gap-3">
          {TOP_RANK_ORDER.map((kind) => {
            const { items, status } = topRank(kind)
            return (
              <TopRankCard key={kind} kind={kind} items={items} status={status} filter={filter} range={range} />
            )
          })}
        </div>
      </div>
    </div>
  )
}
