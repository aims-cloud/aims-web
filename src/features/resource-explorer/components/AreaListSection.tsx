import { useMemo, useState } from 'react'
import { SearchInput, Table, type ColDef, type TableRow } from '@innogrid/ui'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import type { useListQueryState } from '../hooks/useListQueryState'
import { EMPTY_VALUE, displayNumber } from '../model/explorerFormat'
import type { PagedResult, RoleAreaItemViewModel, RoleListItemViewModel } from '../types/explorer'
import SectionCard from './SectionCard'
import StatusStackBar from './StatusStackBar'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

/**
 * 역할 "자원 영역" 목록 / 전체 자원 "역할" 목록 (RESOURCE-EXPLORER-API-UI-DIFF-006·008).
 *
 * Figma 10:44313의 "배포영역" 섹션(노드 7컬럼) ↔ API `role/{roleName}/areas`(종류·이름·노드 수·노드 상태·가상머신 수·가상머신 상태) /
 * `root/roles`(이름·관리자·멤버 수·MDC 수·노드 수·노드 상태·가상머신 수·가상머신 상태) → 상태 컬럼은 스택바, 서버 keyword·sort·page.
 * 행 이름 클릭 → 트리 선택(대응 노드 없으면 텍스트).
 */
type AreaListProps =
  | {
      variant: 'areas'
      page: PagedResult<RoleAreaItemViewModel> | undefined
      resolveTreeId: (item: RoleAreaItemViewModel) => string | null
    }
  | {
      variant: 'roles'
      page: PagedResult<RoleListItemViewModel> | undefined
      resolveTreeId: (item: RoleListItemViewModel) => string | null
    }

type Props = AreaListProps & {
  title: string
  status: WidgetStatus
  listState: ReturnType<typeof useListQueryState>
  onSelectTreeId: (treeId: string) => void
}

const KIND_LABELS: Record<string, string> = { MDC: 'MDC', NAMESPACE: 'Namespace' }

export default function AreaListSection(props: Props) {
  const { title, status, listState, onSelectTreeId } = props
  const { list, sorting, setSorting, pagination, setPagination, applyFilter } = listState
  const [keyword, setKeyword] = useState('')

  const nameCell = (name: string | null, treeId: string | null) =>
    treeId === null ? (
      <span className="truncate">{name ?? EMPTY_VALUE}</span>
    ) : (
      <button type="button" className="cursor-pointer truncate text-status-positive" onClick={() => onSelectTreeId(treeId)}>
        {name ?? EMPTY_VALUE}
      </button>
    )

  const areaColumns = useMemo<ColDef<RoleAreaItemViewModel>[]>(
    () => [
      {
        id: 'kind',
        header: '종류',
        accessorFn: (row: RoleAreaItemViewModel) => (row.kind === null ? EMPTY_VALUE : KIND_LABELS[row.kind] ?? row.kind),
        size: 120,
      },
      {
        id: 'name',
        header: '이름',
        accessorFn: (row: RoleAreaItemViewModel) => row.name ?? EMPTY_VALUE,
        cell: ({ row }: { row: TableRow<RoleAreaItemViewModel> }) =>
          props.variant === 'areas' ? nameCell(row.original.name, props.resolveTreeId(row.original)) : null,
      },
      { id: 'nodeCount', header: '노드 수', accessorFn: (row: RoleAreaItemViewModel) => displayNumber(row.nodeCount), size: 100 },
      {
        id: 'nodeStatus',
        header: '노드 상태',
        accessorFn: (row: RoleAreaItemViewModel) => row.nodeStatus?.total ?? -1,
        cell: ({ row }: { row: TableRow<RoleAreaItemViewModel> }) => <StatusStackBar summary={row.original.nodeStatus} />,
        enableSorting: false,
        meta: { enableTooltip: false },
      },
      { id: 'vmCount', header: '가상머신 수', accessorFn: (row: RoleAreaItemViewModel) => displayNumber(row.vmCount), size: 110 },
      {
        id: 'vmStatus',
        header: '가상머신 상태',
        accessorFn: (row: RoleAreaItemViewModel) => row.vmStatus?.total ?? -1,
        cell: ({ row }: { row: TableRow<RoleAreaItemViewModel> }) => <StatusStackBar summary={row.original.vmStatus} />,
        enableSorting: false,
        meta: { enableTooltip: false },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- props.variant·resolveTreeId는 렌더마다 동일 참조를 기대하지 않아도 되는 표시 전용 콜백
    [props.variant, onSelectTreeId],
  )

  const roleColumns = useMemo<ColDef<RoleListItemViewModel>[]>(
    () => [
      {
        id: 'name',
        header: '이름',
        accessorFn: (row: RoleListItemViewModel) => row.name ?? row.roleName,
        cell: ({ row }: { row: TableRow<RoleListItemViewModel> }) =>
          props.variant === 'roles' ? nameCell(row.original.name ?? row.original.roleName, props.resolveTreeId(row.original)) : null,
      },
      { id: 'managerName', header: '관리자', accessorFn: (row: RoleListItemViewModel) => row.managerName ?? EMPTY_VALUE, enableSorting: false },
      { id: 'memberCount', header: '멤버 수', accessorFn: (row: RoleListItemViewModel) => displayNumber(row.memberCount), size: 100, enableSorting: false },
      { id: 'mdcCount', header: 'MDC 수', accessorFn: (row: RoleListItemViewModel) => displayNumber(row.mdcCount), size: 100, enableSorting: false },
      { id: 'nodeCount', header: '노드 수', accessorFn: (row: RoleListItemViewModel) => displayNumber(row.nodeCount), size: 100, enableSorting: false },
      {
        id: 'nodeStatus',
        header: '노드 상태',
        accessorFn: (row: RoleListItemViewModel) => row.nodeStatus?.total ?? -1,
        cell: ({ row }: { row: TableRow<RoleListItemViewModel> }) => <StatusStackBar summary={row.original.nodeStatus} />,
        enableSorting: false,
        meta: { enableTooltip: false },
      },
      { id: 'vmCount', header: '가상머신 수', accessorFn: (row: RoleListItemViewModel) => displayNumber(row.vmCount), size: 110, enableSorting: false },
      {
        id: 'vmStatus',
        header: '가상머신 상태',
        accessorFn: (row: RoleListItemViewModel) => row.vmStatus?.total ?? -1,
        cell: ({ row }: { row: TableRow<RoleListItemViewModel> }) => <StatusStackBar summary={row.original.vmStatus} />,
        enableSorting: false,
        meta: { enableTooltip: false },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.variant, onSelectTreeId],
  )

  const filterApplied = (list.keyword ?? '') !== ''
  const emptyMessage = filterApplied ? '검색 결과가 없습니다.' : props.variant === 'areas' ? '자원 영역이 없습니다.' : '역할이 없습니다.'

  return (
    <SectionCard title={title} headerRight={<StaleBadge status={status} />}>
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-1.5">
          <SearchInput
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onSearch={(next) => applyFilter({ keyword: next })}
            placeholder="이름으로 검색"
            customSize={{ width: 240 }}
          />
        </div>
        {status.isError && !status.hasData ? (
          <WidgetError status={status} fill />
        ) : (
          <div className="grid h-[520px]">
            {props.variant === 'areas' ? (
              <Table
                columns={areaColumns}
                data={props.page?.items ?? []}
                totalCount={props.page?.totalElements ?? 0}
                getRowId={(row) => row.areaId}
                sorting={sorting}
                setSorting={setSorting}
                pagination={pagination}
                setPagination={setPagination}
                isLoading={status.isPending}
                emptyMessage={emptyMessage}
              />
            ) : (
              <Table
                columns={roleColumns}
                data={props.page?.items ?? []}
                totalCount={props.page?.totalElements ?? 0}
                getRowId={(row) => row.roleName}
                sorting={sorting}
                setSorting={setSorting}
                pagination={pagination}
                setPagination={setPagination}
                isLoading={status.isPending}
                emptyMessage={emptyMessage}
              />
            )}
          </div>
        )}
      </div>
    </SectionCard>
  )
}
