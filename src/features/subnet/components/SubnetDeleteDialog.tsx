import { AlertDialog } from '@innogrid/ui'
import type { SubnetViewModel } from '../types/subnet'

interface SubnetDeleteDialogProps {
  /** 삭제 확인 대상. null이면 렌더하지 않는다. */
  target: SubnetViewModel | null
  onClose: () => void
}

/**
 * 서브넷 삭제 확인 대화상자 — Figma 미정의로 디자인 시스템 표준
 * AlertDialog를 직접 렌더한다(clarification Q2, 005 선례).
 * 확인·취소 모두 닫기만 수행하고 데이터는 변경하지 않는다(FR-019/027).
 */
export default function SubnetDeleteDialog({ target, onClose }: SubnetDeleteDialogProps) {
  if (target === null) return null

  return (
    <AlertDialog
      isOpen
      type="error"
      title="서브넷 삭제"
      confirmButtonText="삭제"
      cancelButtonText="취소"
      onClickConfirm={onClose}
      onClickClose={onClose}
    >
      {`'${target.cidr}' 서브넷을 삭제하시겠습니까?`}
    </AlertDialog>
  )
}
