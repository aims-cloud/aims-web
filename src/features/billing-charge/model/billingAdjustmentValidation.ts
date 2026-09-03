import type { BillingAdjustment, BillingAdjustmentDraft } from '../types/billingCharge'

/**
 * 금액 보정 입력 검증 — 순수 함수 (specs/015 R-5, FR-029/030).
 * 서버 규칙이 확인되면 이 함수만 바꿔 정책을 교체할 수 있게 분리한다(Clarifications).
 */

/** 0보다 큰 정수만 유효 — 0원 보정 불허(Clarifications). NaN·소수·음수 false. */
export function isValidAdjustmentAmount(value: number): boolean {
  return Number.isInteger(value) && value > 0
}

/** 금액 유효 + 사유 필수 → 제출 버튼 활성(FR-030). 첨부는 선택 사항이라 무관(FR-029). */
export function isAdjustmentDraftSubmittable(draft: BillingAdjustmentDraft): boolean {
  return isValidAdjustmentAmount(draft.amount) && draft.reason.trim() !== ''
}

/** 사유 부분 일치 검색(대소문자 무시 — FR-028). */
export function matchesAdjustmentSearch(adjustment: BillingAdjustment, keyword: string): boolean {
  const trimmed = keyword.trim()
  if (trimmed === '') return true
  return adjustment.reason.toLowerCase().includes(trimmed.toLowerCase())
}
