import type { RackLayout } from '../types/rackLayout'

/**
 * 필터·검색 규칙 단일 관리 (specs/019 FR-003~006, data-model §3).
 * 옵션은 repository 데이터에서 파생하고, 종속 초기화 규칙은 이 모듈에만 둔다.
 */

export interface RackFilter {
  classification: string | null
  place: string | null
  floor: string | null
  zone: string | null
  row: string | null
  position: string | null
}

/** 물리 위치 종속 계층 — 장소 > 층 > 구역 > 열 > 위치(FR-004). */
export const LOCATION_FILTER_ORDER = ['place', 'floor', 'zone', 'row', 'position'] as const
export type LocationFilterKey = (typeof LOCATION_FILTER_ORDER)[number]

export const EMPTY_RACK_FILTER: RackFilter = {
  classification: null,
  place: null,
  floor: null,
  zone: null,
  row: null,
  position: null,
}

/** 위치 필터 변경 — 해당 key 설정 + 하위 필터 전부 초기화(FR-004 단일 관리). */
export function applyLocationChange(
  filter: RackFilter,
  key: LocationFilterKey,
  value: string | null,
): RackFilter {
  const next: RackFilter = { ...filter, [key]: value }
  const keyIndex = LOCATION_FILTER_ORDER.indexOf(key)
  LOCATION_FILTER_ORDER.slice(keyIndex + 1).forEach((childKey) => {
    next[childKey] = null
  })
  return next
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b))
}

/** 분류 옵션 — 랙 데이터 파생(독립 필터). */
export function classificationOptions(racks: RackLayout[]): string[] {
  return uniqueSorted(racks.map((rack) => rack.classification))
}

/** 위치 옵션 — 상위 계층 선택과 일치하는 랙들의 고유값 파생(FR-004). */
export function locationOptionsFor(
  racks: RackLayout[],
  filter: RackFilter,
  key: LocationFilterKey,
): string[] {
  const keyIndex = LOCATION_FILTER_ORDER.indexOf(key)
  const parents = LOCATION_FILTER_ORDER.slice(0, keyIndex)
  const scoped = racks.filter((rack) =>
    parents.every((parentKey) => {
      const selected = filter[parentKey]
      return selected === null || rack[parentKey] === selected
    }),
  )
  return uniqueSorted(scoped.map((rack) => rack[key]))
}

/** 선택된 모든 조건 AND + 검색(랙 이름·실장 장비명 부분 일치, 대소문자 무시 — FR-005/006). */
export function matchesRackFilter(rack: RackLayout, filter: RackFilter, keyword: string): boolean {
  if (filter.classification !== null && rack.classification !== filter.classification) return false
  for (const key of LOCATION_FILTER_ORDER) {
    const selected = filter[key]
    if (selected !== null && rack[key] !== selected) return false
  }

  const query = keyword.trim().toLowerCase()
  if (query === '') return true
  if (rack.name.toLowerCase().includes(query)) return true
  return rack.devices.some((device) => device.name.toLowerCase().includes(query))
}
