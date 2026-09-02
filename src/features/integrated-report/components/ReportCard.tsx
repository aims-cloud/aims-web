import type { ReactNode } from 'react'
import type { IntegratedReport } from '../types/report'
import { formatPeriod, formatReportTypeLine } from '../model/reportPresentation'

interface ReportCardProps {
  report: IntegratedReport
  selected: boolean
  onSelect: (report: IntegratedReport) => void
  /** 우상단 ⋮ 메뉴 슬롯 — US4에서 ReportCardMenu 주입 */
  menu?: ReactNode
}

/**
 * 보고서 카드 1장 (Figma 10:105049 — 헤더 42px + 유형/조회 기간/생성 일시 3행).
 * innogrid-ui에 카드 대응 컴포넌트 부재(plan Complexity Tracking) — 직접 레이아웃.
 * 내부 ⋮ 버튼과의 중첩 인터랙티브를 피해 카드 자체는 role="button"으로 처리한다(R-12).
 */
export default function ReportCard({ report, selected, onSelect, menu }: ReportCardProps) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(report)
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-current={selected ? 'true' : undefined}
      aria-label={`${report.title} 보고서 선택`}
      onClick={() => onSelect(report)}
      onKeyDown={handleKeyDown}
      className={`shrink-0 cursor-pointer overflow-hidden rounded-md border bg-white text-left focus-visible:outline-2 focus-visible:outline-brand ${
        selected ? 'border-brand' : 'border-gray-75'
      }`}
    >
      <div className="flex h-[42px] items-center justify-between border-b border-gray-50 bg-gray-10 pl-4 pr-1.5">
        <p className="truncate text-[13px] font-semibold text-gray-900">{report.title}</p>
        {menu}
      </div>
      <div className="flex flex-col gap-1.5 p-5 text-[13px] font-medium">
        <div className="flex items-center justify-between gap-3">
          <span className="text-gray-300">유형</span>
          <span className="truncate text-gray-600">{formatReportTypeLine(report)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-gray-300">조회 기간</span>
          <span className="truncate text-gray-600">{formatPeriod(report)}</span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-gray-300">생성 일시</span>
          <span className="truncate text-gray-600">{report.createdAtText}</span>
        </div>
      </div>
    </div>
  )
}
