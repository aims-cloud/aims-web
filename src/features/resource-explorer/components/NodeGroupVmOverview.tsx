import { useMemo, useState, type ReactNode } from 'react'
import { SearchInput, Select, Skeleton, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, TOP_METRICS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useNodeGroupSummaryQuery, useNodeGroupTopQuery, useNodeGroupVmsQuery } from '../hooks/useResourceExplorerQueries'
import { findVmTreeId, type ExplorerSelection } from '../model/explorerSelection'
import { EMPTY_VALUE, displayNumber, formatGb } from '../model/explorerFormat'
import { DEFAULT_INTERVAL, type IntervalPreset } from '../model/period'
import type { ExplorerTreeItem, TopMetricKey, VmListItemViewModel } from '../types/explorer'
import iconError from '../assets/card-error.svg'
import iconPending from '../assets/card-pending.svg'
import iconRunning from '../assets/card-running.svg'
import iconStop from '../assets/card-stop.svg'
import iconVm from '../assets/card-vm.svg'
import GaugeCell from './GaugeCell'
import MetricCard from './MetricCard'
import NodeStatusBadge from './NodeStatusBadge'
import NodeTopFive from './NodeTopFive'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

type NodeGroupSelection = Extract<ExplorerSelection, { kind: 'nodeGroup' }>

const icon = (src: string) => <img src={src} alt="" className="size-5" />
const cardValue = (value: number | null, pending: boolean): ReactNode => (pending ? <Skeleton width={64} height={39} borderRadius={4} /> : displayNumber(value))

interface StatusOption {
  value: 'all' | 'RUNNING' | 'PENDING' | 'STOP' | 'ERROR'
  label: string
}
const STATUS_OPTIONS: StatusOption[] = [
  { value: 'all', label: '전체' },
  { value: 'RUNNING', label: 'Running' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'STOP', label: 'Stop' },
  { value: 'ERROR', label: 'Error' },
]
interface SearchColumnOption {
  value: 'NAME' | 'IP'
  label: string
}
/** 계약 C10 설명 "searchField 로 NAME|IP 선택"(enum에는 ALIAS도 있으나 VM 행에 alias 필드 없음 → 2종만) */
const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'NAME', label: '이름' },
  { value: 'IP', label: 'IP 주소' },
]

interface NodeGroupVmOverviewProps {
  selection: NodeGroupSelection
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

/**
 * NodeGroup·미분류 개요 (RESOURCE-EXPLORER-UI-DESIGN-004 — 009 Figma 10:47114 + MDC 화면 10:44082 골격).
 * 카드 5(`node-group/summary`) + VM Top 5(`node-group/top`, RESOURCE-EXPLORER-API-UI-DIFF-032: 지표 탭 전환마다 metric 재조회)
 * + VM 서버 목록(`node-group/vms`: 이름 링크→VIRTUAL_MACHINE, 상태+Tumblebug 원문 툴팁, CSP, IP, 사용률 3, FS Free/Total).
 * 009 표시용 fixture 화면(VmGroupOverview)을 대체한다(DIFF-030 개정). 미분류는 `nodeGroupId=@unclassified`.
 * RESOURCE-EXPLORER-API-UI-DIFF-036: 알람 탭 없음(스코프 미정의).
 */
export default function NodeGroupVmOverview({ selection, treeItems, onSelectTreeId }: NodeGroupVmOverviewProps) {
  const [metric, setMetric] = useState<TopMetricKey>('cpu')
  const [interval, setInterval] = useState<IntervalPreset>(DEFAULT_INTERVAL)
  const listState = useListQueryState(SORT_FIELDS.vms)
  const [statusOption, setStatusOption] = useState<StatusOption | null>(null)
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)
  const [keyword, setKeyword] = useState('')

  const summary = useWidgetQuery(useNodeGroupSummaryQuery(selection, true), explorerErrorMessage)
  const top = useWidgetQuery(useNodeGroupTopQuery(selection, TOP_METRICS[metric], interval, true), explorerErrorMessage)
  const vms = useWidgetQuery(useNodeGroupVmsQuery(selection, listState.list, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  const resolveVmTreeId = (vmId: string) => findVmTreeId(treeItems, { type: 'VIRTUAL_MACHINE', nsId: selection.nsId, infraId: selection.infraId, vmId })

  const columns = useMemo<ColDef<VmListItemViewModel>[]>(
    () => [
      {
        id: 'name',
        header: '이름',
        accessorFn: (row: VmListItemViewModel) => row.name ?? EMPTY_VALUE,
        cell: ({ row }: { row: TableRow<VmListItemViewModel> }) => {
          const treeId = resolveVmTreeId(row.original.id)
          const name = row.original.name ?? EMPTY_VALUE
          if (treeId === null) return <span className="truncate">{name}</span>
          return (
            <button type="button" className="cursor-pointer truncate text-status-positive" onClick={() => onSelectTreeId(treeId)}>
              {name}
            </button>
          )
        },
      },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: VmListItemViewModel) => row.statusRaw ?? '',
        cell: ({ row }: { row: TableRow<VmListItemViewModel> }) => (
          <span title={row.original.tumblebugStatus === null ? undefined : `Tumblebug: ${row.original.tumblebugStatus}`}>
            <NodeStatusBadge status={row.original.status} raw={row.original.statusRaw} />
          </span>
        ),
        size: 130,
        meta: { enableTooltip: false },
      },
      { id: 'provider', header: 'CSP', accessorFn: (row: VmListItemViewModel) => row.provider ?? EMPTY_VALUE, size: 110, enableSorting: false },
      {
        id: 'ip',
        header: 'IP 주소',
        accessorFn: (row: VmListItemViewModel) => (row.ipAddresses.length === 0 ? EMPTY_VALUE : row.ipAddresses.join(', ')),
        size: 180,
        enableSorting: false,
      },
      {
        id: 'cpu',
        header: 'CPU utilization',
        accessorFn: (row: VmListItemViewModel) => row.cpuPercent ?? -1,
        cell: ({ row }: { row: TableRow<VmListItemViewModel> }) => <GaugeCell percent={row.original.cpuPercent} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'memory',
        header: 'Memory utilization',
        accessorFn: (row: VmListItemViewModel) => row.memoryPercent ?? -1,
        cell: ({ row }: { row: TableRow<VmListItemViewModel> }) => <GaugeCell percent={row.original.memoryPercent} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'fileSystem',
        header: 'File system utilization',
        accessorFn: (row: VmListItemViewModel) => row.fileSystemPercent ?? -1,
        cell: ({ row }: { row: TableRow<VmListItemViewModel> }) => <GaugeCell percent={row.original.fileSystemPercent} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'fs',
        header: 'File system Free / Total',
        accessorFn: (row: VmListItemViewModel) => `${formatGb(row.fileSystemFreeGb)} / ${formatGb(row.fileSystemTotalGb)}`,
        size: 170,
        enableSorting: false,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resolveVmTreeId는 selection·treeItems에서 파생
    [treeItems, selection.nsId, selection.infraId, onSelectTreeId],
  )

  const filterApplied = (listState.list.status ?? null) !== null || (listState.list.keyword ?? '') !== ''

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={icon(iconVm)} label="가상머신 수" value={cardValue(s?.totalCount ?? null, pending)} />
        <MetricCard icon={icon(iconRunning)} label="Running" value={cardValue(s?.runningCount ?? null, pending)} />
        <MetricCard icon={icon(iconPending)} label="Pending" value={cardValue(s?.pendingCount ?? null, pending)} />
        <MetricCard icon={icon(iconStop)} label="Stop" value={cardValue(s?.stopCount ?? null, pending)} />
        <MetricCard icon={icon(iconError)} label="Error" value={cardValue(s?.errorCount ?? null, pending)} />
      </div>
      <NodeTopFive title="가상머신 Top 5" items={top.data} status={top.status} metric={metric} onChangeMetric={setMetric} interval={interval} onChangeInterval={setInterval} />
      <SectionCard title="가상머신 목록" headerRight={<StaleBadge status={vms.status} />}>
        <div className="flex flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            <Select
              label="상태"
              options={STATUS_OPTIONS}
              value={statusOption}
              onChange={(next) => {
                setStatusOption(next)
                listState.applyFilter({ status: next === null || next.value === 'all' ? null : next.value })
              }}
              placeholder="선택해주세요."
              customSize={{ width: 160 }}
            />
            <div className="h-7 w-px bg-gray-50" />
            <div className="flex items-center gap-1.5">
              <Select options={SEARCH_COLUMN_OPTIONS} value={columnOption} onChange={(next) => setColumnOption(next)} placeholder="선택해주세요." customSize={{ width: 120 }} />
              <SearchInput
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                onSearch={(next) => listState.applyFilter({ keyword: next, searchField: columnOption?.value ?? null })}
                placeholder="검색어를 입력해주세요."
                customSize={{ width: 240 }}
              />
            </div>
          </div>
          {vms.status.isError && !vms.status.hasData ? (
            <WidgetError status={vms.status} fill />
          ) : (
            <div className="grid h-[604px]">
              <Table
                columns={columns}
                data={vms.data?.items ?? []}
                totalCount={vms.data?.totalElements ?? 0}
                getRowId={(row) => row.id}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={vms.status.isPending}
                emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '가상머신이 없습니다.'}
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
