import type { UsageAmountSummary } from '../types/usageAmount'

/**
 * 배포영역 이름 부분 일치 검색 — 대소문자 무시(FR-005).
 * 필터링은 Table 밖(페이지)에서 사전 수행한다(011~015 선례).
 */
export function matchesUsageAmountSearch(summary: UsageAmountSummary, keyword: string): boolean {
  const trimmed = keyword.trim()
  if (trimmed === '') return true
  return summary.deploymentZone.toLowerCase().includes(trimmed.toLowerCase())
}
