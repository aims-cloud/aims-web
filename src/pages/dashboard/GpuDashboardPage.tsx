import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DashboardFilterBar from '../../features/gpu-dashboard/components/DashboardFilterBar'
import DistributionSection from '../../features/gpu-dashboard/components/DistributionSection'
import SummaryCardRow from '../../features/gpu-dashboard/components/SummaryCardRow'
import TopRankCard from '../../features/gpu-dashboard/components/TopRankCard'
import { useGpuDashboardData } from '../../features/gpu-dashboard/hooks/useGpuDashboardData'
import { getFilterOptions } from '../../features/gpu-dashboard/model/getFilterOptions'
import { DEFAULT_THRESHOLDS } from '../../features/gpu-dashboard/model/getGpuDashboardData'
import {
  isGpuAllocationType,
  type GpuDashboardFilter,
  type ThresholdSettings,
  type TopRankKind,
} from '../../features/gpu-dashboard/types/dashboard'

/**
 * GPU 대시보드 (Figma 1:14127·1:19119·1:20450, specs/003-gpu-dashboard).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 MainContent 슬롯에
 *   렌더한다(router.tsx pageHandles — 사용자 결정 2026-08-31로 D-6 대체).
 * - 조회 조건은 URL Search Params로 관리한다(research D-4). 미선택 = 전체 범위(FR-016).
 * - 임계값·자동 갱신은 세션 한정 로컬 상태다(spec Assumptions).
 * - 자동 갱신 토글은 mock 단계에서 상태 관리까지만 구현한다. 주기 폴링은
 *   API 연동 시점에 정의한다(spec Assumptions).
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

  const filter: GpuDashboardFilter = useMemo(() => {
    const role = searchParams.get('role')
    const deployZone = searchParams.get('zone')
    const period = searchParams.get('period')
    return {
      role: role === null ? undefined : role,
      deployZone: deployZone === null ? undefined : deployZone,
      vmIds: (searchParams.get('vms') ?? '').split(',').filter((value) => value !== ''),
      gpuTypes: (searchParams.get('types') ?? '')
        .split(',')
        .filter((value) => value !== '')
        .filter(isGpuAllocationType),
      period: period === null ? undefined : period,
    }
  }, [searchParams])

  const handleChangeFilter = (next: GpuDashboardFilter) => {
    const params = new URLSearchParams()
    if (next.role !== undefined) params.set('role', next.role)
    if (next.deployZone !== undefined) params.set('zone', next.deployZone)
    if (next.vmIds.length > 0) params.set('vms', next.vmIds.join(','))
    if (next.gpuTypes.length > 0) params.set('types', next.gpuTypes.join(','))
    if (next.period !== undefined) params.set('period', next.period)
    setSearchParams(params, { replace: true })
  }

  const [thresholds, setThresholds] = useState<ThresholdSettings>(DEFAULT_THRESHOLDS)
  const [autoRefresh, setAutoRefresh] = useState(true)

  const options = useMemo(() => getFilterOptions(), [])
  const { data, refresh } = useGpuDashboardData(filter, thresholds)

  return (
    <div className="px-6 pb-6">
      <DashboardFilterBar
        options={options}
        filter={filter}
        onChangeFilter={handleChangeFilter}
        autoRefresh={autoRefresh}
        onChangeAutoRefresh={setAutoRefresh}
        onRefresh={refresh}
      />
      <div className="mt-6 flex flex-col gap-4">
        <SummaryCardRow
          summary={data.summary}
          thresholds={thresholds}
          onChangeThresholds={setThresholds}
        />
        <hr className="border-gray-75" />
        <DistributionSection
          vmDistribution={data.vmDistribution}
          gpuDistribution={data.gpuDistribution}
        />
        <hr className="border-gray-75" />
        <div className="grid grid-cols-2 gap-3">
          {TOP_RANK_ORDER.map((kind) => (
            <TopRankCard key={kind} data={data.topRanks[kind]} />
          ))}
        </div>
      </div>
    </div>
  )
}
