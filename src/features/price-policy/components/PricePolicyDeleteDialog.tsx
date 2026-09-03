import { AlertDialog } from '@innogrid/ui'
import type { PricePolicy } from '../types/pricePolicy'

interface PricePolicyDeleteDialogProps {
  /** 삭제 확인 대상 — null이면 닫힘 */
  target: PricePolicy | null
  onClose: () => void
  onConfirm: (policy: PricePolicy) => void
}

/**
 * 가격 정책 삭제 확인 (AlertDialog type 'error' — 012 선례, specs/014 research R-3).
 * 즉시 삭제하지 않고 확인을 거치며, 취소 시 변화가 없다(FR-018).
 */
export default function PricePolicyDeleteDialog({ target, onClose, onConfirm }: PricePolicyDeleteDialogProps) {
  if (target === null) return null
  return (
    <AlertDialog
      isOpen
      type="error"
      title="가격 정책 삭제"
      confirmButtonText="삭제"
      cancelButtonText="취소"
      onClickClose={onClose}
      onClickConfirm={() => onConfirm(target)}
    >
      {`'${target.name}' 가격 정책을 삭제하시겠습니까? 삭제된 가격 정책은 복구할 수 없습니다.`}
    </AlertDialog>
  )
}
