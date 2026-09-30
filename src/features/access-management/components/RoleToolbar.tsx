import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { RoleSearchColumn } from '../types/access'

interface SearchColumnOption {
  value: 'all' | Exclude<RoleSearchColumn, null>
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'name', label: '이름' },
  { value: 'description', label: '설명' },
]

interface RoleToolbarProps {
  hasSelection: boolean
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  onChangeSearchColumn: (column: RoleSearchColumn) => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
  isRefreshing?: boolean
}

/** 역할 목록 툴바 (specs/027 ui-contract §5) — 사용자 툴바와 동일 구성. */
export default function RoleToolbar({
  hasSelection,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onChangeSearchColumn,
  onSearch,
  onClickRefresh,
  isRefreshing = false,
}: RoleToolbarProps) {
  const [keyword, setKeyword] = useState('')
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)

  return (
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="primary" onClick={onClickCreate}>
            생성
          </Button>
          <Button color="secondary" disabled={!hasSelection} onClick={onClickEdit}>
            편집
          </Button>
          <Button color="secondary" disabled={!hasSelection} onClick={onClickDelete}>
            삭제
          </Button>
        </div>
        <div className="h-7 w-px bg-gray-75" />
        <div className="flex items-center gap-1.5">
          <Select
            options={SEARCH_COLUMN_OPTIONS}
            value={columnOption}
            onChange={(next) => {
              setColumnOption(next)
              onChangeSearchColumn(next === null || next.value === 'all' ? null : next.value)
            }}
            placeholder="선택해주세요."
            customSize={{ width: 140 }}
          />
          <SearchInput
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onSearch={onSearch}
            placeholder="검색어를 입력해주세요."
            customSize={{ width: 260 }}
          />
        </div>
      </div>
      <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} disabled={isRefreshing} />
    </div>
  )
}
