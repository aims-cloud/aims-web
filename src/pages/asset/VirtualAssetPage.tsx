import { useMemo, useState, useSyncExternalStore } from 'react'
import VirtualAssetTable from '../../features/virtual-assets/components/VirtualAssetTable'
import VirtualAssetToolbar from '../../features/virtual-assets/components/VirtualAssetToolbar'
import {
  categoryOptions,
  filterVirtualAssets,
  type CategoryFilter,
  type SearchField,
} from '../../features/virtual-assets/model/virtualAssetFilters'
import { fixtureVirtualAssetRepository } from '../../features/virtual-assets/repository/fixtureVirtualAssetRepository'
import type { VirtualAssetRepository } from '../../features/virtual-assets/repository/virtualAssetRepository'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-020, contracts C-3). */
const virtualAssetRepository: VirtualAssetRepository = fixtureVirtualAssetRepository

/**
 * 자산 관리 > 가상화 자산 (Figma 13:165788, specs/021-virtual-assets).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 조건 변경은 pageResetKey로 표에 1페이지·펼침 닫힘을 알린다(FR-012).
 * - 새로고침은 조건을 기본값으로 되돌리고 refreshKey로 툴바·표를 재마운트해
 *   검색 입력·정렬·페이지·펼침을 초기화한다(FR-019, 020 선례).
 */
export default function VirtualAssetPage() {
  const assets = useSyncExternalStore(virtualAssetRepository.subscribe, virtualAssetRepository.list)
  const [category, setCategory] = useState<CategoryFilter>('all')
  const [searchField, setSearchField] = useState<SearchField>('hostName')
  const [keyword, setKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  // 참조 고정 — 매 렌더 새 배열이면 Table(tanstack)이 pageIndex를 자동 리셋한다(013 교훈).
  const filteredAssets = useMemo(
    () => filterVirtualAssets(assets, category, searchField, keyword),
    [assets, category, searchField, keyword],
  )
  const options = useMemo(() => categoryOptions(assets), [assets])
  const filterApplied = category !== 'all' || keyword.trim() !== ''

  const handleChangeCategory = (next: CategoryFilter) => {
    setCategory(next)
    setPageResetKey((key) => key + 1)
  }

  // 검색 대상 변경은 현재 확정 검색어로 즉시 재필터된다(Clarifications) — useMemo 의존성으로 자동.
  const handleChangeSearchField = (next: SearchField) => {
    setSearchField(next)
    setPageResetKey((key) => key + 1)
  }

  const handleSearch = (nextKeyword: string) => {
    setKeyword(nextKeyword)
    setPageResetKey((key) => key + 1)
  }

  const handleRefresh = () => {
    setCategory('all')
    setSearchField('hostName')
    setKeyword('')
    setRefreshKey((key) => key + 1)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <VirtualAssetToolbar
        key={`toolbar-${refreshKey}`}
        category={category}
        categoryOptions={options}
        searchField={searchField}
        onChangeCategory={handleChangeCategory}
        onChangeSearchField={handleChangeSearchField}
        onSearch={handleSearch}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) — Figma 13:165806 표 프레임 746px */}
      <div className="grid h-[746px] shrink-0">
        <VirtualAssetTable
          key={`table-${refreshKey}`}
          assets={filteredAssets}
          filterApplied={filterApplied}
          pageResetKey={pageResetKey}
        />
      </div>
    </div>
  )
}
