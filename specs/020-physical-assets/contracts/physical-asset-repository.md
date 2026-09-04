# Repository Contract: PhysicalAssetRepository (020-physical-assets)

**Date**: 2026-09-04 | **Source**: spec.md FR-017, data-model.md §6

## C-1. Interface

```ts
export interface PhysicalAssetRepository {
  /** 전체 자산(flat — top-level과 하위 모두). 관계는 parentId로 표현 */
  list(): PhysicalAsset[]
  /** draft를 자산으로 추가(id 카운터 발급) — 즉시 목록 반영 */
  create(draft: PhysicalAssetDraft): PhysicalAsset
  /** 기존 자산 갱신(id·systemType 유지) — 없으면 undefined */
  update(id: string, draft: PhysicalAssetDraft): PhysicalAsset | undefined
  /** 자산 제거 — 자식 존재 검사는 호출측(UI) 책임(FR-010 안내), repository는 단순 제거 */
  remove(id: string): void
  /** 변경 구독 — useSyncExternalStore용(목록·확장 하위 데이터 동시 갱신) */
  subscribe(listener: () => void): () => void
}
```

## C-2. 구현 규약 (fixturePhysicalAssetRepository)

- 모듈 `let assets` + `Set<listener>` + emitChange(015/017 선례). `list()`는 안정 참조 반환(변경 시에만 새 배열) — useSyncExternalStore 호환.
- 자산·자식 관계는 동일 repository의 flat 목록에서 parentId로 관리(FR-017) — childrenById 파생은 model selector 소관.
- id는 `asset-${counter}` 결정적 발급(Math.random·현재 시각 금지, FR-018).
- create/update 입력은 mapper가 빈 반복 행을 이미 제거한 draft — repository는 재검증하지 않는다(검증은 UI·model 소관).
- remove는 연쇄 삭제하지 않는다 — 자식 있는 자산의 삭제 차단은 UI가 `hasChildren`으로 선행 처리(FR-010).

## C-3. 주입 규약

- 페이지 상단 단일 주입 1줄: `const physicalAssetRepository: PhysicalAssetRepository = fixturePhysicalAssetRepository` + "단일 주입 지점 — API 전환 시 이 한 줄만 교체한다" 주석.
- 컴포넌트는 props로만 데이터 수신 — fixture 배열 직접 import 금지(FR-017).
