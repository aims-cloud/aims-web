import type { PricePolicy } from '../types/pricePolicy'

/**
 * 정책 이름 부분 일치 검색 — 대소문자 무시(FR-005).
 * 필터링은 Table 밖(페이지)에서 사전 수행한다(011/005 선례 — research R-3).
 */
export function matchesPricePolicySearch(policy: PricePolicy, keyword: string): boolean {
  const trimmed = keyword.trim()
  if (trimmed === '') return true
  return policy.name.toLowerCase().includes(trimmed.toLowerCase())
}
