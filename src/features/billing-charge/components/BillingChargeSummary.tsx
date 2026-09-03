import KeyValueTable from '../../../shared/components/KeyValueTable'
import { chargeSummaryItems } from '../model/billingChargePresentation'
import type { BillingCharge } from '../types/billingCharge'

interface BillingChargeSummaryProps {
  charge: BillingCharge
}

/**
 * 청구 금액 기본 정보 (Figma 10:108733 하단 상세 탭·26:79216 상세 카드 공용).
 * 7항목 홀수라 마지막 상태 행이 전체 폭을 차지한다(fullWidthLastRow — R-1c).
 * 보정 금액은 보정 목록 합계 파생, 나머지 금액은 fixture 권위값(R-6).
 */
export default function BillingChargeSummary({ charge }: BillingChargeSummaryProps) {
  return <KeyValueTable items={chargeSummaryItems(charge)} fullWidthLastRow />
}
