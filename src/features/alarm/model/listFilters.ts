import type {
  AlarmHistoryItemViewModel,
  AlarmPolicyViewModel,
  HistorySearchColumn,
  PolicySearchColumn,
} from '../types/alarm'

/**
 * 페이지 수준 사전 필터 (005 R-11b 선례 — Table globalFilterFn 대신 밖에서 좁힌다).
 * 모든 조건은 AND로 결합한다.
 */

export interface HistoryFilter {
  level: string | null // 'critical' | 'warning' | 'info' | null(전체)
  role: string | null
  deployZone: string | null
  /** 기간 프리셋 — 발생 일시 문자열 prefix (analyze U1: 캘린더 범위와 독립 AND) */
  periodPrefix: string | null
  /** 캘린더 범위 — 'YYYY-MM-DD' (Figma 미지정 상호작용: 프리셋과 독립 AND 적용) */
  rangeStart: string | null
  rangeEnd: string | null
  searchColumn: HistorySearchColumn
  keyword: string
}

export const EMPTY_HISTORY_FILTER: HistoryFilter = {
  level: null,
  role: null,
  deployZone: null,
  periodPrefix: null,
  rangeStart: null,
  rangeEnd: null,
  searchColumn: null,
  keyword: '',
}

/** '2026. 03. 16 12:35:40' → '2026-03-16' (fixture 고정 포맷 전제) */
function toIsoDate(occurredAtText: string): string {
  return occurredAtText.slice(0, 12).replaceAll('. ', '-')
}

export function matchesHistoryFilter(item: AlarmHistoryItemViewModel, filter: HistoryFilter): boolean {
  if (filter.level !== null && item.level !== filter.level) return false
  if (filter.role !== null && item.role !== filter.role) return false
  if (filter.deployZone !== null && item.deployZone !== filter.deployZone) return false
  if (filter.periodPrefix !== null && !item.occurredAtText.startsWith(filter.periodPrefix)) return false
  const isoDate = toIsoDate(item.occurredAtText)
  if (filter.rangeStart !== null && isoDate < filter.rangeStart) return false
  if (filter.rangeEnd !== null && isoDate > filter.rangeEnd) return false

  const keyword = filter.keyword.trim().toLowerCase()
  if (keyword === '') return true
  const haystack =
    filter.searchColumn === 'resourceName'
      ? [item.resourceName]
      : filter.searchColumn === 'policyName'
        ? [item.policyName]
        : [item.resourceName, item.policyName]
  return haystack.some((value) => value.toLowerCase().includes(keyword))
}

export interface PolicyFilter {
  role: string | null
  deployZone: string | null
  searchColumn: PolicySearchColumn
  keyword: string
}

export const EMPTY_POLICY_FILTER: PolicyFilter = {
  role: null,
  deployZone: null,
  searchColumn: null,
  keyword: '',
}

export function matchesPolicyFilter(policy: AlarmPolicyViewModel, filter: PolicyFilter): boolean {
  if (filter.role !== null && policy.role !== filter.role) return false
  if (filter.deployZone !== null && policy.deployZone !== filter.deployZone) return false

  const keyword = filter.keyword.trim().toLowerCase()
  if (keyword === '') return true
  const haystack =
    filter.searchColumn === 'name'
      ? [policy.name]
      : filter.searchColumn === 'creator'
        ? [policy.creator]
        : [policy.name, policy.creator]
  return haystack.some((value) => value.toLowerCase().includes(keyword))
}
