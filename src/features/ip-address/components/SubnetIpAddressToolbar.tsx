import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { IpSearchColumn } from '../types/ipAddress'

interface SearchColumnOption {
  value: 'all' | Exclude<IpSearchColumn, null>
  label: string
}

const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'ip', label: 'IP 주소' },
  { value: 'description', label: '설명' },
]

interface SubnetIpAddressToolbarProps {
  /** 체크박스로 선택된 IP 수 — 편집·삭제 활성 토글. */
  selectedCount: number
  onChangeSearchColumn: (column: IpSearchColumn) => void
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
  isRefreshing?: boolean
}

/**
 * 서브넷 상세의 IP 주소 탭 툴바 (Figma 1:48645 — 006에서 이관·개명).
 * IP 주소의 생성·편집·삭제·내보내기 실동작은 범위 외 — UI 노출까지만이다.
 * 생성은 활성 표시 전용, 편집·삭제는 선택 시 활성 토글만 하고 클릭 동작이 없다.
 * 검색·새로고침만 실동작을 가진다.
 * SUBNET-API-UI-DIFF-016: IP 예약 생성·설명 편집·삭제 API는 갱신본에 있으나 007 Phase 2 범위 → 006에서는 비활성 유지. 내보내기 API 없음.
 */
export default function SubnetIpAddressToolbar({
  selectedCount,
  onChangeSearchColumn,
  onSearch,
  onClickRefresh,
  isRefreshing = false,
}: SubnetIpAddressToolbarProps) {
  const [keyword, setKeyword] = useState('')
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)

  const hasSelection = selectedCount > 0

  return (
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button color="secondary" disabled>
            생성
          </Button>
          <Button color="secondary" disabled={!hasSelection || true}>
            편집
          </Button>
          <Button color="secondary" disabled={!hasSelection || true}>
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
        <IconButton icon="excel" tooltip="내보내기" disabled />
        <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} disabled={isRefreshing} />
      </div>
    </div>
  )
}
