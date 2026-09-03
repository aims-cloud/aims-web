import type { ResourceUsageItem, ResourceUsageKind } from '../types/resourceUsage'
import { USAGES_BY_KIND } from '../mocks/resourceUsages'

/**
 * 탭별 필터 모델 (FR-012~015, research R-5).
 * 'all'/null/빈 검색어는 통과, 복수 조건은 AND, 이름 검색은 대소문자 무시 부분 일치.
 */
export interface ResourceUsageFilter {
  resource: string
  zone: string
  tag: string
  dateSetting: string
  /** 단일 YYYY-MM-DD — observedDate 일치(Clarifications: 기간 범위 아님) */
  date: string | null
  keyword: string
}

export const EMPTY_USAGE_FILTER: ResourceUsageFilter = {
  resource: 'all',
  zone: 'all',
  tag: 'all',
  dateSetting: 'all',
  date: null,
  keyword: '',
}

export function matchesUsageFilter(item: ResourceUsageItem, filter: ResourceUsageFilter): boolean {
  if (filter.resource !== 'all' && item.resourceType !== filter.resource) return false
  if (filter.zone !== 'all' && item.deploymentZone !== filter.zone) return false
  if (filter.tag !== 'all' && !item.tags.includes(filter.tag)) return false
  // 날짜 설정 옵션은 '전체' 1개뿐(옵션 집합 미확정 — R-5)이라 필터링에 영향 없음
  if (filter.date !== null && item.observedDate !== filter.date) return false
  const keyword = filter.keyword.trim().toLowerCase()
  if (keyword !== '' && !item.displayName.toLowerCase().includes(keyword)) return false
  return true
}

export interface OptionItem {
  label: string
  value: string
}

const ALL_OPTION: OptionItem = { value: 'all', label: '전체' }

function uniqueOptions(values: string[]): OptionItem[] {
  return [ALL_OPTION, ...Array.from(new Set(values)).map((value) => ({ value, label: value }))]
}

/** Select 옵션 — fixture 유니크 값 + '전체'(010 PERIOD_OPTIONS 패턴) */
export function resourceOptionsFor(kind: ResourceUsageKind): OptionItem[] {
  return uniqueOptions(USAGES_BY_KIND[kind].map((item) => item.resourceType))
}

export function zoneOptionsFor(kind: ResourceUsageKind): OptionItem[] {
  return uniqueOptions(USAGES_BY_KIND[kind].map((item) => item.deploymentZone))
}

export function tagOptionsFor(kind: ResourceUsageKind): OptionItem[] {
  return uniqueOptions(USAGES_BY_KIND[kind].flatMap((item) => item.tags))
}

/**
 * '날짜 설정' 옵션 — Figma에 옵션 목록이 미노출이라 추측하지 않고 '전체' 1개만 둔다
 * (Clarifications·R-5). 실제 옵션 확보 시 이 상수만 교체한다.
 */
export const DATE_SETTING_OPTIONS: OptionItem[] = [ALL_OPTION]
