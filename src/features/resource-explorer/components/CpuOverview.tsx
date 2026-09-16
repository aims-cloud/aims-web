import { useMemo, type ReactNode } from 'react'
import { Badge, Skeleton, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { CPU_TREND_METRICS, SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useCpuDevicesQuery, useCpuSummaryQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerSelection, ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayNumber, formatDateTime, formatGhz, formatPercent } from '../model/explorerFormat'
import type { CpuItemViewModel } from '../types/explorer'
import iconIoWait from '../assets/card-cpu-io-wait.svg'
import iconSteal from '../assets/card-cpu-steal.svg'
import iconSystem from '../assets/card-cpu-system.svg'
import iconUsed from '../assets/card-cpu-used.svg'
import ExplorerTabs from './ExplorerTabs'
import MetricCard from './MetricCard'
import MonitoringTab from './MonitoringTab'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

type CategorySelection = Extract<ExplorerSelection, { kind: 'nodeCategory' }>

const icon = (src: string) => <img src={src} alt="" className="size-5" />
const value = (text: string, pending: boolean): ReactNode => (pending ? <Skeleton width={80} height={39} borderRadius={4} /> : text)

/**
 * 개요 탭 — 카드 4 + CPU 목록 (Figma 10:44963).
 * RESOURCE-EXPLORER-API-UI-DIFF-023: 목록 서버 sort/page, `baseClockGhz`→GHz, `lastCollectedAt` ISO→일시, `collectStatus` 원값 칩(색 매핑은 A-3 확정 전 neutral).
 */
function OverviewTab({ nodeId }: { nodeId: string }) {
  const listState = useListQueryState(SORT_FIELDS.cpu)
  const summary = useWidgetQuery(useCpuSummaryQuery(nodeId, true), explorerErrorMessage)
  const devices = useWidgetQuery(useCpuDevicesQuery(nodeId, listState.list, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  const columns = useMemo<ColDef<CpuItemViewModel>[]>(
    () => [
      { id: 'cpuId', header: 'CPU ID', accessorKey: 'cpuId' },
      { id: 'socket', header: '소켓', accessorFn: (row: CpuItemViewModel) => displayNumber(row.socket), size: 80 },
      { id: 'vendor', header: '벤더', accessorFn: (row: CpuItemViewModel) => row.vendor ?? EMPTY_VALUE },
      { id: 'model', header: '모델', accessorFn: (row: CpuItemViewModel) => row.model ?? EMPTY_VALUE },
      { id: 'coreCount', header: '코어 수', accessorFn: (row: CpuItemViewModel) => displayNumber(row.coreCount), size: 90 },
      { id: 'threadCount', header: '스레드 수', accessorFn: (row: CpuItemViewModel) => displayNumber(row.threadCount), size: 100 },
      { id: 'baseClockGhz', header: '기본 클럭', accessorFn: (row: CpuItemViewModel) => formatGhz(row.baseClockGhz), size: 110 },
      {
        id: 'collectStatus',
        header: '수집 상태',
        accessorFn: (row: CpuItemViewModel) => row.collectStatus ?? '',
        cell: ({ row }: { row: TableRow<CpuItemViewModel> }) =>
          row.original.collectStatus === null ? <span className="text-gray-300">{EMPTY_VALUE}</span> : <Badge color="neutral">{row.original.collectStatus}</Badge>,
        size: 120,
        meta: { enableTooltip: false },
      },
      { id: 'lastCollectedAt', header: '마지막 수집', accessorFn: (row: CpuItemViewModel) => formatDateTime(row.lastCollectedAt), size: 170 },
    ],
    [],
  )

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={icon(iconUsed)} label="CPU Used" value={value(formatPercent(s?.usedPercent), pending)} />
        <MetricCard icon={icon(iconIoWait)} label="CPU I/O Wait" value={value(formatPercent(s?.ioWaitPercent), pending)} />
        <MetricCard icon={icon(iconSystem)} label="CPU System" value={value(formatPercent(s?.systemPercent), pending)} />
        <MetricCard icon={icon(iconSteal)} label="CPU Steal" value={value(formatPercent(s?.stealPercent), pending)} />
      </div>
      <SectionCard title="CPU 목록" headerRight={<StaleBadge status={devices.status} />}>
        <div className="p-5">
          {devices.status.isError && !devices.status.hasData ? (
            <WidgetError status={devices.status} fill />
          ) : (
            <div className="grid h-[604px]">
              <Table
                columns={columns}
                data={devices.data?.items ?? []}
                totalCount={devices.data?.totalElements ?? 0}
                getRowId={(row) => row.cpuId}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={devices.status.isPending}
                emptyMessage="CPU 정보가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface CpuOverviewProps {
  selection: CategorySelection
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
}

/** CPU 카테고리 화면 (Figma 10:44963) — 탭 [개요·모니터링](FR-009) */
export default function CpuOverview({ selection, tab, onChangeTab, autoRefresh, onChangeAutoRefresh, refreshTick }: CpuOverviewProps) {
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          <OverviewTab nodeId={selection.nodeId} />
        ) : (
          <MonitoringTab
            mode={{ type: 'fromTo', target: { kind: 'cpu', nodeId: selection.nodeId } }}
            metrics={CPU_TREND_METRICS}
            autoRefresh={autoRefresh}
            onChangeAutoRefresh={onChangeAutoRefresh}
            refreshTick={refreshTick}
          />
        )
      }
    />
  )
}
