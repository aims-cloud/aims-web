import { PERIOD_USAGES } from '../mocks/periodUsages'
import { USAGES_BY_KIND } from '../mocks/resourceUsages'
import type { ResourceUsageRepository } from './resourceUsageRepository'

/** fixture 구현 — 읽기 전용이라 스냅샷 캐시·구독이 필요 없다(research R-7). */
export const fixtureResourceUsageRepository: ResourceUsageRepository = {
  listUsages(kind) {
    return USAGES_BY_KIND[kind]
  },
  listPeriodUsages(resourceId) {
    return PERIOD_USAGES.filter((row) => row.resourceId === resourceId)
  },
}
