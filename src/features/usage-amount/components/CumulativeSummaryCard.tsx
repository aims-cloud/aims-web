import { formatKrwUnit } from '../model/usageAmountPresentation'
import type { CumulativeBillingSummary } from '../types/usageAmount'

interface CumulativeSummaryCardProps {
  summary: CumulativeBillingSummary
}

/**
 * 누적 요약 카드 (Figma 10:114109 — 검정 배경, 표시 전용).
 * 검은색은 의미별 시각 스타일이며 선택 상태가 아니다(Clarifications).
 * 값은 전부 fixture 권위값 — 누적을 UI에서 합산하지 않는다(FR-011/012).
 */
export default function CumulativeSummaryCard({ summary }: CumulativeSummaryCardProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3 rounded-md bg-gray-900 p-4 text-white">
      <p className="text-[13px] font-semibold">{`누적 (${summary.year})`}</p>
      <div className="flex items-start">
        <div className="flex min-w-0 flex-1 flex-col items-end gap-1 pr-3">
          <span className="truncate text-base font-bold">{formatKrwUnit(summary.usageAmount)}</span>
          <span className="text-xs font-medium text-gray-300">이용 금액 (VAT 포함)</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-end gap-1 border-l border-gray-600 pl-3">
          <span className="truncate text-base font-bold">
            {formatKrwUnit(summary.adjustmentAmount)}
          </span>
          <span className="text-xs font-medium text-gray-300">보정 금액 (VAT 포함)</span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 rounded bg-gray-700 p-3">
        <span className="shrink-0 whitespace-pre-line text-xs font-semibold">
          {'누적 청구 금액\n(VAT 포함)'}
        </span>
        <span className="truncate text-lg font-bold">{formatKrwUnit(summary.billedAmount)}</span>
      </div>
    </div>
  )
}
