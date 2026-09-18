import type { ReactNode } from 'react'
import { Badge, Skeleton } from '@innogrid/ui'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { explorerErrorMessage, FS_TREND_METRICS } from '../api/resourceExplorerQueries'
import { useFsMountInfoQuery, useFsMountSummaryQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerSelection, ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayText, formatDateTime, formatGb, formatPercent, formatSignedGb } from '../model/explorerFormat'
import iconFree from '../assets/card-fs-free.svg'
import iconGrowth from '../assets/card-utilization.svg'
import iconInode from '../assets/card-fs-inode.svg'
import iconSize from '../assets/card-fs-size.svg'
import iconPie from '../assets/card-pie.svg'
import ExplorerTabs from './ExplorerTabs'
import MonitoringTab from './MonitoringTab'
import { categoryScopeOf } from '../model/categoryScope'
import type { CategoryScope } from '../api/resourceExplorerApi'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

/** RESOURCE-EXPLORER-UI-DESIGN-026: 노드 마운트와 VM 마운트가 같은 화면을 쓴다(응답 schema 동일 — DIFF-055) */
type MountSelection = Extract<ExplorerSelection, { kind: 'fsMount' | 'vmFsMount' }>

const icon = (src: string) => <img src={src} alt="" className="size-5" />
const value = (text: string, pending: boolean): ReactNode => (pending ? <Skeleton width={80} height={39} borderRadius={4} /> : text)

/**
 * 개요 탭 — 카드 6 + File system 정보 (Figma 10:45849).
 * RESOURCE-EXPLORER-API-UI-DIFF-024: `mount/summary`·`mount/info` 1:1, Growth = 부호 포함 GB, `collectStatus` 원값 칩.
 */
function OverviewTab({ selection, scope }: { selection: MountSelection; scope: CategoryScope }) {
  const summary = useWidgetQuery(useFsMountSummaryQuery(scope, selection.mountPath, true), explorerErrorMessage)
  const info = useWidgetQuery(useFsMountInfoQuery(scope, selection.mountPath, true), explorerErrorMessage)
  const s = summary.data
  const pending = summary.status.isPending

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={icon(iconSize)} label="Total (GB)" value={value(formatGb(s?.totalGb), pending)} />
        <MetricCard icon={icon(iconPie)} label="Used (%)" value={value(formatPercent(s?.usedPercent), pending)} />
        <MetricCard icon={icon(iconPie)} label="Used (GB)" value={value(formatGb(s?.usedGb), pending)} />
      </div>
      <div className="flex gap-3">
        <MetricCard icon={icon(iconFree)} label="Free (GB)" value={value(formatGb(s?.freeGb), pending)} />
        <MetricCard icon={icon(iconGrowth)} label="Growth (24시간 증감)" value={value(formatSignedGb(s?.growth24hGb), pending)} />
        <MetricCard icon={icon(iconInode)} label="Inode Usage (%)" value={value(formatPercent(s?.inodeUsagePercent), pending)} />
      </div>
      <SectionCard title="File system 정보" headerRight={<StaleBadge status={info.status} />}>
        <div className="p-5">
          {info.status.isError && !info.status.hasData ? (
            <WidgetError status={info.status} />
          ) : (
            <KeyValueTable
              items={[
                { label: '마운트 경로', value: displayText(info.data?.mountPath ?? selection.mountPath) },
                { label: '종류', value: displayText(info.data?.fsType) },
                {
                  label: '수집 상태',
                  value: info.data?.collectStatus == null ? EMPTY_VALUE : <Badge color="neutral">{info.data.collectStatus}</Badge>,
                },
                { label: '마지막 수집', value: formatDateTime(info.data?.lastCollectedAt) },
              ]}
            />
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface FileSystemDetailProps {
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
  selection: MountSelection
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
}

/** 개별 File system 화면 (Figma 10:45849) — 탭 [개요·모니터링], 모니터링 미정의 → 빈 상태(DIFF-021) */
export default function FileSystemDetail({ selection, tab, onChangeTab, autoRefresh, onChangeAutoRefresh, refreshTick }: FileSystemDetailProps) {
  const scope = categoryScopeOf(selection)
  if (scope === null) return null
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? <OverviewTab selection={selection} scope={scope} /> : (
          // RESOURCE-EXPLORER-UI-DESIGN-009: 마운트 모니터링(`mountPath` = 트리 resourceId)
          <MonitoringTab
            mode={{ type: 'mount', scope, mountPath: selection.mountPath }}
            metrics={FS_TREND_METRICS}
            autoRefresh={autoRefresh}
            onChangeAutoRefresh={onChangeAutoRefresh}
            refreshTick={refreshTick}
          />
        )
      }
    />
  )
}
