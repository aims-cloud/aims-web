import { CATALOG_ITEMS, RESOURCE_PRICE_ITEMS } from '../mocks/priceItems'
import { INITIAL_PRICE_POLICIES } from '../mocks/pricePolicies'
import type { CatalogPrice, PricePolicy, PricePolicyDraft, ResourcePrice } from '../types/pricePolicy'
import type { PricePolicyRepository } from './pricePolicyRepository'

/**
 * 세션 메모리 fixture 구현 (012 integrated-report 선례 — specs/014 research R-3).
 * 변경 시 배열을 교체해 새 참조를 만들고 구독자에게 알린다 —
 * useSyncExternalStore가 참조 비교로 리렌더를 결정한다.
 */

function toDateText(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function toFullText(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `${toDateText(date)} ${hh}:${mm}:${ss}`
}

/** draft 가격을 고정 항목 순서(FR-024)에 맞춰 도메인 행으로 변환한다. */
function toResourcePrices(draft: PricePolicyDraft): ResourcePrice[] {
  return RESOURCE_PRICE_ITEMS.map((item) => ({
    ...item,
    hourlyPrice: draft.resourcePrices.find((p) => p.resourceType === item.resourceType)?.hourlyPrice ?? 0,
  }))
}

function toCatalogPrices(draft: PricePolicyDraft): CatalogPrice[] {
  return CATALOG_ITEMS.map((item) => ({
    ...item,
    hourlyPrice: draft.catalogPrices.find((p) => p.catalogId === item.catalogId)?.hourlyPrice ?? 0,
  }))
}

let policies: PricePolicy[] = [...INITIAL_PRICE_POLICIES]
const listeners = new Set<() => void>()

function emitChange(next: PricePolicy[]) {
  policies = next
  listeners.forEach((listener) => listener())
}

export const fixturePricePolicyRepository: PricePolicyRepository = {
  listPolicies() {
    return policies
  },

  getPolicyById(id) {
    return policies.find((policy) => policy.id === id) ?? null
  },

  createPolicy(draft) {
    // isDraftSubmittable 통과를 전제하지만 타입상 null 가능 필드는 방어적으로 좁힌다.
    if (draft.effectiveDate === null) {
      throw new Error('createPolicy는 검증을 통과한 draft만 받는다')
    }
    const now = new Date()
    const policy: PricePolicy = {
      id: `price-policy-${now.getTime()}`,
      // 임시 이름 — 실제 이름 생성 규칙은 향후 API 계약 범위(Clarifications)
      name: `가격 정책 ${toDateText(now)}`,
      effectiveDate: toDateText(draft.effectiveDate),
      creator: '관리자',
      createdAt: toFullText(now),
      resourcePrices: toResourcePrices(draft),
      catalogPrices: toCatalogPrices(draft),
    }
    emitChange([policy, ...policies])
    return policy
  },

  updatePolicy(id, draft) {
    const existing = policies.find((policy) => policy.id === id)
    if (!existing) return null
    if (draft.effectiveDate === null) {
      throw new Error('updatePolicy는 검증을 통과한 draft만 받는다')
    }
    // 적용일·가격만 갱신 — 이름은 편집하지 않는다(FR-016).
    const updated: PricePolicy = {
      ...existing,
      effectiveDate: toDateText(draft.effectiveDate),
      resourcePrices: toResourcePrices(draft),
      catalogPrices: toCatalogPrices(draft),
    }
    emitChange(policies.map((policy) => (policy.id === id ? updated : policy)))
    return updated
  },

  removePolicy(id) {
    emitChange(policies.filter((policy) => policy.id !== id))
  },

  subscribe(listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
