import { INITIAL_BILLING_CHARGES } from '../mocks/billingCharges'
import { INITIAL_INVOICES } from '../mocks/invoices'
import type {
  BillingAdjustment,
  BillingAdjustmentDraft,
  BillingAttachment,
  BillingCharge,
} from '../types/billingCharge'
import type { BillingChargeRepository } from './billingChargeRepository'

/**
 * 세션 메모리 fixture 구현 (012/014 선례 — specs/015 research R-3).
 * 변경 시 배열·객체를 교체해 새 참조를 만들고 구독자에게 알린다 —
 * useSyncExternalStore가 참조 비교로 리렌더를 결정한다.
 * 권위값(이용 금액·부가세·실 청구 금액)은 어떤 경로에서도 수정하지 않는다(R-6).
 */

function toFullText(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  const ss = String(date.getSeconds()).padStart(2, '0')
  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`
}

/**
 * draft 첨부를 저장 형태로 변환한다 — 새로 선택한 File은 세션 메타+localFile로,
 * 기존 BillingAttachment는 그대로 유지(실제 업로드 없음 — FR-034).
 */
function toAttachment(attachment: BillingAdjustmentDraft['attachment']): BillingAttachment | null {
  if (attachment === null) return null
  if (attachment instanceof File) {
    return {
      name: attachment.name,
      size: attachment.size,
      mimeType: attachment.type,
      localFile: attachment,
    }
  }
  return attachment
}

let charges: BillingCharge[] = [...INITIAL_BILLING_CHARGES]
const listeners = new Set<() => void>()

function emitChange(next: BillingCharge[]) {
  charges = next
  listeners.forEach((listener) => listener())
}

/** 대상 청구만 새 객체로 교체한 배열을 만든다. */
function replaceCharge(updated: BillingCharge) {
  emitChange(charges.map((charge) => (charge.id === updated.id ? updated : charge)))
}

export const fixtureBillingChargeRepository: BillingChargeRepository = {
  listCharges() {
    return charges
  },

  getChargeById(id) {
    return charges.find((charge) => charge.id === id) ?? null
  },

  getInvoice(chargeId) {
    return INITIAL_INVOICES.find((invoice) => invoice.chargeId === chargeId) ?? null
  },

  confirmCharge(id) {
    const existing = charges.find((charge) => charge.id === id)
    if (!existing) return null
    // 이미 확정이면 변경 없음 — 재확정 불가(FR-025)
    if (existing.status === 'confirmed') return existing
    const updated: BillingCharge = { ...existing, status: 'confirmed' }
    replaceCharge(updated)
    return updated
  },

  createAdjustment(chargeId, draft) {
    const existing = charges.find((charge) => charge.id === chargeId)
    // 확정 청구의 보정 변경은 방어적으로 무시한다 — UI가 선행 차단(FR-025)
    if (!existing || existing.status === 'confirmed') return null
    const now = toFullText(new Date())
    const adjustment: BillingAdjustment = {
      id: `billing-adjustment-${Date.now()}`,
      chargeId,
      direction: draft.direction,
      amount: draft.amount,
      reason: draft.reason.trim(),
      attachment: toAttachment(draft.attachment),
      createdAt: now,
      updatedAt: now,
    }
    replaceCharge({ ...existing, adjustments: [adjustment, ...existing.adjustments] })
    return adjustment
  },

  updateAdjustment(chargeId, adjustmentId, draft) {
    const existing = charges.find((charge) => charge.id === chargeId)
    if (!existing || existing.status === 'confirmed') return null
    const target = existing.adjustments.find((adjustment) => adjustment.id === adjustmentId)
    if (!target) return null
    const updated: BillingAdjustment = {
      ...target,
      direction: draft.direction,
      amount: draft.amount,
      reason: draft.reason.trim(),
      attachment: toAttachment(draft.attachment),
      updatedAt: toFullText(new Date()),
    }
    replaceCharge({
      ...existing,
      adjustments: existing.adjustments.map((adjustment) =>
        adjustment.id === adjustmentId ? updated : adjustment,
      ),
    })
    return updated
  },

  removeAdjustment(chargeId, adjustmentId) {
    const existing = charges.find((charge) => charge.id === chargeId)
    if (!existing || existing.status === 'confirmed') return
    replaceCharge({
      ...existing,
      adjustments: existing.adjustments.filter((adjustment) => adjustment.id !== adjustmentId),
    })
  },

  subscribe(listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
