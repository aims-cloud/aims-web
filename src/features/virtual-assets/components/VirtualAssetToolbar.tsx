import { useState } from 'react'
import { IconButton, SearchInput, Select } from '@innogrid/ui'
import {
  SEARCH_FIELD_OPTIONS,
  type ProviderFilter,
  type ProviderOption,
  type SearchField,
} from '../model/virtualAssetFilters'

interface VirtualAssetToolbarProps {
  /** VIRTUAL-ASSET-API-UI-DIFF-003: 분류 = provider 코드('all' | 서버 코드). 라벨은 옵션에서 변환됨 */
  provider: ProviderFilter
  providerOptions: ProviderOption[]
  searchField: SearchField
  onChangeProvider: (provider: ProviderFilter) => void
  onChangeSearchField: (field: SearchField) => void
  /** Enter(SearchInput onSearch)로 확정된 검색어만 전달한다(FR-010). */
  onSearch: (keyword: string) => void
  onClickRefresh: () => void
  /** 호스트 목록 재조회 중 — 새로고침 중복 클릭 차단 */
  isRefreshing?: boolean
}

/**
 * 가상화 자산 조회 도구 (Figma 13:165798 — specs/021 US1/US2).
 * 분류 Select 160 · 구분선 · 검색 대상 Select 140 · 검색창 280 · 우측 새로고침 — 구성·크기·라벨은 Phase 1 그대로.
 * 입력 중 검색어는 툴바 지역 상태이며 새로고침 시 부모가 key로 재마운트해 초기화한다.
 */
export default function VirtualAssetToolbar({
  provider,
  providerOptions,
  searchField,
  onChangeProvider,
  onChangeSearchField,
  onSearch,
  onClickRefresh,
  isRefreshing = false,
}: VirtualAssetToolbarProps) {
  const [keyword, setKeyword] = useState('')

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Select
          label="분류"
          options={providerOptions}
          value={providerOptions.find((option) => option.value === provider) ?? null}
          onChange={(next) => {
            if (next !== null) onChangeProvider(next.value)
          }}
          customSize={{ width: 160 }}
        />
        <div className="h-7 w-px bg-gray-75" />
        <div className="flex items-center gap-1.5">
          <Select
            options={SEARCH_FIELD_OPTIONS}
            value={SEARCH_FIELD_OPTIONS.find((option) => option.value === searchField) ?? null}
            onChange={(next) => {
              if (next !== null) onChangeSearchField(next.value)
            }}
            customSize={{ width: 140 }}
          />
          <SearchInput
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onSearch={onSearch}
            placeholder="검색어를 입력해주세요."
            customSize={{ width: 280 }}
          />
        </div>
      </div>
      <IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh} disabled={isRefreshing} />
    </div>
  )
}
