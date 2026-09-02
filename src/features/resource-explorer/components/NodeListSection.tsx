import { useMemo, useState } from 'react'
import {
  SearchInput,
  Select,
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type TableRow,
} from '@innogrid/ui'
import type { NodeSearchColumn, NodeStatus, NodeSummaryViewModel } from '../types/explorer'
import { matchesNodeSearch } from '../model/listFilters'
import GaugeCell from './GaugeCell'
import NodeStatusBadge from './NodeStatusBadge'
import SectionCard from './SectionCard'

interface StatusOption {
  value: 'all' | NodeStatus
  label: string
}

const STATUS_OPTIONS: StatusOption[] = [
  { value: 'all', label: '전체' },
  { value: 'running', label: 'Running' },
  { value: 'stop', label: 'Stop' },
  { value: 'error', label: 'Error' },
]

interface SearchColumnOption {
  value: 'all' | Exclude<NodeSearchColumn, null>
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'name', label: '이름' },
  { value: 'ip', label: 'IP 주소' },
]

interface NodeListSectionProps {
  title: string
  nodes: NodeSummaryViewModel[]
  onSelectNode: (id: string) => void
}

/**
 * 노드 목록 섹션 (Figma 10:44190~44312) — US2 노드 그룹·US8 역할 "배포영역" 공용.
 * 상태 필터+컬럼 검색은 AND로 사전 필터링한다(FR-013, research R-04).
 * 이름 링크 클릭은 트리 선택 전환(라우팅 아님)이다.
 */
export default function NodeListSection({ title, nodes, onSelectNode }: NodeListSectionProps) {
  const [statusOption, setStatusOption] = useState<StatusOption | null>(null)
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')

  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const statusFilter = statusOption === null || statusOption.value === 'all' ? null : statusOption.value
  const searchColumn: NodeSearchColumn =
    columnOption === null || columnOption.value === 'all' ? null : columnOption.value

  const filtered = nodes.filter(
    (node) =>
      (statusFilter === null || node.status === statusFilter) &&
      matchesNodeSearch(node, appliedKeyword, searchColumn),
  )
  const filterApplied = statusFilter !== null || appliedKeyword !== ''

  const columns = useMemo<ColDef<NodeSummaryViewModel>[]>(
    () => [
      {
        id: 'name',
        header: '이름',
        accessorKey: 'name',
        // 링크 스타일 텍스트 셀 — 텍스트 링크형 컴포넌트 부재(004~007 기확인).
        // 클릭은 트리 선택 전환이다(FR-013).
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => {
          const node: NodeSummaryViewModel = row.original
          return (
            <button
              type="button"
              className="cursor-pointer truncate text-status-positive"
              onClick={() => onSelectNode(node.id)}
            >
              {node.name}
            </button>
          )
        },
      },
      {
        id: 'alias',
        header: '별칭',
        accessorFn: (row: NodeSummaryViewModel) => row.alias ?? '-',
        size: 140,
      },
      {
        id: 'status',
        header: '상태',
        accessorFn: (row: NodeSummaryViewModel) => row.status,
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => {
          const node: NodeSummaryViewModel = row.original
          return <NodeStatusBadge status={node.status} />
        },
        size: 140,
        meta: { enableTooltip: false },
      },
      { id: 'ip', header: 'IP 주소', accessorKey: 'ip', size: 150 },
      {
        id: 'cpu',
        header: 'CPU utilization',
        accessorFn: (row: NodeSummaryViewModel) => row.cpuPercent ?? -1,
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => {
          const node: NodeSummaryViewModel = row.original
          return node.cpuPercent === null ? '-' : <GaugeCell percent={node.cpuPercent} />
        },
        meta: { enableTooltip: false },
      },
      {
        id: 'memory',
        header: 'Memory utilization',
        accessorFn: (row: NodeSummaryViewModel) => row.memory?.percent ?? -1,
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => {
          const node: NodeSummaryViewModel = row.original
          return node.memory === null ? (
            '-'
          ) : (
            <GaugeCell
              percent={node.memory.percent}
              detail={`${node.memory.usedCount} / ${node.memory.totalCount}`}
            />
          )
        },
        meta: { enableTooltip: false },
      },
      {
        id: 'fileSystem',
        header: 'File system utilization',
        accessorFn: (row: NodeSummaryViewModel) => row.fileSystem?.percent ?? -1,
        cell: ({ row }: { row: TableRow<NodeSummaryViewModel> }) => {
          const node: NodeSummaryViewModel = row.original
          return node.fileSystem === null ? (
            '-'
          ) : (
            <GaugeCell
              percent={node.fileSystem.percent}
              detail={`${node.fileSystem.usedCount} / ${node.fileSystem.totalCount}`}
            />
          )
        },
        meta: { enableTooltip: false },
      },
    ],
    [onSelectNode],
  )

  return (
    <SectionCard title={title}>
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <Select
            label="상태"
            options={STATUS_OPTIONS}
            value={statusOption}
            onChange={(next) => setStatusOption(next)}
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
              onSearch={setAppliedKeyword}
              placeholder="검색어를 입력해주세요."
              customSize={{ width: 240 }}
            />
          </div>
        </div>
        {/* 우측 콘텐츠는 세로 스크롤 영역 — 가상 스크롤 Table이 요구하는
            확정 높이를 고정값으로 준다(005 검증 제약). */}
        <div className="grid h-[604px]">
          <Table
            columns={columns}
            data={filtered}
            totalCount={filtered.length}
            getRowId={(row) => row.id}
            sorting={sorting}
            setSorting={setSorting}
            useClientPagination
            pagination={pagination}
            setPagination={setPagination}
            emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '노드가 없습니다.'}
          />
        </div>
      </div>
    </SectionCard>
  )
}
