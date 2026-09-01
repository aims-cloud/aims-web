import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { IpAddressSearchColumn } from '../types/subnet'

interface SearchColumnOption {
  value: 'all' | Exclude<IpAddressSearchColumn, null>
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'ip', label: 'IP 주소' },
  { value: 'description', label: '설명' },
]

interface IpAddressToolbarProps {
  /** 체크박스로 선택된 IP 수 — 편집·삭제 활성 토글(US5-6). */
  selectedCount: number
  onChangeSearchColumn: (column: IpAddressSearchColumn) => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
}

/**
 * IP 주소 탭 툴바 (Figma 1:48645).
 * IP 주소의 생성·편집·삭제·내보내기 실동작은 범위 외 — UI 노출까지만이다(FR-025).
 * 생성은 활성 표시 전용(선례: SubnetTabToolbar), 편집·삭제는 선택 시 활성
 * 토글만 하고 클릭 동작이 없다. 검색·새로고침만 실동작을 가진다.
 */
export default function IpAddressToolbar({
  selectedCount,
  onChangeSearchColumn,
  onSearch,
  onClickRefresh,
}: IpAddressToolbarProps) {
  const [keyword, setKeyword] = useState('')
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)

  const hasSelection = selectedCount > 0

  return (
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="secondary">생성</Button>
          <Button color="secondary" disabled={!hasSelection}>
            편집
          </Button>
          <Button color="secondary" disabled={!hasSelection}>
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
