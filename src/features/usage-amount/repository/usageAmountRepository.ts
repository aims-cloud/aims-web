import type { UsageAmountDetail, UsageAmountSummary } from '../types/usageAmount'

/**
 * 이용 금액 현황 데이터 경계 (specs/016 contracts C-1).
 * 동기·읽기 전용 인터페이스 — CRUD·구독이 없어 subscribe도 두지 않는다(013 선례).
 * 가짜 Promise·지연·네트워크 흉내를 만들지 않는다(FR-024).
 * API 전환 시 이 인터페이스를 async로 바꾸고 TanStack Query를 붙이는 것은 그 시점의 변경.
 */
export interface UsageAmountRepository {
  /** 안정 스냅샷 — 항상 같은 배열 참조를 반환한다 */
  listSummaries(): UsageAmountSummary[]
  getDetail(scopeId: string): UsageAmountDetail | null
}
