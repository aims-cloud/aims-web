import { useMemo } from 'react'
import { SearchInput, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, groupRootErrorMessage, isRoleOutOfScopeError } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { usePhysicalRootMdcsQuery, usePhysicalRootNodeStatusQuery, usePhysicalRootSummaryQuery } from '../hooks/useResourceExplorerQueries'
import { findTreeIdByResource } from '../model/explorerSelection'
import { displayNumber } from '../model/explorerFormat'
import type { ExplorerTreeItem, PhysicalRootMdcViewModel } from '../types/explorer'
import iconMdc from '../assets/tree-node-group.svg'
import iconNode from '../assets/card-node-count.svg'
import iconVm from '../assets/card-vm.svg'
import iconRunning from '../assets/card-running.svg'
import iconPending from '../assets/card-pending.svg'
import iconStop from '../assets/card-stop.svg'
import iconError from '../assets/card-error.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import StatusDonutCard from './StatusDonutCard'
import StatusStackBar from './StatusStackBar'
import { CardRow } from './CategoryPrimitives'
import { cardIcon, cardValue } from './categoryCardParts'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

interface PhysicalRootOverviewProps {
  roleName: string
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

/**
 * 물리 노드 그룹(PHYSICAL_ROOT) 화면 — RESOURCE-EXPLORER-API-UI-DIFF-056 / RESOURCE-EXPLORER-UI-DESIGN-027.
 *
 * ~~DESIGN-012("전용 API 없음 → 역할 자원 영역 목록 재표시")~~ 폐지. 2026-09-17 계약에 전용 3종이 신설됐다.
 *
 * **계층 주의**: 이 화면은 MDC의 **부모**다. 기존 문서·Figma의 "노드 그룹"은 MDC를 뜻하며(`NodeGroupOverview`),
 *   Tumblebug `NodeGroup`(`NodeGroupVmOverview`)과도 다른 개념이다 — 셋을 섞지 않는다(api-ui-differences §K-5).
 *
 * 화면 구성은 Figma 정의가 없어 기존 역할 화면 패턴(KPI 카드 + 상태 카드 + 도넛 + 목록)을 이식했다.
 * 상태 컬럼은 계약 설명대로 스택바이며 기존 `StatusStackBar`를 재사용한다(자원이 없으면 0/0/0/0).
 */
export default function PhysicalRootOverview({ roleName, treeItems, onSelectTreeId }: PhysicalRootOverviewProps) {
  const listState = useListQueryState(SORT_FIELDS.physicalRootMdcs)
  const summaryQuery = usePhysicalRootSummaryQuery(roleName, true)
  const summary = useWidgetQuery(summaryQuery, groupRootErrorMessage)
  const nodeStatus = useWidgetQuery(usePhysicalRootNodeStatusQuery(roleName, true), groupRootErrorMessage)
  const mdcs = useWidgetQuery(usePhysicalRootMdcsQuery(roleName, listState.list, true), groupRootErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  const columns = useMemo<ColDef<PhysicalRootMdcViewModel>[]>(
    () => [
      {
        id: 'name',
        header: 'MDC',
        accessorFn: (row: PhysicalRootMdcViewModel) => row.name,
        cell: ({ row }: { row: TableRow<PhysicalRootMdcViewModel> }) => {
          // 이름 클릭 → 트리 MDC 노드 선택. 매칭 실패 시 링크 대신 텍스트(DIFF-012 규칙)
          const treeId = findTreeIdByResource(treeItems, 'MDC', row.original.mdcId)
          if (treeId === null) return <span>{row.original.name}</span>
          return (
            <button type="button" className="cursor-pointer text-primary hover:underline" onClick={() => onSelectTreeId(treeId)}>
              {row.original.name}
            </button>
          )
        },
      },
      { id: 'nodeCount', header: '노드 수', accessorFn: (row: PhysicalRootMdcViewModel) => displayNumber(row.nodeCount), size: 100 },
      {
        id: 'nodeStatus',
        header: '노드 상태',
        accessorFn: (row: PhysicalRootMdcViewModel) => row.nodeStatus.total ?? 0,
        cell: ({ row }: { row: TableRow<PhysicalRootMdcViewModel> }) => <StatusStackBar summary={row.original.nodeStatus} />,
        size: 200,
        meta: { enableTooltip: false },
      },
      // 계약: 호스트 위 **1세부 가상자원** 수 — Tumblebug VM과 모수가 다르므로 "가상자원"으로 부른다(research D-72)
      { id: 'vmCount', header: '가상자원 수', accessorFn: (row: PhysicalRootMdcViewModel) => displayNumber(row.vmCount), size: 120 },
      {
        id: 'vmStatus',
        header: '가상자원 상태',
        accessorFn: (row: PhysicalRootMdcViewModel) => row.vmStatus.total ?? 0,
        cell: ({ row }: { row: TableRow<PhysicalRootMdcViewModel> }) => <StatusStackBar summary={row.original.vmStatus} />,
        size: 200,
        meta: { enableTooltip: false },
      },
    ],
    [treeItems, onSelectTreeId],
  )

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      {/* RESOURCE-EXPLORER-API-UI-DIFF-059 / FR-075: 404는 "권한 없음"이 아니라 **역할 범위 밖**으로 표시하고 재시도 버튼을 붙이지 않는다 */}
      <WidgetError status={summary.status} retryable={!isRoleOutOfScopeError(summaryQuery.error)} />
      <CardRow>
        <MetricCard icon={cardIcon(iconMdc)} label="MDC 수" value={cardValue(displayNumber(s?.mdcCount), pending)} />
        <MetricCard icon={cardIcon(iconNode)} label="물리 호스트 수" value={cardValue(displayNumber(s?.nodeCount), pending)} />
        <MetricCard icon={cardIcon(iconVm)} label="가상자원 수" value={cardValue(displayNumber(s?.vmCount), pending)} caption="호스트 위 1세부 가상자원" />
      </CardRow>
      <CardRow>
        <MetricCard icon={cardIcon(iconRunning)} label="Running" value={cardValue(displayNumber(s?.runningCount), pending)} />
        <MetricCard icon={cardIcon(iconPending)} label="Pending" value={cardValue(displayNumber(s?.pendingCount), pending)} />
        <MetricCard icon={cardIcon(iconStop)} label="Stop" value={cardValue(displayNumber(s?.stopCount), pending)} />
        <MetricCard icon={cardIcon(iconError)} label="Error" value={cardValue(displayNumber(s?.errorCount), pending)} />
      </CardRow>
      <div className="flex gap-3">
        <StatusDonutCard title="노드 상태" caption="총계 = 물리 호스트 수" distribution={nodeStatus.data} status={nodeStatus.status} />
      </div>
      <SectionCard title="MDC 목록" headerRight={<StaleBadge status={mdcs.status} />}>
        <div className="flex flex-col gap-4 p-4">
          <SearchInput
            value={listState.list.keyword ?? ''}
            onChange={() => undefined}
            onSearch={(next) => listState.applyFilter({ keyword: next })}
            placeholder="이름으로 검색"
            customSize={{ width: 240 }}
          />
          {mdcs.status.isError && !mdcs.status.hasData ? (
            <WidgetError status={mdcs.status} fill />
          ) : (
            <div className="grid h-[520px]">
              <Table
                columns={columns}
                data={mdcs.data?.items ?? []}
                totalCount={mdcs.data?.totalElements ?? 0}
                getRowId={(row) => row.id}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={mdcs.status.isPending}
                emptyMessage="MDC가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
