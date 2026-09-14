import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { virtualAssetErrorMessage, virtualAssetKeys } from '../../features/virtual-assets/api/virtualAssetQueries'
import VirtualAssetTable from '../../features/virtual-assets/components/VirtualAssetTable'
import VirtualAssetToolbar from '../../features/virtual-assets/components/VirtualAssetToolbar'
import { useVirtualHostsQuery } from '../../features/virtual-assets/hooks/useVirtualAssetQueries'
import {
  filterVirtualHosts,
  providerOptions,
  type ProviderFilter,
  type SearchField,
} from '../../features/virtual-assets/model/virtualAssetFilters'

/**
 * 자산 관리 > 가상화 자산 (Figma 13:165788, specs/021-virtual-assets Phase 2 API 연동).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - VIRTUAL-ASSET-API-UI-DIFF-001·019: fixture repository·외부 스토어 구독 제거 → `GET /assets/virtual/hosts` 1회 조회(useVirtualHostsQuery).
 *   하위 VM은 펼친 행이 hostId로 별도 조회한다. 서버 데이터는 Query 캐시가 단일 출처. fixture fallback 없음.
 * - VIRTUAL-ASSET-API-UI-DIFF-003·012: 분류(provider)·검색·정렬·페이지는 클라이언트(서버 파라미터 없음). 조건 변경은 pageResetKey로
 *   표에 1페이지·펼침 닫힘을 알린다(FR-012).
 */
export default function VirtualAssetPage() {
  const queryClient = useQueryClient()
  const hostsQuery = useVirtualHostsQuery()
  const [provider, setProvider] = useState<ProviderFilter>('all')
  const [searchField, setSearchField] = useState<SearchField>('hostName')
  const [keyword, setKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)

  // 오류 시 이전 행을 정상처럼 두지 않는다(DIFF-015). 참조 고정을 위해 useMemo.
  const hostsData = hostsQuery.data
  const hostsError = hostsQuery.isError
  const hosts = useMemo(() => (hostsError ? [] : (hostsData ?? [])), [hostsError, hostsData])

  // 참조 고정 — 매 렌더 새 배열이면 Table(tanstack)이 pageIndex를 자동 리셋한다(013 교훈).
  const filteredHosts = useMemo(
    () => filterVirtualHosts(hosts, provider, searchField, keyword),
    [hosts, provider, searchField, keyword],
  )
  const options = useMemo(() => providerOptions(hosts), [hosts])
  const filterApplied = provider !== 'all' || keyword.trim() !== ''

  const handleChangeProvider = (next: ProviderFilter) => {
    setProvider(next)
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

  /**
   * VIRTUAL-ASSET-API-UI-DIFF-014: 새로고침 = ① 조건·펼침 초기화(툴바·표 재마운트) → ② 모든 호스트 VM 캐시 폐기 → ③ 호스트 목록 재조회.
   * 순서 고정: 재마운트로 펼침이 먼저 닫혀 VM 쿼리에 활성 관찰자가 없어야 removeQueries가 즉시 재조회를 일으키지 않는다
   * (비활성 하위 query 일괄 재조회 금지). 다음 펼침은 반드시 서버 조회다(Clarify 2026-09-14). 자동 polling 없음.
   */
  const handleRefresh = () => {
    setProvider('all')
    setSearchField('hostName')
    setKeyword('')
    setRefreshKey((key) => key + 1)
    queryClient.removeQueries({ queryKey: virtualAssetKeys.vmsAll() })
    void hostsQuery.refetch()
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <VirtualAssetToolbar
        key={`toolbar-${refreshKey}`}
        provider={provider}
        providerOptions={options}
        searchField={searchField}
        onChangeProvider={handleChangeProvider}
        onChangeSearchField={handleChangeSearchField}
        onSearch={handleSearch}
        onClickRefresh={handleRefresh}
        isRefreshing={hostsQuery.isFetching}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) — Figma 13:165806 표 프레임 746px */}
      <div className="grid h-[746px] shrink-0">
        <VirtualAssetTable
          key={`table-${refreshKey}`}
          hosts={filteredHosts}
          filterApplied={filterApplied}
          pageResetKey={pageResetKey}
          isLoading={hostsQuery.isPending}
          isError={hostsQuery.isError}
          errorMessage={hostsQuery.isError ? virtualAssetErrorMessage(hostsQuery.error) : undefined}
        />
      </div>
    </div>
  )
}
