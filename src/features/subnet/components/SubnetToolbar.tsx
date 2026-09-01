import { useState } from 'react'
import { Button, IconButton, SearchInput, Select } from '@innogrid/ui'
import type { SubnetSearchColumn, SubnetViewModel } from '../types/subnet'

export interface ZoneOption {
  value: string
  label: string
}

/** 구역 필터의 "전체" 옵션 — Figma 기본 표시값(placeholder가 아닌 선택 상태). */
const ALL_ZONES_OPTION: ZoneOption = { value: 'all', label: '전체' }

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
  /** 선택된 서브넷. 없으면 편집·삭제가 비활성된다(FR-013). */
  selectedSubnet: SubnetViewModel | null
  /** 네트워크 구역 옵션 — 페이지가 구역 fixture로 생성해 주입한다(research R-02). */
  zoneOptions: ZoneOption[]
  onChangeZoneFilter: (zoneId: string | null) => void
  onChangeSearchColumn: (column: SubnetSearchColumn) => void
  /** 검색창에서 Enter로 확정된 검색어(FR-009). */
  onSearch: (keyword: string) => void
  onClickCreate: () => void
  onClickEdit: () => void
  onClickDelete: () => void
  onClickRefresh: () => void
}

/**
 * 서브넷 목록 툴바 (Figma 1:45465).
 * 좌측: 생성/편집/삭제 + 구역 필터(240px, 필드 내 "네트워크 구역" 라벨,
 * 기본값 "전체") + 검색 컬럼 드롭다운(140px) + 검색창(260px), 우측: 새로고침.
 * 구역 필터는 선택 즉시 목록에 반영된다(FR-008).
 */
export default function SubnetToolbar({
  selectedSubnet,
  zoneOptions,
  onChangeZoneFilter,
  onChangeSearchColumn,
  onSearch,
  onClickCreate,
  onClickEdit,
  onClickDelete,
  onClickRefresh,
}: SubnetToolbarProps) {
  const [keyword, setKeyword] = useState('')
  const [zoneOption, setZoneOption] = useState<ZoneOption>(ALL_ZONES_OPTION)
  const [columnOption, setColumnOption] = useState<SearchColumnOption | null>(null)

  const hasSelection = selectedSubnet !== null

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
        <Select
          label="네트워크 구역"
          options={[ALL_ZONES_OPTION, ...zoneOptions]}
          value={zoneOption}
          onChange={(next) => {
            const selected = next ?? ALL_ZONES_OPTION
            setZoneOption(selected)
            onChangeZoneFilter(selected.value === 'all' ? null : selected.value)
          }}
          customSize={{ width: 240 }}
        />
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
      <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} />
    </div>
  )
}
