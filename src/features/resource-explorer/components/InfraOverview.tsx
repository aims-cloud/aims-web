import { useMemo, type ReactNode } from 'react'
import { Badge, Skeleton, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useInfraNodeGroupsQuery, useInfraSummaryQuery } from '../hooks/useResourceExplorerQueries'
import { findVmTreeId, type ExplorerSelection } from '../model/explorerSelection'
import { displayNumber } from '../model/explorerFormat'
import type { ExplorerTreeItem, NodeGroupListItemViewModel } from '../types/explorer'
import iconError from '../assets/card-error.svg'
import iconNodeCount from '../assets/card-node-count.svg'
import iconPending from '../assets/card-pending.svg'
import iconRunning from '../assets/card-running.svg'
import iconStop from '../assets/card-stop.svg'
import iconVm from '../assets/card-vm.svg'
import iconZone from '../assets/card-zone.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import StatusStackBar from './StatusStackBar'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

type InfraSelection = Extract<ExplorerSelection, { kind: 'infra' }>

const icon = (src: string) => <img src={src} alt="" className="size-5" />
const cardValue = (value: number | null, pending: boolean): ReactNode => (pending ? <Skeleton width={64} height={39} borderRadius={4} /> : displayNumber(value))

interface InfraOverviewProps {
  selection: InfraSelection
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

/**
 * Infra 개요 (RESOURCE-EXPLORER-UI-DESIGN-003 — Figma 미정의, Namespace 화면과 동일 골격).
 * 카드 7(`infra/summary`) + Tumblebug 상태 원문 Badge + NodeGroup 목록(`infra/node-groups` **배열** → 정렬·페이지 UI 없음).
 * 미분류 행(`@unclassified`)은 "미분류" 표기 + 트리 UNCLASSIFIED 링크.
 * RESOURCE-EXPLORER-API-UI-DIFF-036: 알람 스코프 파라미터가 Infra 단위를 정의하지 않아 알람 탭 없음.
 */
export default function InfraOverview({ selection, treeItems, onSelectTreeId }: InfraOverviewProps) {
  const summary = useWidgetQuery(useInfraSummaryQuery(selection, true), explorerErrorMessage)
  const nodeGroups = useWidgetQuery(useInfraNodeGroupsQuery(selection, true), explorerErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  const columns = useMemo<ColDef<NodeGroupListItemViewModel>[]>(
    () => [
      {
        id: 'name',
        header: '이름',
        accessorFn: (row: NodeGroupListItemViewModel) => row.name ?? row.nodeGroupId,
        cell: ({ row }: { row: TableRow<NodeGroupListItemViewModel> }) => {
          const item = row.original
          const label = item.unclassified ? '미분류' : (item.name ?? item.nodeGroupId)
          const treeId = findVmTreeId(treeItems, { type: 'NODE_GROUP', nsId: selection.nsId, infraId: selection.infraId, nodeGroupId: item.nodeGroupId })
          return (
            <span className="flex items-center gap-1.5 truncate">
              {treeId === null ? (
                <span className="truncate">{label}</span>
              ) : (
                <button type="button" className="cursor-pointer truncate text-status-positive" onClick={() => onSelectTreeId(treeId)}>
                  {label}
                </button>
              )}
              {item.unclassified && <span className="text-[12px] text-gray-300">NodeGroup 미지정 가상머신</span>}
            </span>
          )
        },
        enableSorting: false,
      },
      { id: 'vmCount', header: '가상머신 수', accessorFn: (row: NodeGroupListItemViewModel) => displayNumber(row.vmCount), size: 120, enableSorting: false },
      {
        id: 'vmStatus',
        header: '가상머신 상태',
        accessorFn: (row: NodeGroupListItemViewModel) => row.vmStatus?.total ?? -1,
        cell: ({ row }: { row: TableRow<NodeGroupListItemViewModel> }) => <StatusStackBar summary={row.original.vmStatus} />,
        enableSorting: false,
        meta: { enableTooltip: false },
      },
    ],
    [treeItems, selection.nsId, selection.infraId, onSelectTreeId],
  )

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
        {s?.tumblebugStatus != null && <Badge color="neutral">{`Tumblebug ${s.tumblebugStatus}`}</Badge>}
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={icon(iconVm)} label="가상머신 수" value={cardValue(s?.totalCount ?? null, pending)} />
        <MetricCard icon={icon(iconNodeCount)} label="NodeGroup 수" value={cardValue(s?.nodeGroupCount ?? null, pending)} />
        <MetricCard icon={icon(iconZone)} label="미분류 가상머신" value={cardValue(s?.unclassifiedCount ?? null, pending)} />
      </div>
      <div className="flex gap-3">
        <MetricCard icon={icon(iconRunning)} label="Running" value={cardValue(s?.runningCount ?? null, pending)} />
        <MetricCard icon={icon(iconPending)} label="Pending" value={cardValue(s?.pendingCount ?? null, pending)} />
        <MetricCard icon={icon(iconStop)} label="Stop" value={cardValue(s?.stopCount ?? null, pending)} />
        <MetricCard icon={icon(iconError)} label="Error" value={cardValue(s?.errorCount ?? null, pending)} />
      </div>
      <SectionCard title="NodeGroup 목록" headerRight={<StaleBadge status={nodeGroups.status} />}>
        <div className="p-5">
          {nodeGroups.status.isError && !nodeGroups.status.hasData ? (
            <WidgetError status={nodeGroups.status} fill />
          ) : (
            <div className="grid h-[420px]">
              <Table
                columns={columns}
                data={nodeGroups.data ?? []}
                totalCount={nodeGroups.data?.length ?? 0}
                getRowId={(row) => row.nodeGroupId}
                usePagination={false}
                isLoading={nodeGroups.status.isPending}
                emptyMessage="NodeGroup이 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
