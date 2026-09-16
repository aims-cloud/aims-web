import { useState, type ReactNode } from 'react'
import { Skeleton } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import AlarmHistoryPanel from '../../alarm/components/AlarmHistoryPanel'
import { SORT_FIELDS, TOP_METRICS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useMdcNodesQuery, useMdcSummaryQuery, useMdcTopQuery } from '../hooks/useResourceExplorerQueries'
import { findTreeIdByResource, type ExplorerSelection, type ExplorerTab } from '../model/explorerSelection'
import { displayNumber } from '../model/explorerFormat'
import { DEFAULT_INTERVAL, type IntervalPreset } from '../model/period'
import type { ExplorerTreeItem, TopMetricKey } from '../types/explorer'
import iconError from '../assets/card-error.svg'
import iconNodeCount from '../assets/card-node-count.svg'
import iconPending from '../assets/card-pending.svg'
import iconRunning from '../assets/card-running.svg'
import iconStop from '../assets/card-stop.svg'
import ExplorerTabs from './ExplorerTabs'
import MetricCard from './MetricCard'
import NodeListSection from './NodeListSection'
import NodeTopFive from './NodeTopFive'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

type MdcSelection = Extract<ExplorerSelection, { kind: 'mdc' }>

interface NodeGroupOverviewProps {
  selection: MdcSelection
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

const icon = (src: string) => <img src={src} alt="" className="size-5" />
const cardValue = (value: number | null, pending: boolean): ReactNode =>
  pending ? <Skeleton width={64} height={39} borderRadius={4} /> : displayNumber(value)

/**
 * 노드 그룹(MDC) 개요 탭 — 상태 카드 5 + Top 5 + 노드 목록 (Figma 10:44082·10:44565).
 * RESOURCE-EXPLORER-API-UI-DIFF-010: 카드 4(노드 수·Running·Stop·Error) ↔ `mdc/summary`에 Pending 포함 → 5장(서버 값, 클라이언트 집계 없음).
 */
function OverviewTab({ selection, treeItems, onSelectTreeId }: Omit<NodeGroupOverviewProps, 'tab' | 'onChangeTab'>) {
  const [metric, setMetric] = useState<TopMetricKey>('cpu')
  const [interval, setInterval] = useState<IntervalPreset>(DEFAULT_INTERVAL)
  const listState = useListQueryState(SORT_FIELDS.nodes)

  const summary = useWidgetQuery(useMdcSummaryQuery(selection, true), explorerErrorMessage)
  const top = useWidgetQuery(useMdcTopQuery(selection, TOP_METRICS[metric], interval, true), explorerErrorMessage)
  const nodes = useWidgetQuery(useMdcNodesQuery(selection, listState.list, true), explorerErrorMessage)
  const pending = summary.status.isPending

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={icon(iconNodeCount)} label="노드 수" value={cardValue(summary.data?.totalCount ?? null, pending)} />
        <MetricCard icon={icon(iconRunning)} label="Running" value={cardValue(summary.data?.runningCount ?? null, pending)} />
        <MetricCard icon={icon(iconPending)} label="Pending" value={cardValue(summary.data?.pendingCount ?? null, pending)} />
        <MetricCard icon={icon(iconStop)} label="Stop" value={cardValue(summary.data?.stopCount ?? null, pending)} />
        <MetricCard icon={icon(iconError)} label="Error" value={cardValue(summary.data?.errorCount ?? null, pending)} />
      </div>
      <NodeTopFive
        items={top.data}
        status={top.status}
        metric={metric}
        onChangeMetric={setMetric}
        interval={interval}
        onChangeInterval={setInterval}
      />
      <NodeListSection
        title="노드 목록"
        page={nodes.data}
        status={nodes.status}
        listState={listState}
        // RESOURCE-EXPLORER-API-UI-DIFF-012: 목록 nodeId ↔ 트리 PHYSICAL_HOST.resourceId(A-2 가정) — 실패 시 텍스트
        resolveTreeId={(node) => findTreeIdByResource(treeItems, 'PHYSICAL_HOST', node.id)}
        onSelectTreeId={onSelectTreeId}
      />
    </div>
  )
}

/**
 * 노드 그룹 화면 — 탭 [개요·알람](FR-009).
 * RESOURCE-EXPLORER-API-UI-DIFF-017·025·026: 알람 탭 = 010 패널 재사용(스코프 `areaId = mdcId`), 확인·정책 액션은 010 동작.
 */
export default function NodeGroupOverview({ selection, tab, onChangeTab, treeItems, onSelectTreeId }: NodeGroupOverviewProps) {
  return (
    <ExplorerTabs
      tabs={['overview', 'alarm']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          <OverviewTab selection={selection} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
        ) : (
          <div className="p-5">
            <AlarmHistoryPanel scope={{ roleName: selection.roleName, areaId: selection.mdcId }} />
          </div>
        )
      }
    />
  )
}
