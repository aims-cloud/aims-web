import type { IpDraftRow, PhysicalAsset, PhysicalAssetDraft } from '../types/physicalAsset'

/**
 * 폼 검증·관계 검사 순수 함수 (specs/020 FR-014/016, data-model §4).
 * required 검증은 없다(FR-013 — Figma에 필수 표시 없음). 숫자는 NumberField
 * min 0 보정, 날짜는 DateField가 유효값만 반환하므로 형식 오류는 IP 쌍뿐이다.
 */

/** IP 행 쌍 완전성 — 한쪽만 입력된 행은 오류(FR-015). */
export function isIpRowInvalid(row: IpDraftRow): boolean {
  const hasType = row.ipType.trim() !== ''
  const hasAddress = row.ipAddress.trim() !== ''
  return hasType !== hasAddress
}

/** 형식 오류 존재 여부 — 저장 버튼 비활성 조건(FR-016). */
export function hasFormatErrors(draft: PhysicalAssetDraft): boolean {
  return draft.ips.some(isIpRowInvalid)
}

/**
 * 자산 id의 모든 하위 자산 id(BFS) — 편집 시 자기 자신과 함께 상위자산
 * 후보에서 제외해 순환 참조를 방지한다(FR-014).
 */
export function descendantIds(assets: PhysicalAsset[], id: string): Set<string> {
  const result = new Set<string>()
  let frontier = [id]
  while (frontier.length > 0) {
    const next: string[] = []
    for (const asset of assets) {
      if (asset.parentId !== null && frontier.includes(asset.parentId) && !result.has(asset.id)) {
        result.add(asset.id)
        next.push(asset.id)
      }
    }
    frontier = next
  }
  return result
}

/** 자식 보유 여부 — 자식이 있는 자산은 삭제할 수 없다(FR-010). */
export function hasChildren(assets: PhysicalAsset[], id: string): boolean {
  return assets.some((asset) => asset.parentId === id)
}
