# Contract: VirtualAssetRepository

파일: `src/features/virtual-assets/repository/virtualAssetRepository.ts` (interface) · `fixtureVirtualAssetRepository.ts` (구현)

## C-1. Interface

```ts
import type { VirtualizationAsset } from '../types/virtualAsset'

export interface VirtualAssetRepository {
  list(): VirtualizationAsset[]
  subscribe(listener: () => void): () => void
}
```

- `list()`는 동기. 반환 배열은 **데이터가 바뀌지 않는 한 동일 참조**여야 한다(`useSyncExternalStore` getSnapshot 규약, 무한 렌더 방지).
- `subscribe()`는 변경 알림 등록 후 해제 함수를 반환한다. 변경이 없는 구현은 빈 함수를 반환해도 된다.
- 생성·편집·삭제 메서드는 두지 않는다(spec Out of Scope). API 연동 시 필요하면 이 interface에 추가한다.

## C-2. Fixture 구현 규약

- 모듈 상수 `VIRTUAL_ASSETS: readonly VirtualizationAsset[]`를 `list()`가 그대로 반환한다.
- `subscribe()`는 `() => () => {}` — 리스너를 저장하지 않는다(세션 내 변경 없음).
- `virtualServerCount`는 `virtualServers.length`로 파생하는 헬퍼(`asset({ ..., virtualServers })`)로 생성한다.
- 금지: `Math.random`, `Date`, `fetch`, `axios`, `localStorage`, URL 문자열.
- fixture 배열은 `export`하지 않는다 — 소비자는 반드시 repository 객체를 통해 접근한다(FR-020).

## C-3. 주입 규약

- `src/pages/VirtualAssetPage.tsx` 상단 단일 상수:
  ```ts
  const virtualAssetRepository: VirtualAssetRepository = fixtureVirtualAssetRepository
  ```
  API 전환 시 이 한 줄만 교체한다.
- 소비: `const assets = useSyncExternalStore(virtualAssetRepository.subscribe, virtualAssetRepository.list)`.
- `features/virtual-assets/components/**`·`model/**`은 repository 모듈을 import하지 않는다(props로 데이터 수신).

## C-4. API 전환 시 기대 동작 (참고, 구현 범위 밖)

- `list()`는 마지막으로 수신한 스냅샷을 반환하고, 응답 도착 시 `subscribe` 리스너에 알린다.
- 새로고침(refreshKey 재마운트)은 `list()` 재호출 → API 구현은 이 시점에 재조회를 트리거할 수 있다.

---

## [Phase 2 폐기] 2026-09-14

이 계약은 **API 연동(Phase 2)에서 폐기**된다 — `VirtualAssetRepository` interface와 fixture 구현을 삭제하고 `features/virtual-assets/api/*` + TanStack Query 훅으로 대체한다(VIRTUAL-ASSET-API-UI-DIFF-001).

- C-4 "API 전환 시 기대 동작"은 실행되지 않는다: 실제 계약이 **호스트 목록 + 호스트별 VM 목록 2단 조회**라 단일 `list()` 스냅샷 모델과 맞지 않는다(DIFF-008).
- 서버 데이터는 Query 캐시가 단일 출처이며 `useSyncExternalStore` 소비는 제거한다(DIFF-019).
- 새 계약: [api-contract.md](./api-contract.md) · 차이·결정: [../api-ui-differences.md](../api-ui-differences.md)

Phase 1 이력 보존을 위해 문서는 남긴다.
