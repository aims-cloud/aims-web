import type { RackSummary } from '../types/rackLayout'

/**
 * 필터·검색 규칙 단일 관리 (specs/019 FR-003~006, data-model §13).
 *
 * RACK-LAYOUT-API-UI-DIFF-005: 필터 키를 API 쿼리 파라미터명과 1:1로 맞춘다
 * (분류=category, 장소=location, 층=floorNo, 구역=zoneName, 열=rowNo, 위치=positionNo).
 * RACK-LAYOUT-API-UI-DIFF-006: 옵션·계층 조회 endpoint 가 없어 옵션은 무필터 랙 목록에서 파생한다.
 */

export interface RackFilter {
  category: string | null
  location: string | null
  floorNo: string | null
  zoneName: string | null
  rowNo: string | null
  positionNo: string | null
}

/** 물리 위치 종속 계층 — 장소 > 층 > 구역 > 열 > 위치(FR-004). */
export const LOCATION_FILTER_ORDER = ['location', 'floorNo', 'zoneName', 'rowNo', 'positionNo'] as const
export type LocationFilterKey = (typeof LOCATION_FILTER_ORDER)[number]

export const EMPTY_RACK_FILTER: RackFilter = {
  category: null,
  location: null,
  floorNo: null,
  zoneName: null,
  rowNo: null,
  positionNo: null,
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
  // 값이 비어 온 필드는 선택할 수 없는 옵션이라 제외한다(서버 값이 없는 것을 만들어내지 않는다).
  return [...new Set(values.filter((value) => value !== ''))].sort((a, b) => a.localeCompare(b))
}

/** 분류 옵션 — 랙 목록 파생(독립 필터). */
export function classificationOptions(racks: RackSummary[]): string[] {
  return uniqueSorted(racks.map((rack) => rack.category))
}

/** 위치 옵션 — 상위 계층 선택과 일치하는 랙들의 고유값 파생(FR-004). */
export function locationOptionsFor(
  racks: RackSummary[],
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

/**
 * 선택된 모든 조건 AND + 검색(랙 이름·실장 장비명 부분 일치, 대소문자 무시 — FR-005/006).
 *
 * RACK-LAYOUT-API-UI-DIFF-008: 서버에 keyword 파라미터가 없어 클라이언트에서 매칭한다.
 * 랙 이름은 목록 응답으로 항상 전체 판정이 가능하지만, 장비명은 조회된 layout 에만 있으므로
 * 호출자가 해당 랙의 장비명 목록을 넘긴다(미로딩 랙은 빈 배열 → 이름만으로 판정).
 * 미로딩 랙이 남아 있는 동안 화면은 "결과 미확정" 안내를 표시한다 — 일부 랙만 검색한 결과를
 * 전체 검색 결과처럼 보여주지 않는다(Clarification 2026-09-17).
 */
export function matchesRackFilter(
  rack: RackSummary,
  filter: RackFilter,
  keyword: string,
  deviceNames: string[],
): boolean {
  if (filter.category !== null && rack.category !== filter.category) return false
  for (const key of LOCATION_FILTER_ORDER) {
    const selected = filter[key]
    if (selected !== null && rack[key] !== selected) return false
  }

  const query = keyword.trim().toLowerCase()
  if (query === '') return true
  if (rack.name.toLowerCase().includes(query)) return true
  return deviceNames.some((name) => name.toLowerCase().includes(query))
}
