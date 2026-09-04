import type { PhysicalAsset, PhysicalAssetDraft } from '../types/physicalAsset'

/**
 * 물리 자산 데이터 경계 (specs/020 FR-017, contracts/physical-asset-repository.md).
 * 자산·자식 관계는 flat 목록의 parentId로 동일 repository에서 관리한다.
 * 자식 존재 검사(삭제 차단)는 호출측(UI) 책임 — repository는 단순 제거만 한다.
 * API 연동 시 페이지의 단일 주입 지점 한 줄만 교체한다.
 */
export interface PhysicalAssetRepository {
  list(): PhysicalAsset[]
  create(draft: PhysicalAssetDraft): PhysicalAsset
  update(id: string, draft: PhysicalAssetDraft): PhysicalAsset | undefined
  remove(id: string): void
  subscribe(listener: () => void): () => void
}
