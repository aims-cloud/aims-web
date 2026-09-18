import { Badge } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import type { CategoryScope } from '../api/resourceExplorerApi'
import { SWAP_TREND_METRICS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useSwapSummaryQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerTab } from '../model/explorerSelection'
import { formatGb, formatPercent, formatPerSec } from '../model/explorerFormat'
import iconSwap from '../assets/tree-swap.svg'
import ExplorerTabs from './ExplorerTabs'
import MetricCard from './MetricCard'
import MonitoringTab from './MonitoringTab'
import { CardRow } from './CategoryPrimitives'
import { cardIcon, cardValue } from './categoryCardParts'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

/**
 * Swap 개요 탭 — RESOURCE-EXPLORER-UI-DESIGN-022. 카드 6(목록 API 없음).
 *
 * 스왑 미구성 표현: 계약상 `totalGb=0` + `usedPercent=null`이다. 카드를 숨기지 않고 배지로 상태를 밝히며
 * 사용률은 `-`로 둔다 — **값 0과 미수집 `null`을 같은 표기로 뭉개지 않는다**(FR-066).
 */
function OverviewTab({ scope }: { scope: CategoryScope }) {
  const summary = useWidgetQuery(useSwapSummaryQuery(scope, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        {s?.swapAbsent === true && <Badge color="neutral">스왑 미구성</Badge>}
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <CardRow>
        <MetricCard icon={cardIcon(iconSwap)} label="Swap Total" value={cardValue(formatGb(s?.totalGb), pending)} />
        <MetricCard icon={cardIcon(iconSwap)} label="Swap Used" value={cardValue(formatGb(s?.usedGb), pending)} />
        <MetricCard icon={cardIcon(iconSwap)} label="Swap Free" value={cardValue(formatGb(s?.freeGb), pending)} />
        <MetricCard icon={cardIcon(iconSwap)} label="Swap Used (%)" value={cardValue(formatPercent(s?.usedPercent), pending)} />
        <MetricCard icon={cardIcon(iconSwap)} label="Swap In" value={cardValue(formatPerSec(s?.swapInPerSec, ' pages/s'), pending)} />
        <MetricCard icon={cardIcon(iconSwap)} label="Swap Out" value={cardValue(formatPerSec(s?.swapOutPerSec, ' pages/s'), pending)} />
      </CardRow>
    </div>
  )
}

interface SwapOverviewProps {
  scope: CategoryScope
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
}

/** Swap 카테고리 화면 — RESOURCE-EXPLORER-API-UI-DIFF-051·052 / DESIGN-022 (노드·VM 공용) */
export default function SwapOverview({ scope, tab, onChangeTab, autoRefresh, onChangeAutoRefresh, refreshTick }: SwapOverviewProps) {
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          <OverviewTab scope={scope} />
        ) : (
          <MonitoringTab
            mode={{ type: 'interval', scope, category: 'swap' }}
            metrics={SWAP_TREND_METRICS}
            autoRefresh={autoRefresh}
            onChangeAutoRefresh={onChangeAutoRefresh}
            refreshTick={refreshTick}
          />
        )
      }
    />
  )
}
