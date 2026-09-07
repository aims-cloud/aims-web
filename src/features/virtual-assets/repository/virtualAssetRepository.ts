import type { VirtualizationAsset } from '../types/virtualAsset'

/**
 * 가상화 자산 데이터 접근 경계 (specs/021 contracts/virtual-asset-repository.md C-1).
 * 목록 조회만 제공한다 — 생성·편집·삭제는 범위 밖. API 구현은 이 interface를
 * 구현하고 VirtualAssetPage의 주입 상수 한 줄만 교체한다(C-3).
 */
export interface VirtualAssetRepository {
  /** 현재 목록. 데이터가 바뀌지 않았으면 동일 참조를 반환해야 한다(useSyncExternalStore). */
  list(): VirtualizationAsset[]
  /** 변경 구독 — 해제 함수를 반환한다. */
  subscribe(listener: () => void): () => void
}
