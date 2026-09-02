import { AlertDialog } from '@innogrid/ui'
import type { AlarmPolicyViewModel } from '../types/alarm'

interface PolicyDeleteDialogProps {
  /** 삭제 확인 대상. null이면 렌더하지 않는다. */
  target: AlarmPolicyViewModel | null
  /** 확정 시 선택 해제까지 수행 — 목록 데이터는 불변(R-06). */
  onConfirm: () => void
  onClose: () => void
}

/**
 * 정책 삭제 확인 다이얼로그 — Figma 미정의로 디자인 시스템 표준 AlertDialog 사용
 * (005 NetworkZoneDeleteDialog 선례). 확정해도 fixture는 변하지 않는다(FR-016).
 */
export default function PolicyDeleteDialog({ target, onConfirm, onClose }: PolicyDeleteDialogProps) {
  if (target === null) return null

  return (
    <AlertDialog
      isOpen
      type="error"
      title="알람 정책 삭제"
      confirmButtonText="삭제"
      cancelButtonText="취소"
      onClickConfirm={onConfirm}
      onClickClose={onClose}
    >
      {`'${target.name}' 알람 정책을 삭제하시겠습니까?`}
    </AlertDialog>
  )
}
