import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { NetworkZoneViewModel, ZoneSearchColumn } from '../types/networkZone'

interface SearchColumnOption {
  value: 'all' | Exclude<ZoneSearchColumn, null>
  label: string
}

/**
 * Select에는 문서화된 선택 해제 수단이 없어 "전체" 옵션으로
 * 미선택(전체 검색) 상태 복귀를 제공한다(FR-008 — 미선택 시 전체 검색).
 */
const SEARCH_COLUMN_OPTIONS: SearchColumnOption[] = [
  { value: 'all', label: '전체' },
  { value: 'name', label: '이름' },
  { value: 'description', label: '설명' },
]

interface NetworkZoneToolbarProps {
  /** 선택된 구역. 없으면 편집·삭제 버튼이 비활성된다(FR-013). */
  selectedZone: NetworkZoneViewModel | null
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  onChangeSearchColumn: (column: ZoneSearchColumn) => void
  /** 검색창에서 Enter로 확정된 검색어(FR-007). */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
  /** 재조회 중 새로고침 중복 요청 방지 */
  isRefreshing?: boolean
}

/**
 * 목록 상단 툴바 (Figma 1:40469).
 * 좌측: 생성/편집/삭제 + 구분선 + 검색 컬럼 드롭다운(140px) + 검색창(260px),
 * 우측: 새로고침. 입력 중 검색어는 확정 전까지 목록에 반영되지 않는다.
 *
 * NETWORK-ZONE-API-UI-DIFF-002: 2026-09-09 오후 Swagger 갱신으로 POST/PUT/DELETE 확인 → Figma대로 생성 활성,
 *   편집·삭제는 선택 시 활성(FR-013). 오전 결정(비활성+사유)은 폐기.
 */
export default function NetworkZoneToolbar({
  selectedZone,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onChangeSearchColumn,
  onSearch,
  onClickRefresh,
  isRefreshing = false,
}: NetworkZoneToolbarProps) {
  const [keyword, setKeyword] = useState('')
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)

  const hasSelection = selectedZone !== null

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
