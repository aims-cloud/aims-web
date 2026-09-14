import { useState } from 'react'
import { IconButton, SearchInput, Select } from '@innogrid/ui'
import type { ActivityLogSearchColumn } from '../types/ipAddress'

interface SearchColumnOption {
  value: 'all' | Exclude<ActivityLogSearchColumn, null>
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'user', label: '사용자' },
  { value: 'content', label: '내용' },
]

interface ActivityLogToolbarProps {
  onChangeSearchColumn: (column: ActivityLogSearchColumn) => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
  /** 재조회 중 새로고침 비활성 */
  isRefreshing?: boolean
}

/**
 * 행위 이력 탭 툴바 (Figma 3:57641) — 작업 버튼 없이
 * 검색 컬럼 드롭다운·검색창·새로고침만 배치한다(FR-021).
 */
export default function ActivityLogToolbar({
  onChangeSearchColumn,
  onSearch,
  onClickRefresh,
  isRefreshing = false,
}: ActivityLogToolbarProps) {
  const [keyword, setKeyword] = useState('')
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)

  return (
    <div className="flex items-start justify-between">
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
      <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} disabled={isRefreshing} />
    </div>
  )
}
