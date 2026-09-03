import { USAGE_AMOUNT_DETAILS } from '../mocks/usageAmountDetails'
import { USAGE_AMOUNT_SUMMARIES } from '../mocks/usageAmounts'
import type { UsageAmountRepository } from './usageAmountRepository'

/** 읽기 전용 fixture 구현 (013 선례 — specs/016 research R-3). */
export const fixtureUsageAmountRepository: UsageAmountRepository = {
  listSummaries() {
    return USAGE_AMOUNT_SUMMARIES
  },

  getDetail(scopeId) {
    return USAGE_AMOUNT_DETAILS.find((detail) => detail.scopeId === scopeId) ?? null
  },
}
