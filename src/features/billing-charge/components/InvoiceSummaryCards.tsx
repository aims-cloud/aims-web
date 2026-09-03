import { formatKrwUnit, sumSignedAmounts, toMonthTitle } from '../model/billingChargePresentation'
import type { BillingCharge, Invoice } from '../types/billingCharge'

interface InvoiceSummaryCardsProps {
  charge: BillingCharge
  invoice: Invoice
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 rounded border border-gray-75 px-4 py-3">
      <span className="text-xs font-medium text-gray-600">{label}</span>
      <span className="self-end text-sm font-semibold text-gray-900">{value}</span>
    </div>
  )
}

/**
 * 청구서 헤더 — 제목 3줄(청구 년월·배포영역) + 요약 카드 3종 + 총 합계 강조 카드
 * (Figma 10:111216). 이용 금액·VAT·총 합계는 fixture 권위값, 보정 금액만
 * 보정 목록 합계 파생이다(FR-016, R-6).
 */
export default function InvoiceSummaryCards({ charge, invoice }: InvoiceSummaryCardsProps) {
  return (
    <div className="flex items-start justify-between gap-10">
      <h2 className="shrink-0 text-[26px] font-bold leading-snug text-gray-900">
        {toMonthTitle(invoice.billingMonth)}
        <br />
        클라우드 서비스({invoice.deploymentZone})
        <br />
        청구서
      </h2>
      <div className="flex w-full max-w-[640px] flex-col gap-3">
        <div className="flex gap-3">
          <SummaryCard label="보정 금액" value={formatKrwUnit(sumSignedAmounts(charge.adjustments))} />
          <SummaryCard label="이용 금액" value={formatKrwUnit(invoice.summary.usageAmount)} />
          <SummaryCard label="VAT" value={formatKrwUnit(invoice.summary.vatAmount)} />
        </div>
        <div className="flex flex-col gap-3 rounded border border-blue-500 px-4 py-3">
          <span className="text-xs font-medium text-blue-500">총 합계 (VAT 포함)</span>
          <span className="self-end text-[26px] font-bold text-blue-500">
            {formatKrwUnit(invoice.summary.totalAmount)}
          </span>
        </div>
      </div>
    </div>
  )
}
