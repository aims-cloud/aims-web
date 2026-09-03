import type { PricePolicyDraft } from '../types/pricePolicy'

/**
 * 가격 정책 입력 검증 — 순수 함수 (specs/014 R-5, FR-011/012).
 * 오류 판단·문구는 호출부 책임이라는 NumberField 명세(NUM-FEEDBACK-ERROR)에 따라
 * 유효성은 전부 여기서 판단하고 컴포넌트는 결과만 표시한다.
 */

/**
 * 0 이상의 정수만 유효하다(Clarifications) — 0은 유효한 가격.
 * NaN(빈·'-' 단독 입력)·Infinity·소수·음수는 Number.isInteger/비교에서 걸러진다.
 */
export function isValidPrice(value: number): boolean {
  return Number.isInteger(value) && value >= 0
}

/** 적용일 필수 + 모든 가격 유효 → 생성/확인 버튼 활성(FR-012).
 * 과거 날짜 금지·정책 기간 충돌 검증은 하지 않는다(API 연동 범위 — Clarifications). */
export function isDraftSubmittable(draft: PricePolicyDraft): boolean {
  return (
    draft.effectiveDate !== null &&
    draft.resourcePrices.every((price) => isValidPrice(price.hourlyPrice)) &&
    draft.catalogPrices.every((price) => isValidPrice(price.hourlyPrice))
  )
}
