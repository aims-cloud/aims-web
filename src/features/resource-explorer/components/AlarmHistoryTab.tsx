import { useMemo, useState } from 'react'
import {
  Button,
  DateField,
  IconButton,
  SearchInput,
  Select,
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type DateValue,
  type TableRow,
} from '@innogrid/ui'
import type {
  AlarmHistorySearchColumn,
  AlarmHistoryViewModel,
  AlarmLevel,
  AlarmPolicyViewModel,
} from '../types/explorer'
import { matchesAlarmHistorySearch } from '../model/listFilters'
import AlarmLevelBadge from './AlarmLevelBadge'
import AlarmPolicyTab from './AlarmPolicyTab'
import PillTabs from './PillTabs'

interface LevelOption {
  value: 'all' | AlarmLevel
  label: string
}

const LEVEL_OPTIONS: LevelOption[] = [
  { value: 'all', label: '전체' },
  { value: 'critical', label: '심각' },
  { value: 'warning', label: '주의' },
  { value: 'info', label: '정보' },
]

interface SearchColumnOption {
  value: 'all' | Exclude<AlarmHistorySearchColumn, null>
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'nodeName', label: '대상 자원' },
  { value: 'policyName', label: '정책명' },
]

/** 링크 시각만 재현 — 목적지 미정의로 이동하지 않는다(FR-026). */
function LinkText({ children }: { children: string | number }) {
  return <span className="truncate text-status-positive">{children}</span>
}

interface HistoryContentProps {
  items: AlarmHistoryViewModel[]
}

/** 발생 이력 서브탭 콘텐츠 (Figma 10:46097) */
function HistoryContent({ items }: HistoryContentProps) {
  const [levelOption, setLevelOption] = useState<LevelOption | null>(null)
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)
  const [keyword, setKeyword] = useState('')
  const [appliedKeyword, setAppliedKeyword] = useState('')
  const [rangeStart, setRangeStart] = useState<DateValue>(null)
  const [rangeEnd, setRangeEnd] = useState<DateValue>(null)

  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const levelFilter = levelOption === null || levelOption.value === 'all' ? null : levelOption.value
  const searchColumn: AlarmHistorySearchColumn =
    columnOption === null || columnOption.value === 'all' ? null : columnOption.value

  const filtered = items.filter(
    (item) =>
      (levelFilter === null || item.level === levelFilter) &&
      matchesAlarmHistorySearch(item, appliedKeyword, searchColumn),
  )
  const filterApplied = levelFilter !== null || appliedKeyword !== ''

  const columns = useMemo<ColDef<AlarmHistoryViewModel>[]>(
    () => [
      { id: 'occurredAt', header: '발생 일시', accessorKey: 'occurredAt' },
      {
        id: 'level',
        header: '알람 레벨',
        accessorFn: (row: AlarmHistoryViewModel) => row.level,
        cell: ({ row }: { row: TableRow<AlarmHistoryViewModel> }) => {
          const item: AlarmHistoryViewModel = row.original
          return <AlarmLevelBadge level={item.level} />
        },
        size: 110,
        meta: { enableTooltip: false },
      },
      {
        id: 'nodeName',
        header: '대상 자원',
        accessorKey: 'nodeName',
        cell: ({ row }: { row: TableRow<AlarmHistoryViewModel> }) => {
          const item: AlarmHistoryViewModel = row.original
          return <LinkText>{item.nodeName}</LinkText>
        },
      },
      { id: 'criterion', header: '기준', accessorKey: 'criterion' },
      { id: 'observedValue', header: '관측값', accessorKey: 'observedValue', size: 110 },
      {
        id: 'policyName',
        header: '정책명',
        accessorKey: 'policyName',
        cell: ({ row }: { row: TableRow<AlarmHistoryViewModel> }) => {
          const item: AlarmHistoryViewModel = row.original
          return <LinkText>{item.policyName}</LinkText>
        },
      },
      {
        id: 'transmissionCount',
        header: '알람 전송 이력',
        accessorKey: 'transmissionCount',
        cell: ({ row }: { row: TableRow<AlarmHistoryViewModel> }) => {
          const item: AlarmHistoryViewModel = row.original
          return <LinkText>{item.transmissionCount}</LinkText>
        },
        size: 130,
      },
      {
        id: 'acknowledged',
        header: '알람 확인',
        accessorFn: (row: AlarmHistoryViewModel) => (row.acknowledged ? '확인 완료' : '미확인'),
        // 표시 전용 — 클릭해도 확인 상태를 변경하지 않는다(FR-023, SC-004).
        cell: ({ row }: { row: TableRow<AlarmHistoryViewModel> }) => {
          const item: AlarmHistoryViewModel = row.original
          return (
            <Button color="secondary" size="small" onClick={() => {}}>
              {item.acknowledged ? '확인 완료' : '미확인'}
            </Button>
          )
        },
        size: 130,
        meta: { enableTooltip: false },
      },
    ],
    [],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Select
            label="알람 레벨"
            options={LEVEL_OPTIONS}
            value={levelOption}
            onChange={(next) => setLevelOption(next)}
            placeholder="선택해주세요."
            customSize={{ width: 200 }}
          />
          {/* 기간·날짜 범위는 표시만 — 연동 조건 미정의(FR-026) */}
          <Select
            label="기간"
            options={[]}
            value={null}
            onChange={() => {}}
            placeholder="선택해주세요."
            customSize={{ width: 160 }}
          />
          <DateField
            isRange
            startDate={rangeStart}
            endDate={rangeEnd}
            onChange={([nextStart, nextEnd]) => {
              setRangeStart(nextStart)
              setRangeEnd(nextEnd)
            }}
          />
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
          emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '알람 발생 이력이 없습니다.'}
        />
      </div>
    </div>
  )
}

interface AlarmHistoryTabProps {
  /** 현재 컨텍스트(노드 그룹) 소속 노드의 알람만 — 페이지가 필터해 주입한다. */
  items: AlarmHistoryViewModel[]
  policies: AlarmPolicyViewModel[]
}

/** 알람 탭 (Figma 10:46097·10:46335) — 서브탭 [발생 이력·정책] */
export default function AlarmHistoryTab({ items, policies }: AlarmHistoryTabProps) {
  const [subTab, setSubTab] = useState('history')

  return (
    <div className="flex flex-col gap-4 p-5">
      <PillTabs
        options={[
          { label: '발생 이력', value: 'history' },
          { label: '정책', value: 'policy' },
        ]}
        value={subTab}
        onChange={setSubTab}
      />
      {subTab === 'history' ? <HistoryContent items={items} /> : <AlarmPolicyTab policies={policies} />}
    </div>
  )
}
