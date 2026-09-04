import type { RackLayout } from '../types/rackLayout'

/**
 * 랙실장도 데이터 경계 (specs/019 FR-021, data-model §7).
 * 동기·읽기 전용 — CRUD·구독이 없어 subscribe도 두지 않는다(013/016/018 선례).
 * 필터 옵션은 listRacks() 결과에서 파생한다(rackLayoutFilters).
 * API 연동 시 페이지의 단일 주입 지점 한 줄만 교체한다.
 */
export interface RackLayoutRepository {
  listRacks(): RackLayout[]
}
