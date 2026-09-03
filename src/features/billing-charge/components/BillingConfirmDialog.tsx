import { AlertDialog } from '@innogrid/ui'
import { toMonthTitle } from '../model/billingChargePresentation'
import type { BillingCharge } from '../types/billingCharge'

interface BillingConfirmDialogProps {
  /** 확정 확인 대상 — null이면 닫힘 */
  target: BillingCharge | null
  onClose: () => void
  onConfirm: (charge: BillingCharge) => void
}

/**
 * 청구 금액 확정 확인 (FR-025 — Figma에 확정 다이얼로그 시안 부재라
 * 파괴적 동작이 아닌 확정은 type 'info'로 결정, research R-3).
 * 확정 후 되돌릴 수 없고 금액 보정도 잠긴다는 것을 본문에 알린다.
 */
export default function BillingConfirmDialog({ target, onClose, onConfirm }: BillingConfirmDialogProps) {
  if (target === null) return null
  return (
    <AlertDialog
      isOpen
      type="info"
      title="청구 금액 확정"
      confirmButtonText="확정"
      cancelButtonText="취소"
      onClickClose={onClose}
      onClickConfirm={() => onConfirm(target)}
    >
      {`${target.deploymentZone}의 ${toMonthTitle(target.billingMonth)} 청구 금액을 확정하시겠습니까? 확정 후에는 되돌릴 수 없으며 금액 보정을 변경할 수 없습니다.`}
    </AlertDialog>
  )
}
