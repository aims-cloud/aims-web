import { useMemo, type ReactNode } from 'react'
import { Badge, Skeleton, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import type { CategoryScope } from '../api/resourceExplorerApi'
import { CPU_TREND_METRICS, SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useCpuDevicesQuery, useCpuSummaryQuery } from '../hooks/useResourceExplorerQueries'
import { categoryScopeOf } from '../model/categoryScope'
import type { ExplorerSelection, ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayNumber, formatDateTime, formatGhz, formatPercent } from '../model/explorerFormat'
import type { CpuItemViewModel, VmCpuItemViewModel } from '../types/explorer'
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
function OverviewTab({ scope }: { scope: CategoryScope }) {
  const listState = useListQueryState(SORT_FIELDS.cpu)
  const summary = useWidgetQuery(useCpuSummaryQuery(scope, true), explorerErrorMessage)
  const devices = useWidgetQuery(useCpuDevicesQuery(scope, listState.list, true), explorerErrorMessage)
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
    <div className="flex flex-col gap-4">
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
                data={(devices.data?.items ?? []) as CpuItemViewModel[]}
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

/**
 * VM CPU 개요 탭 — RESOURCE-EXPLORER-UI-DESIGN-015.
 * 노드 CPU 개요와 같은 구성(카드 4 + 목록)이되 응답에 `cpuId`·`baseClockGhz`·`lastCollectedAt`이 없어 컬럼을 만들지 않는다.
 */
function VmOverviewTab({ scope }: { scope: CategoryScope }) {
  const listState = useListQueryState(SORT_FIELDS.vmCpu)
  const summary = useWidgetQuery(useCpuSummaryQuery(scope, true), explorerErrorMessage)
  const devices = useWidgetQuery(useCpuDevicesQuery(scope, listState.list, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  const columns = useMemo<ColDef<VmCpuItemViewModel>[]>(
    () => [
      { id: 'socket', header: '소켓', accessorFn: (row: VmCpuItemViewModel) => displayNumber(row.socket), size: 90 },
      { id: 'vendor', header: '벤더', accessorFn: (row: VmCpuItemViewModel) => row.vendor ?? EMPTY_VALUE },
      { id: 'model', header: '모델', accessorFn: (row: VmCpuItemViewModel) => row.model ?? EMPTY_VALUE },
      { id: 'coreCount', header: '코어 수', accessorFn: (row: VmCpuItemViewModel) => displayNumber(row.coreCount), size: 100 },
      { id: 'threadCount', header: '스레드 수', accessorFn: (row: VmCpuItemViewModel) => displayNumber(row.threadCount), size: 110 },
      {
        id: 'collectStatus',
        header: '수집 상태',
        accessorFn: (row: VmCpuItemViewModel) => row.collectStatus ?? '',
        cell: ({ row }: { row: TableRow<VmCpuItemViewModel> }) =>
          row.original.collectStatus === null ? <span className="text-gray-300">{EMPTY_VALUE}</span> : <Badge color="neutral">{row.original.collectStatus}</Badge>,
        size: 120,
        meta: { enableTooltip: false },
      },
    ],
    [],
  )

  return (
    <div className="flex flex-col gap-4">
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
                data={(devices.data?.items ?? []) as VmCpuItemViewModel[]}
                totalCount={devices.data?.totalElements ?? 0}
                getRowId={(row) => row.rowId}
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
  /**
   * 물리 노드 CPU(E1·E2) 또는 VM CPU(DESIGN-015) — 응답 스키마가 달라 개요 탭 컬럼이 갈린다.
   * RESOURCE-EXPLORER-UI-DESIGN-020: 조회 자체는 `CategoryScope`로 통일돼 스코프만 다르다.
   */
  selection: CategorySelection | Extract<ExplorerSelection, { kind: 'vmCategory' }>
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
}

/**
 * CPU 카테고리 화면 (Figma 10:44963) — 탭 [개요·모니터링](FR-009).
 *
 * RESOURCE-EXPLORER-UI-DESIGN-015 / RESOURCE-EXPLORER-API-UI-DIFF-039: VM 하위 CPU도 같은 골격을 쓴다.
 *   종전에는 `vm/cpu/summary`·`vm/cpu/devices`를 빈 스키마로 보고(DIFF-037) 모니터링 탭만 두었으나,
 *   2026-09-16 재대조에서 `CpuSummaryResponse`·`PageResponse<VmCpuListItemResponse>`가 확인되어 개요 탭을 추가한다.
 *   노드 CPU는 `from/to/step`, VM CPU는 `interval` 계약이라 모니터링 모드가 다르다(DIFF-014 준용).
 */
export default function CpuOverview({ selection, tab, onChangeTab, autoRefresh, onChangeAutoRefresh, refreshTick }: CpuOverviewProps) {
  const isVm = selection.kind === 'vmCategory'
  // RESOURCE-EXPLORER-UI-DESIGN-020: 스코프만 다르고 하나의 훅·하나의 metric 표를 쓴다
  const scope = categoryScopeOf(selection)
  if (scope === null) return null
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          isVm ? (
            <VmOverviewTab scope={scope} />
          ) : (
            <OverviewTab scope={scope} />
          )
        ) : (
          // RESOURCE-EXPLORER-API-UI-DIFF-049·050: 노드·VM이 같은 metric 9종·같은 `interval` 계약을 쓴다.
          //   종전에는 노드만 `from/to/step` + 별도 코드였다(DIFF-019, 폐기).
          <MonitoringTab
            mode={{ type: 'interval', scope, category: 'cpu' }}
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
