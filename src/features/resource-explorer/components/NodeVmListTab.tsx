import { useMemo, useState } from 'react'
import { SearchInput, Select, Table, type ColDef, type TableRow } from '@innogrid/ui'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { SORT_FIELDS, explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { useNodeVmsQuery } from '../hooks/useResourceExplorerQueries'
import { EMPTY_VALUE } from '../model/explorerFormat'
import type { NodeVmListItemViewModel } from '../types/explorer'
import GaugeCell from './GaugeCell'
import NodeStatusBadge from './NodeStatusBadge'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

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

/**
 * 노드 "가상머신" 탭 (RESOURCE-EXPLORER-UI-DESIGN-006 — Figma 미정의, MDC 노드 목록 10:44190 골격).
 * `node/{id}/vms?status&keyword&page&size&sort` — 검색 필드 선택은 이 API에 없어 keyword 단일 검색.
 * RESOURCE-EXPLORER-API-UI-DIFF-035: 응답 `diskUtilization` → 컬럼 "Disk"(File system과 혼용 금지).
 * 이름은 링크 없음 — vmId ↔ 트리 VM `resourceId` 대응이 계약에 없다(텍스트).
 */
export default function NodeVmListTab({ nodeId }: { nodeId: string }) {
  const listState = useListQueryState(SORT_FIELDS.nodeVms)
  const [statusOption, setStatusOption] = useState<StatusOption | null>(null)
  const [keyword, setKeyword] = useState('')
  const vms = useWidgetQuery(useNodeVmsQuery(nodeId, listState.list, true), explorerErrorMessage)

  const columns = useMemo<ColDef<NodeVmListItemViewModel>[]>(
    () => [
      { id: 'name', header: '이름', accessorFn: (row: NodeVmListItemViewModel) => row.name ?? EMPTY_VALUE },
      { id: 'alias', header: '별칭', accessorFn: (row: NodeVmListItemViewModel) => row.alias ?? EMPTY_VALUE, size: 140 },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: NodeVmListItemViewModel) => row.statusRaw ?? '',
        cell: ({ row }: { row: TableRow<NodeVmListItemViewModel> }) => <NodeStatusBadge status={row.original.status} raw={row.original.statusRaw} />,
        size: 130,
        meta: { enableTooltip: false },
      },
      {
        id: 'ip',
        header: 'IP 주소',
        accessorFn: (row: NodeVmListItemViewModel) => (row.ipAddresses.length === 0 ? EMPTY_VALUE : row.ipAddresses.join(', ')),
        size: 180,
        enableSorting: false,
      },
      {
        id: 'cpu',
        header: 'CPU utilization',
        accessorFn: (row: NodeVmListItemViewModel) => row.cpuPercent ?? -1,
        cell: ({ row }: { row: TableRow<NodeVmListItemViewModel> }) => <GaugeCell percent={row.original.cpuPercent} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'memory',
        header: 'Memory utilization',
        accessorFn: (row: NodeVmListItemViewModel) => row.memoryPercent ?? -1,
        cell: ({ row }: { row: TableRow<NodeVmListItemViewModel> }) => <GaugeCell percent={row.original.memoryPercent} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'disk',
        header: 'Disk utilization',
        accessorFn: (row: NodeVmListItemViewModel) => row.diskPercent ?? -1,
        cell: ({ row }: { row: TableRow<NodeVmListItemViewModel> }) => <GaugeCell percent={row.original.diskPercent} />,
        meta: { enableTooltip: false },
      },
    ],
    [],
  )

  const filterApplied = (listState.list.status ?? null) !== null || (listState.list.keyword ?? '') !== ''

  return (
    <div className="p-5">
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
            <SearchInput
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSearch={(next) => listState.applyFilter({ keyword: next })}
              placeholder="이름·별칭·IP 검색"
              customSize={{ width: 240 }}
            />
          </div>
          {vms.status.isError && !vms.status.hasData ? (
            <WidgetError status={vms.status} fill />
          ) : (
            <div className="grid h-[604px]">
              <Table
                columns={columns}
                data={vms.data?.items ?? []}
                totalCount={vms.data?.totalElements ?? 0}
                getRowId={(row) => row.vmId}
                sorting={listState.sorting}
                setSorting={listState.setSorting}
                pagination={listState.pagination}
                setPagination={listState.setPagination}
                isLoading={vms.status.isPending}
                emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '이 노드에서 실행 중인 가상머신이 없습니다.'}
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  )
}
