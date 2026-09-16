import { useMemo, useState, type ReactNode } from 'react'
import { Badge, SearchInput, Skeleton, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import AlarmHistoryPanel from '../../alarm/components/AlarmHistoryPanel'
import { SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useNamespaceInfrasQuery, useNamespaceSummaryQuery } from '../hooks/useResourceExplorerQueries'
import { findVmTreeId, type ExplorerSelection, type ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayNumber } from '../model/explorerFormat'
import type { ExplorerTreeItem, InfraListItemViewModel } from '../types/explorer'
import iconError from '../assets/card-error.svg'
import iconPending from '../assets/card-pending.svg'
import iconRunning from '../assets/card-running.svg'
import iconStop from '../assets/card-stop.svg'
import iconVm from '../assets/card-vm.svg'
import iconZone from '../assets/card-zone.svg'
import ExplorerTabs from './ExplorerTabs'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import StatusStackBar from './StatusStackBar'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

type NamespaceSelection = Extract<ExplorerSelection, { kind: 'namespace' }>

const icon = (src: string) => <img src={src} alt="" className="size-5" />
const cardValue = (value: number | null, pending: boolean): ReactNode => (pending ? <Skeleton width={64} height={39} borderRadius={4} /> : displayNumber(value))

/**
 * Namespace 개요 (RESOURCE-EXPLORER-UI-DESIGN-002 — Figma 미정의, 역할 화면 10:44313 골격 재사용).
 * 카드 6(`namespace/summary`) + Infra 서버 목록(`namespace/infras`: 이름 링크→INFRA, Tumblebug 상태 원문, VM 수, 상태 스택바).
 * `tumblebugUnavailable=true` → "Tumblebug 조회 실패 — 이전 값" 배지(계약 설명 그대로, 값은 서버가 준 이전 값).
 */
function OverviewTab({ selection, treeItems, onSelectTreeId }: { selection: NamespaceSelection; treeItems: readonly ExplorerTreeItem[]; onSelectTreeId: (id: string) => void }) {
  const listState = useListQueryState(SORT_FIELDS.infras)
  const [keyword, setKeyword] = useState('')
  const summary = useWidgetQuery(useNamespaceSummaryQuery(selection, true), explorerErrorMessage)
  const infras = useWidgetQuery(useNamespaceInfrasQuery(selection, listState.list, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  const columns = useMemo<ColDef<InfraListItemViewModel>[]>(
    () => [
      {
        id: 'name',
        header: '이름',
        accessorFn: (row: InfraListItemViewModel) => row.name ?? EMPTY_VALUE,
        cell: ({ row }: { row: TableRow<InfraListItemViewModel> }) => {
          const treeId = findVmTreeId(treeItems, { type: 'INFRA', nsId: selection.nsId, infraId: row.original.infraId })
          const name = row.original.name ?? row.original.infraId
          if (treeId === null) return <span className="truncate">{name}</span>
          return (
            <button type="button" className="cursor-pointer truncate text-status-positive" onClick={() => onSelectTreeId(treeId)}>
              {name}
            </button>
          )
        },
      },
      // Tumblebug 상태는 원문(예 "Running:1 (R:1/1)") — enum 미기재라 매핑하지 않는다
      { id: 'tumblebugStatus', header: 'Tumblebug 상태', accessorFn: (row: InfraListItemViewModel) => row.tumblebugStatus ?? EMPTY_VALUE, size: 200 },
      { id: 'vmCount', header: '가상머신 수', accessorFn: (row: InfraListItemViewModel) => displayNumber(row.vmCount), size: 110 },
      {
        id: 'vmStatus',
        header: '가상머신 상태',
        accessorFn: (row: InfraListItemViewModel) => row.vmStatus?.total ?? -1,
        cell: ({ row }: { row: TableRow<InfraListItemViewModel> }) => <StatusStackBar summary={row.original.vmStatus} />,
        enableSorting: false,
        meta: { enableTooltip: false },
      },
    ],
    [treeItems, selection.nsId, onSelectTreeId],
  )

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
        {s?.tumblebugUnavailable === true && <Badge color="warning">Tumblebug 조회 실패 — 이전 값</Badge>}
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={icon(iconZone)} label="Infra 수" value={cardValue(s?.infraCount ?? null, pending)} />
        <MetricCard icon={icon(iconVm)} label="가상머신 수" value={cardValue(s?.totalCount ?? null, pending)} />
        <MetricCard icon={icon(iconRunning)} label="Running" value={cardValue(s?.runningCount ?? null, pending)} />
        <MetricCard icon={icon(iconPending)} label="Pending" value={cardValue(s?.pendingCount ?? null, pending)} />
        <MetricCard icon={icon(iconStop)} label="Stop" value={cardValue(s?.stopCount ?? null, pending)} />
        <MetricCard icon={icon(iconError)} label="Error" value={cardValue(s?.errorCount ?? null, pending)} />
      </div>
      <SectionCard title="Infra 목록" headerRight={<StaleBadge status={infras.status} />}>
        <div className="flex flex-col gap-4 p-5">
          <SearchInput
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onSearch={(next) => listState.applyFilter({ keyword: next })}
            placeholder="이름으로 검색"
            customSize={{ width: 240 }}
          />
          {infras.status.isError && !infras.status.hasData ? (
            <WidgetError status={infras.status} fill />
          ) : (
            <div className="grid h-[520px]">
              <Table
                columns={columns}
                data={infras.data?.items ?? []}
                totalCount={infras.data?.totalElements ?? 0}
                getRowId={(row) => row.infraId}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={infras.status.isPending}
                emptyMessage={(listState.list.keyword ?? '') !== '' ? '검색 결과가 없습니다.' : 'Infra가 없습니다.'}
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface NamespaceOverviewProps {
  selection: NamespaceSelection
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

/** Namespace 화면 — 탭 [개요·알람](areaId = NAMESPACE.resourceId, A-1 실측) */
export default function NamespaceOverview({ selection, tab, onChangeTab, treeItems, onSelectTreeId }: NamespaceOverviewProps) {
  const tabs: ExplorerTab[] = selection.areaId === null ? ['overview'] : ['overview', 'alarm']
  return (
    <ExplorerTabs
      tabs={tabs}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' || selection.areaId === null ? (
          <OverviewTab selection={selection} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
        ) : (
          <div className="p-5">
            <AlarmHistoryPanel scope={{ roleName: selection.roleName, areaId: selection.areaId }} />
          </div>
        )
      }
    />
  )
}
