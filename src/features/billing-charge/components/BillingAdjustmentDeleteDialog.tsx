import { AlertDialog } from '@innogrid/ui'
import type { BillingAdjustment } from '../types/billingCharge'

interface BillingAdjustmentDeleteDialogProps {
  /** 삭제 확인 대상 — null이면 닫힘 */
  target: BillingAdjustment | null
  onClose: () => void
  onConfirm: (adjustment: BillingAdjustment) => void
}

/**
 * 금액 보정 삭제 확인 (AlertDialog type 'error' — 012/014 선례).
 * 즉시 삭제하지 않고 확인을 거치며, 취소 시 변화가 없다(FR-033).
 */
export default function BillingAdjustmentDeleteDialog({
  target,
  onClose,
  onConfirm,
}: BillingAdjustmentDeleteDialogProps) {
  if (target === null) return null
  return (
    <AlertDialog
      isOpen
      type="error"
      title="금액 보정 삭제"
      confirmButtonText="삭제"
      cancelButtonText="취소"
      onClickClose={onClose}
      onClickConfirm={() => onConfirm(target)}
    >
      {`'${target.reason}' 금액 보정을 삭제하시겠습니까? 삭제된 보정은 복구할 수 없습니다.`}
    </AlertDialog>
  )
}
