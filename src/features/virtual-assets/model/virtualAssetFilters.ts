import type { VirtualizationAsset, VirtualizationAssetCategory } from '../types/virtualAsset'

/** 검색 대상 — 상위 자산 필드만(specs/021 Clarifications, FR-004). */
export type SearchField = 'hostName' | 'alias' | 'serialNumber'

export const SEARCH_FIELD_OPTIONS: { value: SearchField; label: string }[] = [
  { value: 'hostName', label: '호스트명' },
  { value: 'alias', label: '별칭' },
  { value: 'serialNumber', label: '시리얼 넘버' },
]

export const CATEGORY_LABELS: Record<VirtualizationAssetCategory, string> = {
  server: '서버 가상화',
  desktop: '데스크톱 가상화',
}

/** 분류 필터 값 — 'all'은 필터 없음(기본값, FR-003). */
export type CategoryFilter = 'all' | VirtualizationAssetCategory

export interface CategoryOption {
  value: CategoryFilter
  label: string
}

export const CATEGORY_ALL_OPTION: CategoryOption = { value: 'all', label: '전체' }

/** '전체' + 데이터에 존재하는 분류(등장 순서 유지) — 임의 분류 체계를 만들지 않는다(FR-003). */
export function categoryOptions(assets: VirtualizationAsset[]): CategoryOption[] {
  const seen = new Set<VirtualizationAssetCategory>()
  const options: CategoryOption[] = [CATEGORY_ALL_OPTION]
  for (const asset of assets) {
    if (!seen.has(asset.category)) {
      seen.add(asset.category)
      options.push({ value: asset.category, label: CATEGORY_LABELS[asset.category] })
    }
  }
  return options
}

/**
 * 분류 AND 검색(부분 일치·대소문자 무시) — 상위 자산 필드만 대상(FR-009~011).
 * 공백만 있는 검색어는 검색 없음으로 처리한다(Edge Case).
 */
export function filterVirtualAssets(
  assets: VirtualizationAsset[],
  category: CategoryFilter,
  field: SearchField,
  keyword: string,
): VirtualizationAsset[] {
  const query = keyword.trim().toLowerCase()
  return assets.filter((asset) => {
    if (category !== 'all' && asset.category !== category) return false
    if (query === '') return true
    return asset[field].toLowerCase().includes(query)
  })
}
