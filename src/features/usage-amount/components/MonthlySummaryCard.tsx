import {
  billedAmountLabel,
  comparisonGlyph,
  formatKrwUnit,
  toCardMonthText,
} from '../model/usageAmountPresentation'
import type { MonthlyBillingSummary } from '../types/usageAmount'

interface MonthlySummaryCardProps {
  /** 카드 제목 접두 — '당월'/'전월'/'전전월'/'3개월 전' */
  title: string
  summary: MonthlyBillingSummary
  /** 당월만 'current'(파랑 강조) — 색상은 의미별 시각 스타일이며 선택 상태가 아니다(Clarifications). */
  variant: 'current' | 'past'
}

/**
 * 월별 요약 카드 (Figma 10:114109 — 당월 파랑/과거월 회색, 표시 전용).
 * 디자인 시스템에 대응 카드 컴포넌트가 없어 직접 구현한다(research R-4 —
 * MCP 검색 0건). 색상은 기존 토큰만 사용한다(임의 hex 금지).
 * 모든 값은 fixture 권위값 그대로 표시하고 재계산하지 않는다(FR-012).
 */
export default function MonthlySummaryCard({ title, summary, variant }: MonthlySummaryCardProps) {
  const isCurrent = variant === 'current'
  const comparison =
    summary.comparisonDirection !== null ? comparisonGlyph(summary.comparisonDirection) : null

  return (
    <div
      className={`flex min-w-0 flex-1 flex-col gap-3 rounded-md p-4 ${
        isCurrent ? 'bg-blue-500 text-white' : 'bg-gray-10 text-gray-900'
      }`}
    >
      <p className="text-[13px] font-semibold">{`${title} (${toCardMonthText(summary.month)})`}</p>
      <div className="flex items-start">
        <div className="flex min-w-0 flex-1 flex-col items-end gap-1 pr-3">
          <span className="truncate text-base font-bold">{formatKrwUnit(summary.usageAmount)}</span>
          <span className={`text-xs font-medium ${isCurrent ? 'text-white' : 'text-gray-600'}`}>
            이용 금액 (VAT 포함)
          </span>
        </div>
        <div
          className={`flex min-w-0 flex-1 flex-col items-end gap-1 border-l pl-3 ${
            isCurrent ? 'border-blue-300' : 'border-gray-75'
          }`}
        >
          <span className="truncate text-base font-bold">
            {formatKrwUnit(summary.adjustmentAmount)}
          </span>
          <span className={`text-xs font-medium ${isCurrent ? 'text-white' : 'text-gray-600'}`}>
            보정 금액 (VAT 포함)
          </span>
        </div>
      </div>
      <div
        className={`flex items-center justify-between gap-3 rounded p-3 ${
          isCurrent ? 'bg-blue-600' : 'bg-white'
        }`}
      >
        <span className="shrink-0 whitespace-pre-line text-xs font-semibold">
          {billedAmountLabel(summary.billingState).replace(' (', '\n(')}
        </span>
        <div className="flex min-w-0 flex-col items-end gap-1">
          <span className="truncate text-lg font-bold">{formatKrwUnit(summary.billedAmount)}</span>
          {comparison !== null && summary.comparisonAmount !== null && (
            // 증감은 "전월 대비" 텍스트 + ▲/▼ 글리프 + 색을 병행한다(색상 단독 금지 — FR-013)
            <span className={`text-xs font-medium ${isCurrent ? 'text-white' : 'text-gray-600'}`}>
              전월 대비 <span className={comparison.colorClass}>{comparison.glyph}</span>{' '}
              {formatKrwUnit(summary.comparisonAmount)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
