import type { PricePolicy, PricePolicyDraft } from '../types/pricePolicy'

/**
 * 가격 정책 데이터 경계 (specs/014 contracts C-1).
 * 동기 인터페이스 + 구독 — 가짜 Promise·지연·네트워크 흉내를 만들지 않는다(FR-023).
 * API 전환 시 이 인터페이스를 async로 바꾸고 TanStack Query를 붙이는 것은 그 시점의 변경.
 * 생성/수정/삭제는 세션 메모리에서만 반영되며 새로고침 유지는 보장하지 않는다.
 */
export interface PricePolicyRepository {
  /** 안정 스냅샷 — 변경 전까지 같은 배열 참조를 반환한다(useSyncExternalStore 요건) */
  listPolicies(): PricePolicy[]
  getPolicyById(id: string): PricePolicy | null
  /**
   * draft는 isDraftSubmittable 통과 상태를 전제한다 — 새 정책을 목록 맨 앞에 추가.
   * 이름은 "가격 정책 YYYY-MM-DD"로 임시 생성한다(Clarifications — 실제 규칙은 API 계약 범위).
   */
  createPolicy(draft: PricePolicyDraft): PricePolicy
  /** 적용일·가격만 갱신하고 이름·생성자·생성 일시는 유지한다(FR-016). 미존재 시 null */
  updatePolicy(id: string, draft: PricePolicyDraft): PricePolicy | null
  removePolicy(id: string): void
  subscribe(listener: () => void): () => void
}
