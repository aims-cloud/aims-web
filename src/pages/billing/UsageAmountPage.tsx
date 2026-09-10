import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import UsageAmountTable from '../../features/usage-amount/components/UsageAmountTable'
import UsageAmountToolbar from '../../features/usage-amount/components/UsageAmountToolbar'
import { matchesUsageAmountSearch } from '../../features/usage-amount/model/usageAmountSearch'
import { fixtureUsageAmountRepository } from '../../features/usage-amount/repository/fixtureUsageAmountRepository'
import type { UsageAmountRepository } from '../../features/usage-amount/repository/usageAmountRepository'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-024, contracts C-1). */
const usageAmountRepository: UsageAmountRepository = fixtureUsageAmountRepository

/**
 * 미터링/빌링 > 이용 금액 현황 목록 (Figma 10:113885, specs/016-usage-amount-status).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 렌더한다.
 * - 상세 이동은 배포영역 링크만 수행한다 — Row 선택·하단 패널 없음(Clarifications).
 * - 데이터는 읽기 전용 fixture(권위값) — 재계산·CRUD 없음.
 */
export default function UsageAmountPage() {
  const navigate = useNavigate()
  const [searchKeyword, setSearchKeyword] = useState('')
  const [pageResetKey, setPageResetKey] = useState(0)
  // 새로고침 시 툴바·표를 재마운트해 검색 입력·정렬·페이지를 초기화한다(011 선례, R-1c-1).
  const [refreshKey, setRefreshKey] = useState(0)

  const summaries = usageAmountRepository.listSummaries()
  // 참조 고정 — 매 렌더 새 배열이면 Table(tanstack)이 pageIndex를 자동 리셋한다(013 교훈).
  const filtered = useMemo(
    () => summaries.filter((summary) => matchesUsageAmountSearch(summary, searchKeyword)),
    [summaries, searchKeyword],
  )
  const searchApplied = searchKeyword.trim() !== ''

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    setPageResetKey((key) => key + 1)
  }

  const handleRefresh = () => {
    setSearchKeyword('')
    setRefreshKey((key) => key + 1)
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <UsageAmountToolbar
        key={`toolbar-${refreshKey}`}
        onSearch={handleSearch}
        onClickRefresh={handleRefresh}
      />
      {/* 가상 스크롤 Table은 고정 높이 grid 래퍼가 필요하다(008 선례) */}
      <div className="grid h-[520px] shrink-0">
        <UsageAmountTable
          key={`table-${refreshKey}`}
          summaries={filtered}
          searchApplied={searchApplied}
          pageResetKey={pageResetKey}
          onClickScope={(scopeId) => navigate(`/billing/usage-amount/${scopeId}`)}
        />
      </div>
    </div>
  )
}
