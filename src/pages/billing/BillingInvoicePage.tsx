import { useSyncExternalStore } from 'react'
import { Link, useParams } from 'react-router-dom'
import InvoiceDocument from '../../features/billing-charge/components/InvoiceDocument'
import { fixtureBillingChargeRepository } from '../../features/billing-charge/repository/fixtureBillingChargeRepository'
import type { BillingChargeRepository } from '../../features/billing-charge/repository/billingChargeRepository'
import ContentCard from '../../shared/components/ContentCard'

/** 단일 주입 지점 — API 전환 시 이 한 줄만 교체한다(FR-037, contracts C-1). */
const billingChargeRepository: BillingChargeRepository = fixtureBillingChargeRepository

/**
 * 청구서 (Figma 10:111216, specs/015 US5).
 * 구독으로 같은 세션의 보정 변경이 요약 카드(보정 금액 파생)에 즉시 반영된다.
 * 이용 금액·VAT·총 합계는 fixture 권위값 표시(R-6).
 */
export default function BillingInvoicePage() {
  const { chargeId } = useParams()
  const charges = useSyncExternalStore(
    billingChargeRepository.subscribe,
    billingChargeRepository.listCharges,
  )

  const charge = charges.find((item) => item.id === chargeId) ?? null
  const invoice = chargeId !== undefined ? billingChargeRepository.getInvoice(chargeId) : null

  if (charge === null || invoice === null) {
    return (
      <div className="flex flex-col items-start gap-3 px-6 pb-6">
        <p className="text-[13px] text-gray-600">존재하지 않는 청구서입니다.</p>
        <Link to="/billing/charge" className="text-[13px] text-status-positive underline">
          청구 금액 목록으로 이동
        </Link>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">
      <ContentCard title="청구서">
        <InvoiceDocument charge={charge} invoice={invoice} />
      </ContentCard>
    </div>
  )
}
