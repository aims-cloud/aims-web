import type {
  BillingAdjustment,
  BillingAdjustmentDraft,
  BillingCharge,
  Invoice,
} from '../types/billingCharge'

/**
 * 청구 금액 데이터 경계 (specs/015 contracts C-1).
 * 동기 인터페이스 + 구독 — 가짜 Promise·지연·네트워크 흉내를 만들지 않는다(FR-037).
 * API 전환 시 이 인터페이스를 async로 바꾸고 TanStack Query를 붙이는 것은 그 시점의 변경.
 *
 * 권위값 불변(R-6): usageAmount·vatAmount·finalAmount·Invoice.summary는 어떤 변경
 * 경로(보정 CRUD·확정)에서도 재계산·수정하지 않는다. 화면의 보정 금액은
 * sumSignedAmounts 파생이다. 변경은 세션 메모리에만 반영되며 새로고침 유지는 보장하지 않는다.
 */
export interface BillingChargeRepository {
  /** 안정 스냅샷 — 변경 전까지 같은 배열 참조를 반환한다(useSyncExternalStore 요건) */
  listCharges(): BillingCharge[]
  getChargeById(id: string): BillingCharge | null
  /** 읽기 전용 청구서 — 미존재 청구는 null */
  getInvoice(chargeId: string): Invoice | null
  /** 상태만 confirmed로 변경(권위값 불변). 이미 확정이면 변경 없이 그대로 반환 */
  confirmCharge(id: string): BillingCharge | null
  /** draft는 isAdjustmentDraftSubmittable 통과 전제. 확정 청구는 무시(null) — UI가 선행 차단 */
  createAdjustment(chargeId: string, draft: BillingAdjustmentDraft): BillingAdjustment | null
  updateAdjustment(
    chargeId: string,
    adjustmentId: string,
    draft: BillingAdjustmentDraft,
  ): BillingAdjustment | null
  removeAdjustment(chargeId: string, adjustmentId: string): void
  subscribe(listener: () => void): () => void
}
