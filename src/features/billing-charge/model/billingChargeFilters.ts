import type { BillingCharge } from '../types/billingCharge'
import { toMonthText } from './billingChargePresentation'

/**
 * 목록 필터 — 청구 년월 선택 AND 배포영역 부분 일치(대소문자 무시, FR-006/007).
 * 필터링은 Table 밖(페이지)에서 사전 수행한다(011/014 선례).
 */
export function matchesBillingChargeFilter(
  charge: BillingCharge,
  month: Date | null,
  keyword: string,
): boolean {
  if (month !== null && charge.billingMonth !== toMonthText(month)) return false
  const trimmed = keyword.trim()
  if (trimmed === '') return true
  return charge.deploymentZone.toLowerCase().includes(trimmed.toLowerCase())
}
