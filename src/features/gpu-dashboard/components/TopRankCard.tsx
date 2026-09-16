import { useState } from 'react'
import { IconButton } from '@innogrid/ui'
import { CARD_METRIC, TOP_RANK_TITLES, gpuDashboardErrorMessage } from '../api/gpuDashboardQueries'
import { useGpuTrendsQuery } from '../hooks/useGpuDashboardQueries'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import type { AppliedFilter, AppliedRange, TopRankItem, TopRankKind } from '../types/dashboard'
import TopRankChart from './TopRankChart'
import TopRankList from './TopRankList'
import { StaleBadge } from './WidgetStateNotice'

/**
 * Top5 카드 골격 + 리스트/차트 보기 전환 (Figma 1:18090 리스트 / 1:19119 차트).
 * 카드 컴포넌트가 디자인 시스템에 없어 골격은 직접 구현하고(research R-005),
 * 전환 아이콘은 IconButton(list/graph)을 사용한다.
 *
 * GPU-DASHBOARD-API-UI-DIFF-016: 시계열 쿼리는 이 카드 안에서 `enabled = 차트 보기`로 호출한다 —
 *   리스트 보기에서는 요청 0건, 차트 전환 시 해당 카드만 `/trends/{vms|gpus}` 1건.
 * GPU-DASHBOARD-API-UI-DIFF-019: 리스트·차트 각각 로딩/오류/갱신 실패를 표시한다.
 */
type ViewMode = 'list' | 'chart'

interface TopRankCardProps {
  kind: TopRankKind
  items: TopRankItem[] | undefined
  status: WidgetStatus
  filter: AppliedFilter
  range: AppliedRange
}

export default function TopRankCard({ kind, items, status, filter, range }: TopRankCardProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const { scope, metric } = CARD_METRIC[kind]

  const trends = useGpuTrendsQuery(scope, metric, filter, range, viewMode === 'chart')
  const { data: trendSeries, status: trendStatus } = useWidgetQuery(trends, gpuDashboardErrorMessage)

  return (
    <div className="flex flex-col rounded-md border border-gray-75">
      <div className="flex mt-3 shrink-0 items-center justify-between pl-4 pr-2.5">
        <div className="flex items-center gap-2">
          <p className="text-[14px] font-semibold text-gray-900">{TOP_RANK_TITLES[kind]}</p>
          <StaleBadge status={viewMode === 'list' ? status : trendStatus} />
        </div>
        <div className="flex items-center rounded-[4px]">
          <span className={viewMode === 'list' ? 'rounded-[4px]' : ''}>
            <IconButton icon="list" tooltip="리스트 보기" onClick={() => setViewMode('list')} />
          </span>
          <span className={viewMode === 'chart' ? 'rounded-[4px]' : ''}>
            <IconButton icon="graph" tooltip="차트 보기" onClick={() => setViewMode('chart')} />
          </span>
        </div>
      </div>
      {viewMode === 'list' ? (
        <TopRankList items={items} status={status} />
      ) : (
        <TopRankChart series={trendSeries} status={trendStatus} metric={metric} />
      )}
    </div>
  )
}
