import { useState, type ReactNode } from 'react'
import { SearchInput } from '@innogrid/ui'
import type { IntegratedReport } from '../types/report'
import { matchesReportTitle } from '../model/reportValidation'
import ReportCard from './ReportCard'

interface ReportListPanelProps {
  reports: IntegratedReport[]
  selectedId: string | null
  onSelectReport: (report: IntegratedReport) => void
  /** 카드 ⋮ 메뉴 렌더러 — US4에서 주입 */
  renderCardMenu?: (report: IntegratedReport) => ReactNode
}

/**
 * 좌측 보고서 목록 패널 (Figma 10:105049 — 헤더 '보고서 목록' + 검색창 + 카드 목록).
 * 검색은 보고서 제목만 부분 일치·대소문자 무시(Clarifications, FR-003).
 * 카드 영역만 독립 스크롤한다(FR-005).
 */
export default function ReportListPanel({
  reports,
  selectedId,
  onSelectReport,
  renderCardMenu,
}: ReportListPanelProps) {
  const [keyword, setKeyword] = useState('')
  const filtered = reports.filter((report) => matchesReportTitle(report, keyword))
  const emptyMessage = reports.length === 0 ? '보고서가 없습니다.' : '검색 결과가 없습니다.'

  return (
    <div className="flex h-full w-[380px] shrink-0 flex-col overflow-hidden rounded-md border border-gray-75 bg-white">
      <div className="flex h-11 shrink-0 items-center border-b border-gray-50 px-4">
        <p className="text-sm font-semibold text-gray-900">보고서 목록</p>
      </div>
      <div className="shrink-0 p-5 pb-0">
        <SearchInput
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          onSearch={(next: string) => setKeyword(next)}
          placeholder="보고서 검색"
          customSize={{ width: '100%' }}
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-[13px] font-medium text-gray-300">{emptyMessage}</p>
        ) : (
          filtered.map((report) => (
            <ReportCard
              key={report.id}
              report={report}
              selected={report.id === selectedId}
              onSelect={onSelectReport}
              menu={renderCardMenu?.(report)}
            />
          ))
        )}
      </div>
    </div>
  )
}
