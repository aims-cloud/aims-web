import type { PhysicalAsset } from '../types/physicalAsset'

/**
 * 검색·부모/자식 결과 계산 순수 함수 (specs/020 FR-007, ui-contract §5).
 * top-level 목록과 parentId 관계를 분리해 다룬다.
 */

export type SearchField = 'name' | 'serialNumber'

export const SEARCH_FIELD_OPTIONS: { label: string; value: SearchField }[] = [
  { label: '자산명', value: 'name' },
  { label: '시리얼 넘버', value: 'serialNumber' },
]

function fieldValue(asset: PhysicalAsset, field: SearchField): string {
  return field === 'name' ? asset.name : asset.equipment.serialNumber
}

function matches(asset: PhysicalAsset, field: SearchField, query: string): boolean {
  return fieldValue(asset, field).toLowerCase().includes(query)
}

export function childrenById(assets: PhysicalAsset[]): Map<string, PhysicalAsset[]> {
  const map = new Map<string, PhysicalAsset[]>()
  assets.forEach((asset) => {
    if (asset.parentId === null) return
    const siblings = map.get(asset.parentId) ?? []
    siblings.push(asset)
    map.set(asset.parentId, siblings)
  })
  return map
}

export interface AssetTreeFilterResult {
  /** 표시할 top-level 자산 */
  topAssets: PhysicalAsset[]
  /** top id → 펼침 시 표시할 하위 자산(검색 시 일치 하위만 — FR-007) */
  visibleChildrenById: Map<string, PhysicalAsset[]>
}

/**
 * 상위 일치 → 상위 표시 + 하위 전체 유지.
 * 하위만 일치 → 상위 표시 + 일치한 하위만 표시.
 */
export function filterAssetTree(
  assets: PhysicalAsset[],
  field: SearchField,
  keyword: string,
): AssetTreeFilterResult {
  const allChildren = childrenById(assets)
  const tops = assets.filter((asset) => asset.parentId === null)
  const query = keyword.trim().toLowerCase()

  if (query === '') {
    return { topAssets: tops, visibleChildrenById: allChildren }
  }

  const topAssets: PhysicalAsset[] = []
  const visibleChildrenById = new Map<string, PhysicalAsset[]>()
  tops.forEach((top) => {
    const children = allChildren.get(top.id) ?? []
    if (matches(top, field, query)) {
      topAssets.push(top)
      visibleChildrenById.set(top.id, children)
      return
    }
    const matchedChildren = children.filter((child) => matches(child, field, query))
    if (matchedChildren.length > 0) {
      topAssets.push(top)
      visibleChildrenById.set(top.id, matchedChildren)
    }
  })
  return { topAssets, visibleChildrenById }
}
