import { Badge } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import type { CategoryScope } from '../api/resourceExplorerApi'
import { PROCESS_TREND_METRICS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useProcessSummaryQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerTab } from '../model/explorerSelection'
import { displayNumber, formatPerSec } from '../model/explorerFormat'
import iconProcess from '../assets/tree-process.svg'
import iconState from '../assets/tree-process-status.svg'
import ExplorerTabs from './ExplorerTabs'
import MetricCard from './MetricCard'
import MonitoringTab from './MonitoringTab'
import SectionCard from './SectionCard'
import { CardRow, CollectorMissingNotice } from './CategoryPrimitives'
import { cardIcon, cardValue } from './categoryCardParts'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

/**
 * Process 개요 탭 — RESOURCE-EXPLORER-UI-DESIGN-024. 카드 5 + 상태별 프로세스 수.
 *
 * **상태 코드는 서버 원값 그대로 표시한다**(R/S/D/Z/T…). 계약에 enum·설명이 없어 한글 라벨 매핑을 만들면 추측이 된다
 *   (spec-driven-development "데이터 형식 추측 금지", research D-67).
 * 기존 `StatusStackBar`는 `RUNNING|PENDING|STOP|ERROR` 4버킷 전용이라 의미가 달라 재사용하지 않는다.
 *
 * `--collector.processes`가 없는 대상은 계약상 전체·스레드가 `null`이고 상태별이 빈 목록이다 —
 *   **오류가 아니라 정상 응답**이므로 배지 + `-`로 표시한다(research D-68). 0으로 바꾸지 않는다.
 */
function OverviewTab({ scope }: { scope: CategoryScope }) {
  const summary = useWidgetQuery(useProcessSummaryQuery(scope, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      {s?.processCollectorMissing === true && (
        <CollectorMissingNotice>
          <code>--collector.processes</code> 미탑재 — 전체 프로세스·스레드·상태별 수는 수집되지 않습니다.
        </CollectorMissingNotice>
      )}
      <CardRow>
        <MetricCard icon={cardIcon(iconProcess)} label="실행 중" value={cardValue(displayNumber(s?.runningCount), pending)} />
        <MetricCard icon={cardIcon(iconProcess)} label="블록" value={cardValue(displayNumber(s?.blockedCount), pending)} />
        <MetricCard icon={cardIcon(iconProcess)} label="전체 프로세스" value={cardValue(displayNumber(s?.processCount), pending)} />
        <MetricCard icon={cardIcon(iconProcess)} label="스레드" value={cardValue(displayNumber(s?.threadCount), pending)} />
        <MetricCard icon={cardIcon(iconProcess)} label="fork 발생률" value={cardValue(formatPerSec(s?.forksPerSec), pending)} />
      </CardRow>
      <SectionCard title="상태별 프로세스 수" headerRight={<StaleBadge status={summary.status} />}>
        <div className="flex flex-wrap items-center gap-2 p-5">
          {s === undefined ? (
            <span className="text-[13px] text-gray-500">불러오는 중</span>
          ) : s.byState.length === 0 ? (
            <span className="text-[13px] text-gray-500">상태별 프로세스 수집 데이터가 없습니다.</span>
          ) : (
            s.byState.map((entry) => (
              <span key={entry.state} className="flex items-center gap-1.5 rounded-md border border-gray-75 px-2.5 py-1.5">
                <img src={iconState} alt="" className="size-4" />
                {/* 서버 코드 원값 — 번역하지 않는다 */}
                <Badge color="neutral">{entry.state}</Badge>
                <span className="text-[13px] font-semibold text-gray-900">{displayNumber(entry.count)}</span>
              </span>
            ))
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface ProcessOverviewProps {
  scope: CategoryScope
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
}

/** Process 카테고리 화면 — RESOURCE-EXPLORER-API-UI-DIFF-051·052 / DESIGN-024 (노드·VM 공용) */
export default function ProcessOverview({ scope, tab, onChangeTab, autoRefresh, onChangeAutoRefresh, refreshTick }: ProcessOverviewProps) {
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
            mode={{ type: 'interval', scope, category: 'process' }}
            metrics={PROCESS_TREND_METRICS}
            autoRefresh={autoRefresh}
            onChangeAutoRefresh={onChangeAutoRefresh}
            refreshTick={refreshTick}
          />
        )
      }
    />
  )
}
