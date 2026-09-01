import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { SubnetSearchColumn } from '../types/networkZone'

interface SearchColumnOption {
  value: 'all' | Exclude<SubnetSearchColumn, null>
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'cidr', label: '서브넷 (CIDR)' },
  { value: 'description', label: '설명' },
]

interface SubnetToolbarProps {
  onChangeSearchColumn: (column: SubnetSearchColumn) => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/**
 * 상세 화면 서브넷 탭 툴바 (Figma 1:44317).
 * 서브넷 생성·편집·삭제·내보내기는 후속 화면이 Figma에 정의되지 않아
 * UI 노출까지만 구현한다(FR-022) — 생성은 활성 표시 전용(선례: TopologyToolbar),
 * 편집·삭제는 Figma대로 비활성이다. 새로고침만 실동작(검색 초기화)을 가진다.
 */
export default function SubnetToolbar({
  onChangeSearchColumn,
  onSearch,
  onClickRefresh,
}: SubnetToolbarProps) {
  const [keyword, setKeyword] = useState('')
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)

  return (
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="secondary">생성</Button>
          <Button color="secondary" disabled>
            편집
          </Button>
          <Button color="secondary" disabled>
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
      <div className="flex items-center gap-1.5">
        <IconButton icon="excel" tooltip="내보내기" />
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
      </div>
    </div>
  )
}
