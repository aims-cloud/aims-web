import { useMemo } from 'react'
import { Badge, SearchInput, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, groupRootErrorMessage, isRoleOutOfScopeError } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useVmRootNamespacesQuery, useVmRootSummaryQuery, useVmRootVmStatusQuery } from '../hooks/useResourceExplorerQueries'
import { findTreeIdByResource } from '../model/explorerSelection'
import { displayNumber } from '../model/explorerFormat'
import type { ExplorerTreeItem, VmRootNamespaceViewModel } from '../types/explorer'
import iconNamespace from '../assets/tree-vm-group.svg'
import iconInfra from '../assets/card-zone.svg'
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

/**
 * Tumblebug 부분 실패 경고 — RESOURCE-EXPLORER-API-UI-DIFF-058 / RESOURCE-EXPLORER-UI-DESIGN-029.
 *
 * 계약 설명: "이번 갱신에서 Tumblebug 조회가 하나라도 실패해 **이전 값이 섞여 있음**".
 * 요청 자체는 성공했으므로 **오류 상태로 바꾸거나 값을 숨기거나 재시도 버튼을 붙이지 않는다** — 신선도 경고일 뿐이다.
 */
export function TumblebugStaleNotice() {
  return (
    <div className="flex items-center gap-2">
      <Badge color="warning">일부 최신 아님</Badge>
      <span className="text-[13px] text-gray-600">일부 Tumblebug 조회가 실패해 이전 값이 섞여 있을 수 있습니다.</span>
    </div>
  )
}

interface VmRootOverviewProps {
  roleName: string
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

/**
 * 가상머신 그룹(VM_ROOT) 화면 — RESOURCE-EXPLORER-API-UI-DIFF-057 / RESOURCE-EXPLORER-UI-DESIGN-028.
 *
 * ~~DESIGN-012~~ 폐지. **Namespace의 부모** 계층이며 Tumblebug `NodeGroup`(Infra 하위)과는 3단계 떨어진 별개 개념이다.
 * 물리 노드 그룹과 카드 수·컬럼이 달라 공용 컴포넌트로 합치지 않고, 공통 부품(`MetricCard`·`StatusDonutCard`·
 * `StatusStackBar`·`Table`)만 공유한다.
 */
export default function VmRootOverview({ roleName, treeItems, onSelectTreeId }: VmRootOverviewProps) {
  const listState = useListQueryState(SORT_FIELDS.vmRootNamespaces)
  const summaryQuery = useVmRootSummaryQuery(roleName, true)
  const summary = useWidgetQuery(summaryQuery, groupRootErrorMessage)
  const vmStatus = useWidgetQuery(useVmRootVmStatusQuery(roleName, true), groupRootErrorMessage)
  const namespaces = useWidgetQuery(useVmRootNamespacesQuery(roleName, listState.list, true), groupRootErrorMessage)
  const pending = summary.status.isPending
  const s = summary.data

  const columns = useMemo<ColDef<VmRootNamespaceViewModel>[]>(
    () => [
      {
        id: 'name',
        header: 'Namespace',
        accessorFn: (row: VmRootNamespaceViewModel) => row.name,
        cell: ({ row }: { row: TableRow<VmRootNamespaceViewModel> }) => {
          // 트리 NAMESPACE는 `nsId` 필드로 매칭한다(DIFF-048로 필드가 생겼다)
          const match = treeItems.find((item) => item.type === 'NAMESPACE' && item.nsId === row.original.nsId)
          const treeId = match?.id ?? findTreeIdByResource(treeItems, 'NAMESPACE', row.original.nsId)
          const label = (
            <span className="flex items-center gap-1.5">
              {row.original.name}
              {row.original.tumblebugUnavailable && <Badge color="warning">일부 최신 아님</Badge>}
            </span>
          )
          if (treeId === null) return label
          return (
            <button type="button" className="cursor-pointer text-primary hover:underline" onClick={() => onSelectTreeId(treeId)}>
              {label}
            </button>
          )
        },
      },
      { id: 'nsId', header: 'nsId', accessorFn: (row: VmRootNamespaceViewModel) => row.nsId, size: 180 },
      { id: 'infraCount', header: 'Infra 수', accessorFn: (row: VmRootNamespaceViewModel) => displayNumber(row.infraCount), size: 110 },
      { id: 'vmCount', header: '가상머신 수', accessorFn: (row: VmRootNamespaceViewModel) => displayNumber(row.vmCount), size: 120 },
      {
        id: 'vmStatus',
        header: '가상머신 상태',
        accessorFn: (row: VmRootNamespaceViewModel) => row.vmStatus.total ?? 0,
        cell: ({ row }: { row: TableRow<VmRootNamespaceViewModel> }) => <StatusStackBar summary={row.original.vmStatus} />,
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
      {s?.tumblebugUnavailable === true && <TumblebugStaleNotice />}
      <CardRow>
        <MetricCard icon={cardIcon(iconNamespace)} label="Namespace 수" value={cardValue(displayNumber(s?.namespaceCount), pending)} />
        <MetricCard icon={cardIcon(iconInfra)} label="Infra 수" value={cardValue(displayNumber(s?.infraCount), pending)} />
        <MetricCard icon={cardIcon(iconVm)} label="가상머신 수" value={cardValue(displayNumber(s?.vmCount), pending)} caption="Tumblebug VM" />
      </CardRow>
      <CardRow>
        <MetricCard icon={cardIcon(iconRunning)} label="Running" value={cardValue(displayNumber(s?.runningCount), pending)} />
        <MetricCard icon={cardIcon(iconPending)} label="Pending" value={cardValue(displayNumber(s?.pendingCount), pending)} />
        <MetricCard icon={cardIcon(iconStop)} label="Stop" value={cardValue(displayNumber(s?.stopCount), pending)} />
        <MetricCard icon={cardIcon(iconError)} label="Error" value={cardValue(displayNumber(s?.errorCount), pending)} />
      </CardRow>
      <div className="flex gap-3">
        {/* 총계 정의를 부제로 밝혀 물리 노드 그룹의 "가상자원 수"와 혼동하지 않게 한다(research D-72) */}
        <StatusDonutCard title="가상머신 상태" caption="총계 = Tumblebug VM 수" distribution={vmStatus.data} status={vmStatus.status} />
      </div>
      <SectionCard title="Namespace 목록" headerRight={<StaleBadge status={namespaces.status} />}>
        <div className="flex flex-col gap-4 p-4">
          {/* 계약: keyword는 이름·nsId 양쪽을 검색한다 */}
          <SearchInput
            value={listState.list.keyword ?? ''}
            onChange={() => undefined}
            onSearch={(next) => listState.applyFilter({ keyword: next })}
            placeholder="이름 또는 nsId로 검색"
            customSize={{ width: 260 }}
          />
          {namespaces.status.isError && !namespaces.status.hasData ? (
            <WidgetError status={namespaces.status} fill />
          ) : (
            <div className="grid h-[520px]">
              <Table
                columns={columns}
                data={namespaces.data?.items ?? []}
                totalCount={namespaces.data?.totalElements ?? 0}
                getRowId={(row) => row.id}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={namespaces.status.isPending}
                emptyMessage="Namespace가 없습니다."
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
