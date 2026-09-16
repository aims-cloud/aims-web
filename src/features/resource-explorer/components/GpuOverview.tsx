import { useMemo, type ReactNode } from 'react'
import { Skeleton, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, explorerErrorMessage, GPU_TREND_METRICS } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useGpuDevicesQuery, useGpuHealthQuery, useGpuSummaryQuery } from '../hooks/useResourceExplorerQueries'
import { findTreeIdByResource, type ExplorerSelection, type ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayNumber, formatGb, formatPercent, formatUnit } from '../model/explorerFormat'
import type { ExplorerTreeItem, GpuItemViewModel, HealthCardKind } from '../types/explorer'
import iconChip from '../assets/card-gpu-chip.svg'
import iconPie from '../assets/card-pie.svg'
import iconPower from '../assets/card-power.svg'
import iconTemperature from '../assets/card-temperature.svg'
import ExplorerTabs from './ExplorerTabs'
import MonitoringTab from './MonitoringTab'
import GpuHealthSummary from './GpuHealthSummary'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

type CategorySelection = Extract<ExplorerSelection, { kind: 'nodeCategory' }>

const icon = (src: string) => <img src={src} alt="" className="size-5" />
const value = (text: string, pending: boolean): ReactNode => (pending ? <Skeleton width={80} height={39} borderRadius={4} /> : text)
const pair = (a: number | null, b: number | null, unit: string) => `${displayNumber(a, 1)}${unit} / ${displayNumber(b, 1)}${unit}`

interface OverviewTabProps {
  nodeId: string
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
  onOpenPanel?: (kind: HealthCardKind) => void
}

/**
 * 개요 탭 — 카드 4 + 상태 요약 + GPU 목록 (Figma 10:45444).
 * RESOURCE-EXPLORER-API-UI-DIFF-022: 상태 요약 = `gpu/health`(anomalyLevel·anomalyMessage 서버 문구·HealthCard 4).
 * RESOURCE-EXPLORER-API-UI-DIFF-023: 목록 서버 sort/page, GPU 링크 → 트리 GPU_DEVICE(`resourceId` = gpuId) 선택.
 */
function OverviewTab({ nodeId, treeItems, onSelectTreeId, onOpenPanel }: OverviewTabProps) {
  const listState = useListQueryState(SORT_FIELDS.gpus)
  const summary = useWidgetQuery(useGpuSummaryQuery(nodeId, true), explorerErrorMessage)
  const health = useWidgetQuery(useGpuHealthQuery(nodeId, true), explorerErrorMessage)
  const devices = useWidgetQuery(useGpuDevicesQuery(nodeId, listState.list, true), explorerErrorMessage)
  const s = summary.data
  const pending = summary.status.isPending

  const columns = useMemo<ColDef<GpuItemViewModel>[]>(
    () => [
      {
        id: 'gpuId',
        header: 'GPU',
        accessorKey: 'gpuId',
        cell: ({ row }: { row: TableRow<GpuItemViewModel> }) => {
          const treeId = findTreeIdByResource(treeItems, 'GPU_DEVICE', row.original.gpuId, nodeId)
          if (treeId === null) return <span className="truncate">{row.original.gpuId}</span>
          return (
            <button type="button" className="cursor-pointer truncate text-status-positive" onClick={() => onSelectTreeId(treeId)}>
              {row.original.gpuId}
            </button>
          )
        },
      },
      { id: 'model', header: '모델', accessorFn: (row: GpuItemViewModel) => row.model ?? EMPTY_VALUE },
      { id: 'util', header: 'GPU Util (현재/평균)', accessorFn: (row: GpuItemViewModel) => pair(row.utilCurrent, row.utilAvg, '%'), enableSorting: false },
      { id: 'vramUtil', header: 'VRAM Util (현재/평균)', accessorFn: (row: GpuItemViewModel) => pair(row.vramUtilCurrent, row.vramUtilAvg, '%'), enableSorting: false },
      { id: 'vram', header: 'VRAM (사용/전체)', accessorFn: (row: GpuItemViewModel) => pair(row.vramUsedGb, row.vramTotalGb, 'GB'), enableSorting: false },
      { id: 'temperatureC', header: '온도', accessorFn: (row: GpuItemViewModel) => formatUnit(row.temperatureC, '°C'), size: 90 },
      { id: 'powerW', header: '전력', accessorFn: (row: GpuItemViewModel) => formatUnit(row.powerW, 'W'), size: 90 },
      { id: 'recentAlarmCount', header: '최근 알람 수', accessorFn: (row: GpuItemViewModel) => displayNumber(row.recentAlarmCount), size: 110 },
    ],
    [treeItems, nodeId, onSelectTreeId],
  )

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={icon(iconChip)} label="총 GPU 수" value={value(displayNumber(s?.totalGpuCount), pending)} />
        <MetricCard icon={icon(iconPie)} label="VRAM Utilization" value={value(formatPercent(s?.vramPercent), pending)} caption={`${formatGb(s?.vramUsedGb)} / ${formatGb(s?.vramTotalGb)}`} />
        <MetricCard icon={icon(iconPower)} label="GPU Power Usage" value={value(formatUnit(s?.totalPowerW, 'W'), pending)} caption={`Peak: ${formatUnit(s?.peakPowerW, 'W')}`} />
        <MetricCard icon={icon(iconTemperature)} label="최대 GPU Temperature" value={value(formatUnit(s?.maxTemperatureC, '℃'), pending)} />
      </div>
      {health.data !== undefined ? (
        <GpuHealthSummary health={health.data} onOpenPanel={onOpenPanel} status={health.status} />
      ) : (
        <SectionCard title="상태 요약" headerRight={<StaleBadge status={health.status} />}>
          <div className="p-5">{health.status.isPending ? <Skeleton height={72} borderRadius={6} /> : <WidgetError status={health.status} />}</div>
        </SectionCard>
      )}
      <SectionCard title="GPU 목록" headerRight={<StaleBadge status={devices.status} />}>
        <div className="p-5">
          {devices.status.isError && !devices.status.hasData ? (
            <WidgetError status={devices.status} fill />
          ) : (
            <div className="grid h-[604px]">
              <Table
                columns={columns}
                data={devices.data?.items ?? []}
                totalCount={devices.data?.totalElements ?? 0}
                getRowId={(row) => row.gpuId}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={devices.status.isPending}
                emptyMessage="GPU 정보가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface GpuOverviewProps {
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
  selection: CategorySelection
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
  /** 상태 요약 카드 클릭 → 사이드패널(009 — 패널 데이터는 표시용, DIFF-030) */
  onOpenPanel?: (kind: HealthCardKind) => void
}

/** GPU 카테고리 화면 (Figma 10:45444) — 탭 [개요·모니터링], 모니터링 미정의 → 빈 상태(DIFF-021) */
export default function GpuOverview({ selection, tab, onChangeTab, treeItems, onSelectTreeId, onOpenPanel, autoRefresh, onChangeAutoRefresh, refreshTick }: GpuOverviewProps) {
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          <OverviewTab nodeId={selection.nodeId} treeItems={treeItems} onSelectTreeId={onSelectTreeId} onOpenPanel={onOpenPanel} />
        ) : (
          (
          // RESOURCE-EXPLORER-UI-DESIGN-009 · DIFF-033: GPU 그룹 모니터링 — GPU별 분해 시리즈(범례)
          <MonitoringTab
            mode={{ type: 'fromTo', target: { kind: 'gpu', nodeId: selection.nodeId } }}
            metrics={GPU_TREND_METRICS}
            autoRefresh={autoRefresh}
            onChangeAutoRefresh={onChangeAutoRefresh}
            refreshTick={refreshTick}
          />
        )
        )
      }
    />
  )
}
