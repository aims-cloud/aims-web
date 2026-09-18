import { useMemo, type ReactNode } from 'react'
import { Skeleton, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, explorerErrorMessage, FS_TREND_METRICS } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useFsMountsQuery, useFsSummaryQuery } from '../hooks/useResourceExplorerQueries'
import { findTreeIdByResource, type ExplorerSelection, type ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayNumber, formatGb, formatPercent } from '../model/explorerFormat'
import type { ExplorerTreeItem, FileSystemItemViewModel } from '../types/explorer'
import iconFree from '../assets/card-fs-free.svg'
import iconInode from '../assets/card-fs-inode.svg'
import iconMounts from '../assets/card-fs-mounts.svg'
import iconNearFull from '../assets/card-fs-near-full.svg'
import iconSize from '../assets/card-fs-size.svg'
import iconPie from '../assets/card-pie.svg'
import ExplorerTabs from './ExplorerTabs'
import MonitoringTab from './MonitoringTab'
import { categoryScopeOf } from '../model/categoryScope'
import type { CategoryScope } from '../api/resourceExplorerApi'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

type CategorySelection = Extract<ExplorerSelection, { kind: 'nodeCategory' }>

const icon = (src: string) => <img src={src} alt="" className="size-5" />
const value = (text: string, pending: boolean): ReactNode => (pending ? <Skeleton width={80} height={39} borderRadius={4} /> : text)

interface OverviewTabProps {
  scope: CategoryScope
  /** 트리 링크용 — 물리 노드에서만 쓴다(VM 마운트 트리 대응은 A-12 확인 후) */
  nodeId: string | null
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

/**
 * 개요 탭 — 카드 8 + File system 목록 (Figma 10:45214).
 * RESOURCE-EXPLORER-API-UI-DIFF-024: 카드는 `file-system/summary` 필드 1:1(Max 카드 캡션 = 대상 마운트 경로), 클라이언트 집계 없음.
 * RESOURCE-EXPLORER-API-UI-DIFF-023: 목록 서버 sort/page. 마운트 링크 → 트리 마운트 leaf(`resourceId` = mountPath, A-2) 선택, 실패 시 텍스트.
 */
function OverviewTab({ scope, nodeId, treeItems, onSelectTreeId }: OverviewTabProps) {
  const listState = useListQueryState(SORT_FIELDS.mounts)
  const summary = useWidgetQuery(useFsSummaryQuery(scope, true), explorerErrorMessage)
  const mounts = useWidgetQuery(useFsMountsQuery(scope, listState.list, true), explorerErrorMessage)
  const s = summary.data
  const pending = summary.status.isPending

  const columns = useMemo<ColDef<FileSystemItemViewModel>[]>(
    () => [
      {
        id: 'mountPath',
        header: '마운트 경로',
        accessorKey: 'mountPath',
        cell: ({ row }: { row: TableRow<FileSystemItemViewModel> }) => {
          const item: FileSystemItemViewModel = row.original
          // 물리 노드에서만 트리 링크를 만든다 — VM 마운트의 트리 대응 규칙은 계약에 없어 추측하지 않는다(링크 없이 텍스트)
          const treeId =
            nodeId === null
              ? null
              : (findTreeIdByResource(treeItems, 'FILE_SYSTEM_MOUNT', item.mountPath, nodeId) ?? findMountLeaf(treeItems, nodeId, item.mountPath))
          if (treeId === null) return <span className="truncate">{item.mountPath}</span>
          return (
            <button type="button" className="cursor-pointer truncate text-status-positive" onClick={() => onSelectTreeId(treeId)}>
              {item.mountPath}
            </button>
          )
        },
      },
      { id: 'fsType', header: '타입', accessorFn: (row: FileSystemItemViewModel) => row.fsType ?? EMPTY_VALUE },
      { id: 'totalGb', header: 'Total (GB)', accessorFn: (row: FileSystemItemViewModel) => displayNumber(row.totalGb, 1) },
      { id: 'usedPercent', header: 'Used (%)', accessorFn: (row: FileSystemItemViewModel) => displayNumber(row.usedPercent, 1) },
      { id: 'usedGb', header: 'Used (GB)', accessorFn: (row: FileSystemItemViewModel) => displayNumber(row.usedGb, 1) },
      { id: 'freeGb', header: 'Free (GB)', accessorFn: (row: FileSystemItemViewModel) => displayNumber(row.freeGb, 1) },
      { id: 'inodeUsagePercent', header: 'Inode (%)', accessorFn: (row: FileSystemItemViewModel) => displayNumber(row.inodeUsagePercent, 1) },
    ],
    [treeItems, nodeId, onSelectTreeId],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={icon(iconMounts)} label="Total Mounts" value={value(displayNumber(s?.totalMountCount), pending)} />
        <MetricCard icon={icon(iconNearFull)} label="Near Full Count" value={value(displayNumber(s?.nearFullCount), pending)} />
        <MetricCard icon={icon(iconPie)} label="Max Used (%)" value={value(formatPercent(s?.maxUsedPercent), pending)} headerRight={s?.maxUsedPercentMountPath ?? undefined} />
        <MetricCard icon={icon(iconPie)} label="Max Used (GB)" value={value(formatGb(s?.maxUsedGb), pending)} headerRight={s?.maxUsedGbMountPath ?? undefined} />
      </div>
      <div className="flex gap-3">
        <MetricCard icon={icon(iconSize)} label="Total Size (GB)" value={value(formatGb(s?.totalSizeGb), pending)} />
        <MetricCard icon={icon(iconPie)} label="Total Used (GB)" value={value(formatGb(s?.totalUsedGb), pending)} />
        <MetricCard icon={icon(iconFree)} label="Total Free (GB)" value={value(formatGb(s?.totalFreeGb), pending)} />
        <MetricCard icon={icon(iconInode)} label="Max Inode Usage (%)" value={value(formatPercent(s?.maxInodeUsagePercent), pending)} />
      </div>
      <SectionCard title="File system 목록" headerRight={<StaleBadge status={mounts.status} />}>
        <div className="p-5">
          {mounts.status.isError && !mounts.status.hasData ? (
            <WidgetError status={mounts.status} fill />
          ) : (
            <div className="grid h-[604px]">
              <Table
                columns={columns}
                data={mounts.data?.items ?? []}
                totalCount={mounts.data?.totalElements ?? 0}
                getRowId={(row) => row.mountPath}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={mounts.status.isPending}
                emptyMessage="File system 정보가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}

/** 트리에서 FILE_SYSTEM 카테고리 하위 leaf 중 resourceId = mountPath 인 항목(해당 노드 하위) */
function findMountLeaf(treeItems: readonly ExplorerTreeItem[], nodeId: string, mountPath: string): string | null {
  const byId = new Map(treeItems.map((item) => [item.id, item]))
  const match = treeItems.find((item) => {
    if (item.resourceId !== mountPath || item.parentId === null) return false
    const parent = byId.get(item.parentId)
    if (parent?.type !== 'FILE_SYSTEM' || parent.parentId === null) return false
    return byId.get(parent.parentId)?.resourceId === nodeId
  })
  return match?.id ?? null
}

interface FileSystemOverviewProps {
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
  selection: CategorySelection | Extract<ExplorerSelection, { kind: 'vmCategory' }>
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

/**
 * File system 카테고리 화면 (Figma 10:45214) — 탭 [개요·모니터링].
 * RESOURCE-EXPLORER-API-UI-DIFF-021: 모니터링 API(`file-system/metrics/trend`)는 있으나 Figma 미정의 → 빈 상태(Q-8).
 */
export default function FileSystemOverview({ selection, tab, onChangeTab, treeItems, onSelectTreeId, autoRefresh, onChangeAutoRefresh, refreshTick }: FileSystemOverviewProps) {
  // RESOURCE-EXPLORER-UI-DESIGN-020·026: 물리 노드와 VM이 같은 화면을 쓴다 — 차이는 스코프뿐
  const scope = categoryScopeOf(selection)
  if (scope === null) return null
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          <OverviewTab scope={scope} nodeId={selection.kind === 'nodeCategory' ? selection.nodeId : null} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
        ) : (
          (
          // RESOURCE-EXPLORER-UI-DESIGN-009 · DIFF-033: FS 그룹 모니터링(마운트 합산 6종, 지표 세트 변경 가능 → 표 격리)
          <MonitoringTab
            mode={{ type: 'interval', scope, category: 'file-system' }}
            metrics={FS_TREND_METRICS}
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
