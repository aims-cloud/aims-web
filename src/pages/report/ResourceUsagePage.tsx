import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Tabs, useTableSelection, type RowSelection } from '@innogrid/ui'
import ResourceUsageDetailPanel from '../../features/resource-usage/components/ResourceUsageDetailPanel'
import ResourceUsageTable from '../../features/resource-usage/components/ResourceUsageTable'
import ResourceUsageToolbar from '../../features/resource-usage/components/ResourceUsageToolbar'
import {
  EMPTY_USAGE_FILTER,
  matchesUsageFilter,
  type ResourceUsageFilter,
} from '../../features/resource-usage/model/resourceUsageFilters'
import {
  KIND_ORDER,
  KIND_TAB_LABELS,
  normalizeKind,
} from '../../features/resource-usage/model/resourceUsagePresentation'
import { fixtureResourceUsageRepository } from '../../features/resource-usage/repository/fixtureResourceUsageRepository'
import type { ResourceUsageRepository } from '../../features/resource-usage/repository/resourceUsageRepository'
import type { ResourceUsageKind } from '../../features/resource-usage/types/resourceUsage'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-021, contracts C-1). */
const usageRepository: ResourceUsageRepository = fixtureResourceUsageRepository

interface UsageTabContentProps {
  kind: ResourceUsageKind
}

/**
 * 탭 1개의 콘텐츠 — 페이지가 `key={kind}`로 재마운트해 탭 전환 시 필터·정렬·페이지·선택을
 * 일괄 초기화한다(FR-002, contracts C-2). 하단 패널은 US4에서 배선.
 */
function UsageTabContent({ kind }: UsageTabContentProps) {
  const { rowSelection, setRowSelection } = useTableSelection()
  const [filter, setFilter] = useState<ResourceUsageFilter>(EMPTY_USAGE_FILTER)
  const [pageResetKey, setPageResetKey] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [detailRefreshKey, setDetailRefreshKey] = useState(0)

  const items = usageRepository.listUsages(kind)
  // 참조 고정 — 매 렌더 새 배열이면 Table(tanstack)이 데이터 변경으로 보고
  // pageIndex를 자동 리셋한다(선택만 바꿔도 1페이지로 튕김 — 013 구현 검증에서 발견)
  const filtered = useMemo(() => items.filter((item) => matchesUsageFilter(item, filter)), [items, filter])
  const filterActive =
    filter.resource !== 'all' ||
    filter.zone !== 'all' ||
    filter.tag !== 'all' ||
    filter.date !== null ||
    filter.keyword.trim() !== ''

  // 단일 선택 — 필터 결과에서 제외된 선택은 무효(FR-015): filtered 기준으로만 파생
  const selectedId = Object.keys(rowSelection).find((id) => rowSelection[id]) ?? null
  const selectedItem = filtered.find((item) => item.id === selectedId) ?? null

  // 선택 Row가 필터로 제외되면 선택 상태 자체도 정리한다(FR-015)
  useEffect(() => {
    if (selectedId !== null && selectedItem === null) {
      setRowSelection({})
    }
  }, [selectedId, selectedItem, setRowSelection])

  // 같은 Row 재클릭은 선택 유지(Clarifications) — Table의 토글 해제(빈 선택)를 무시한다.
  // 명시적 해제(필터 제외·새로고침·탭 전환)는 setRowSelection을 직접 호출한다.
  const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
    setRowSelection((prev: RowSelection) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      const hasSelection = Object.values(next).some(Boolean)
      return hasSelection ? next : prev
    })
  }

  /** 필터 변경 공통 처리 — 첫 페이지 이동(FR-014) */
  const applyFilter = (patch: Partial<ResourceUsageFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch }))
    setPageResetKey((key) => key + 1)
  }

  /** 상단 새로고침 — 필터·정렬·페이지·선택 초기화(FR-019, 재마운트 — 011 선례) */
  const handleRefresh = () => {
    setFilter(EMPTY_USAGE_FILTER)
    setRowSelection({})
    setRefreshKey((key) => key + 1)
  }

  const periodRows = selectedItem !== null ? usageRepository.listPeriodUsages(selectedItem.id) : []

  return (
    <div className="flex flex-col gap-4 pt-2">
      <ResourceUsageToolbar
        key={`toolbar-${refreshKey}`}
        kind={kind}
        onChangeFilter={applyFilter}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) — 행 52px×10+헤더 */}
      <div className="grid h-[610px]">
        <ResourceUsageTable
          key={`table-${refreshKey}`}
          kind={kind}
          items={filtered}
          filterActive={filterActive}
          pageResetKey={pageResetKey}
          rowSelection={rowSelection}
          setRowSelection={setRowSelectionKeepingCurrent}
        />
      </div>
      {selectedItem !== null && (
        // 선택 변경·하단 새로고침 시 재마운트로 하단 표 정렬·페이지 초기화(상단 불변 — C-3)
        <ResourceUsageDetailPanel
          key={`detail-${selectedItem.id}-${detailRefreshKey}`}
          kind={kind}
          rows={periodRows}
          onRefresh={() => setDetailRefreshKey((key) => key + 1)}
        />
      )}
    </div>
  )
}

/**
 * 보고서 > 리소스 사용률 (Figma 10:99826·15:185557·15:187100·16:189401,
 * specs/013-resource-usage). 활성 탭은 `?tab=`과 동기화하고 무효 값은 node로
 * 교정한다(Clarifications). breadcrumb·타이틀은 라우트 handle로 AppLayout이 렌더.
 */
export default function ResourceUsagePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const kind = normalizeKind(searchParams.get('tab'))

  // 무효·부재 tab 값은 URL 자체를 node로 교정한다(Clarifications — replace로 히스토리 오염 방지)
  useEffect(() => {
    if (searchParams.get('tab') !== kind) {
      setSearchParams({ tab: kind }, { replace: true })
    }
  }, [searchParams, kind, setSearchParams])

  const handleChangeTab = (index: number) => {
    const next = KIND_ORDER[index]
    if (next && next !== kind) {
      setSearchParams({ tab: next })
    }
  }

  return (
    <div className="flex min-h-0 flex-col px-6 pb-6">
      <Tabs
        type="secondary"
        labels={KIND_ORDER.map((value) => KIND_TAB_LABELS[value])}
        value={String(KIND_ORDER.indexOf(kind))}
        onValueChange={handleChangeTab}
        components={KIND_ORDER.map((value) => (
          // key={kind}: 탭 전환 시 선택·필터·정렬·페이지 일괄 초기화(FR-002)
          <UsageTabContent key={value} kind={value} />
        ))}
      />
    </div>
  )
}
