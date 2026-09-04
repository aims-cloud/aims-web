import type {
  OptimizationResourceNode,
  ResourceOptimizationDiagnosis,
} from '../types/resourceOptimization'

/**
 * 자원 최적화 진단 데이터 경계 (specs/018 FR-023, data-model §7).
 * 동기·읽기 전용 — CRUD·구독이 없어 subscribe도 두지 않는다(013/016 선례).
 * API 연동 시 각 페이지의 단일 주입 지점 한 줄만 교체한다.
 */
export interface ResourceOptimizationRepository {
  /** 분류 트리 전체(flat parentId) */
  getResourceTree(): OptimizationResourceNode[]
  /** 자원별 진단 결과 — 없으면 null(no-diagnosis 방어, FR 상태) */
  getDiagnosis(resourceId: string): ResourceOptimizationDiagnosis | null
  /** 초기 선택 — fixture가 지정한 첫 진단 가능 leaf(cm-nfs, FR-002) */
  getDefaultResourceId(): string
}
