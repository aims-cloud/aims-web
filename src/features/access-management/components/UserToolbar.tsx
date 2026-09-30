import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { UserSearchColumn } from '../types/access'

interface SearchColumnOption {
  value: 'all' | Exclude<UserSearchColumn, null>
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'email', label: '이메일' },
  { value: 'name', label: '이름' },
  { value: 'organization', label: '소속 기관' },
]

interface UserToolbarProps {
  hasSelection: boolean
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  onChangeSearchColumn: (column: UserSearchColumn) => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
  isRefreshing?: boolean
}

/** 사용자 목록 툴바 — 네트워크 구역 툴바 구성 재사용(specs/027 ui-contract §2). 검색은 Enter 확정 시 반영. */
export default function UserToolbar({
  hasSelection,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onChangeSearchColumn,
  onSearch,
  onClickRefresh,
  isRefreshing = false,
}: UserToolbarProps) {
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
