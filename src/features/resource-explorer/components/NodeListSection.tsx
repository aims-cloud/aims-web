import { useMemo, useState } from 'react'
import { SearchInput, Select, Table, type ColDef, type TableRow } from '@innogrid/ui'
import type { WidgetStatus } from '../../../shared/model/widgetStatus'
import { SORT_FIELDS } from '../api/resourceExplorerQueries'
import { useListQueryState } from '../hooks/useListQueryState'
import { EMPTY_VALUE } from '../model/explorerFormat'
import type { ListQuery } from '../api/resourceExplorerApi'
import type { NodeSummaryViewModel, PagedResult } from '../types/explorer'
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

interface SearchColumnOption {
  value: 'NAME' | 'ALIAS' | 'IP'
  label: string
}

/** RESOURCE-EXPLORER-API-UI-DIFF-012: 검색 컬럼 = API `searchField` enum(NAME|ALIAS|IP) */
const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'NAME', label: '이름' },
  { value: 'ALIAS', label: '별칭' },
  { value: 'IP', label: 'IP 주소' },
]

/** 목록 조회를 소유하는 상위에 조건을 넘기는 렌더 prop */
export interface NodeListRenderProps {
  list: ListQuery
}

interface NodeListSectionProps {
  title: string
  /** 현재 조건의 서버 응답 */
  page: PagedResult<NodeSummaryViewModel> | undefined
  status: WidgetStatus
  /** 조회 조건 상태(useListQueryState) — 상위 훅이 같은 list로 조회한다 */
  listState: ReturnType<typeof useListQueryState>
  /** 이름 링크 → 트리 선택. null 반환 시 링크 대신 텍스트(트리에 대응 노드 없음) */
  resolveTreeId: (node: NodeSummaryViewModel) => string | null
  onSelectTreeId: (treeId: string) => void
}

/**
 * 노드 목록 섹션 (Figma 10:44190~44312) — US2 노드 그룹·(009) 가상머신 그룹 공용.
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-012: 클라이언트 AND 필터·정렬·페이지 ↔ 서버 `status·searchField·keyword·page/size/sort` →
 *   조건 변경마다 서버 요청, 총건수 = `totalElements`, IP = 배열 join, 사용률 % + 바만, null → "-".
 * FR-032: 현재 페이지로 카드·합계를 계산하지 않는다.
 */
export default function NodeListSection({ title, page, status, listState, resolveTreeId, onSelectTreeId }: NodeListSectionProps) {
  const { list, sorting, setSorting, pagination, setPagination, applyFilter } = listState
  const [statusOption, setStatusOption] = useState<StatusOption | null>(null)
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)
  const [keyword, setKeyword] = useState('')

  const columns = useMemo<ColDef<NodeSummaryViewModel>[]>(
    () => [
      {
        id: 'name',
        header: '이름',
        accessorFn: (row: NodeSummaryViewModel) => row.name ?? EMPTY_VALUE,
        // 링크 스타일 텍스트 셀 — 텍스트 링크형 컴포넌트 부재(004~007 기확인). 클릭은 트리 선택 전환(FR-013).
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => {
          const node: NodeSummaryViewModel = row.original
          const treeId = resolveTreeId(node)
          if (treeId === null) return <span className="truncate">{node.name ?? EMPTY_VALUE}</span>
          return (
            <button type="button" className="cursor-pointer truncate text-status-positive" onClick={() => onSelectTreeId(treeId)}>
              {node.name ?? EMPTY_VALUE}
            </button>
          )
        },
      },
      { id: 'alias', header: '별칭', accessorFn: (row: NodeSummaryViewModel) => row.alias ?? EMPTY_VALUE, size: 140 },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: NodeSummaryViewModel) => row.statusRaw ?? '',
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => (
          <NodeStatusBadge status={row.original.status} raw={row.original.statusRaw} />
        ),
        size: 140,
        meta: { enableTooltip: false },
      },
      {
        id: 'ip',
        header: 'IP 주소',
        accessorFn: (row: NodeSummaryViewModel) => (row.ipAddresses.length === 0 ? EMPTY_VALUE : row.ipAddresses.join(', ')),
        size: 180,
        enableSorting: false,
      },
      {
        id: 'cpu',
        header: 'CPU utilization',
        accessorFn: (row: NodeSummaryViewModel) => row.cpuPercent ?? -1,
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => <GaugeCell percent={row.original.cpuPercent} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'memory',
        header: 'Memory utilization',
        accessorFn: (row: NodeSummaryViewModel) => row.memoryPercent ?? -1,
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => <GaugeCell percent={row.original.memoryPercent} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'fileSystem',
        header: 'File system utilization',
        accessorFn: (row: NodeSummaryViewModel) => row.fileSystemPercent ?? -1,
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => <GaugeCell percent={row.original.fileSystemPercent} />,
        meta: { enableTooltip: false },
      },
    ],
    [resolveTreeId, onSelectTreeId],
  )

  const filterApplied = (list.status ?? null) !== null || (list.keyword ?? '') !== ''

  return (
    <SectionCard title={title} headerRight={<StaleBadge status={status} />}>
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <Select
            label="상태"
            options={STATUS_OPTIONS}
            value={statusOption}
            onChange={(next) => {
              setStatusOption(next)
              applyFilter({ status: next === null || next.value === 'all' ? null : next.value })
            }}
            placeholder="선택해주세요."
            customSize={{ width: 160 }}
          />
          <div className="h-7 w-px bg-gray-50" />
          <div className="flex items-center gap-1.5">
            <Select
              options={SEARCH_COLUMN_OPTIONS}
              value={columnOption}
              onChange={(next) => setColumnOption(next)}
              placeholder="선택해주세요."
              customSize={{ width: 120 }}
            />
            <SearchInput
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSearch={(next) => applyFilter({ keyword: next, searchField: columnOption?.value ?? null })}
              placeholder="검색어를 입력해주세요."
              customSize={{ width: 240 }}
            />
          </div>
        </div>
        {status.isError && !status.hasData ? (
          <WidgetError status={status} fill />
        ) : (
          // 우측 콘텐츠는 세로 스크롤 영역 — 가상 스크롤 Table이 요구하는 확정 높이를 고정값으로 준다(005 검증 제약).
          <div className="grid h-[604px]">
            <Table
              columns={columns}
              data={page?.items ?? []}
              totalCount={page?.totalElements ?? 0}
              getRowId={(row) => row.id}
              sorting={sorting}
              setSorting={setSorting}
              pagination={pagination}
              setPagination={setPagination}
              isLoading={status.isPending}
              emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '노드가 없습니다.'}
            />
          </div>
        )}
      </div>
    </SectionCard>
  )
}

export { SORT_FIELDS }
