import { useMemo, useState } from 'react'
import {
  Button,
  CellCheckbox,
  HeaderCheckbox,
  IconButton,
  SearchInput,
  Select,
  Table,
  useTablePagination,
  useTableSelection,
  useTableSort,
  type ColDef,
  type HeaderCheckboxProps,
  type TableRow,
} from '@innogrid/ui'
import type { AlarmPolicySearchColumn, AlarmPolicyViewModel } from '../types/explorer'
import { matchesAlarmPolicySearch } from '../model/listFilters'
import AlarmLevelBadge from './AlarmLevelBadge'
import PolicyTargetModal from './PolicyTargetModal'

interface SearchColumnOption {
  value: 'all' | Exclude<AlarmPolicySearchColumn, null>
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'name', label: '정책명' },
  { value: 'creator', label: '생성자' },
]

interface AlarmPolicyTabProps {
  policies: AlarmPolicyViewModel[]
}

/**
 * 알람 정책 서브탭 (Figma 10:46335).
 * 생성·편집·복제·삭제 버튼은 표시만 한다(FR-027 — 결과 UI Figma 미정의).
 * 대상 자원 수 링크 → 대상 자원 모달(spec Q1).
 */
export default function AlarmPolicyTab({ policies }: AlarmPolicyTabProps) {
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [targetPolicy, setTargetPolicy] = useState<AlarmPolicyViewModel | null>(null)

  const { rowSelection, setRowSelection } = useTableSelection()
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const searchColumn: AlarmPolicySearchColumn =
    columnOption === null || columnOption.value === 'all' ? null : columnOption.value
  const filtered = policies.filter((policy) =>
    matchesAlarmPolicySearch(policy, appliedKeyword, searchColumn),
  )

  const columns = useMemo<ColDef<AlarmPolicyViewModel>[]>(
    () => [
      {
        id: 'select',
        size: 45,
        header: ({ table }: HeaderCheckboxProps<AlarmPolicyViewModel>) => (
          <HeaderCheckbox table={table} />
        ),
        cell: ({ row }: { row: TableRow<AlarmPolicyViewModel> }) => <CellCheckbox row={row} />,
        meta: { enableTooltip: false },
      },
      {
        id: 'name',
        header: '정책명',
        accessorKey: 'name',
        // 링크 시각만 재현 — 목적지 미정의(FR-026 준용)
        cell: ({ row }: { row: TableRow<AlarmPolicyViewModel> }) => {
          const policy: AlarmPolicyViewModel = row.original
          return <span className="truncate text-status-positive">{policy.name}</span>
        },
      },
      {
        id: 'targetCount',
        header: '대상 자원 수',
        accessorFn: (row: AlarmPolicyViewModel) => row.targets.length,
        // 클릭 → 대상 자원 모달(spec Clarifications Q1)
        cell: ({ row }: { row: TableRow<AlarmPolicyViewModel> }) => {
          const policy: AlarmPolicyViewModel = row.original
          return (
            <button
              type="button"
              className="cursor-pointer text-status-positive"
              onClick={() => setTargetPolicy(policy)}
            >
              {policy.targets.length}
            </button>
          )
        },
        size: 120,
        meta: { enableTooltip: false },
      },
      { id: 'criterion', header: '기준', accessorKey: 'criterion' },
      {
        id: 'level',
        header: '알람 레벨',
        accessorFn: (row: AlarmPolicyViewModel) => row.level,
        cell: ({ row }: { row: TableRow<AlarmPolicyViewModel> }) => {
          const policy: AlarmPolicyViewModel = row.original
          return <AlarmLevelBadge level={policy.level} />
        },
        size: 110,
        meta: { enableTooltip: false },
      },
      { id: 'creator', header: '생성자', accessorKey: 'creator' },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt' },
    ],
    [],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* 작업 버튼 4종 — 표시만(FR-027, Figma 결과 UI 미정의) */}
          <div className="flex items-center gap-1.5">
            <Button color="primary" onClick={() => {}}>
              생성
            </Button>
            <Button color="secondary" onClick={() => {}}>
              편집
            </Button>
            <Button color="secondary" onClick={() => {}}>
              복제
            </Button>
            <Button color="secondary" onClick={() => {}}>
              삭제
            </Button>
          </div>
          <div className="flex items-center gap-1.5">
            <Select
              options={SEARCH_COLUMN_OPTIONS}
              value={columnOption}
              onChange={(next) => setColumnOption(next)}
              placeholder="선택해주세요."
              customSize={{ width: 140 }}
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
        <IconButton icon="refresh" tooltip="새로고침" onClick={() => {}} />
      </div>
      <div className="grid h-[520px]">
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
          rowSelection={rowSelection}
          setRowSelection={setRowSelection}
          emptyMessage={appliedKeyword !== '' ? '검색 결과가 없습니다.' : '알람 정책이 없습니다.'}
        />
      </div>
      {targetPolicy !== null && (
        <PolicyTargetModal policy={targetPolicy} onClose={() => setTargetPolicy(null)} />
      )}
    </div>
  )
}
