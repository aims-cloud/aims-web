import { AlertDialog } from '@innogrid/ui'
import type { NetworkZoneViewModel } from '../types/networkZone'

interface NetworkZoneDeleteDialogProps {
  /** 삭제 확인 대상. null이면 렌더하지 않는다. */
  target: NetworkZoneViewModel | null
  onClose: () => void
}

/**
 * 삭제 확인 다이얼로그 — Figma 미정의로 디자인 시스템 표준
 * AlertDialog를 직접 렌더한다(clarification Q3, research.md R-6).
 * 확인·취소 모두 닫기만 수행하고 데이터는 변경하지 않는다(FR-025).
 */
export default function NetworkZoneDeleteDialog({ target, onClose }: NetworkZoneDeleteDialogProps) {
  if (target === null) return null

  return (
    <AlertDialog
      isOpen
      type="error"
      title="네트워크 구역 삭제"
      confirmButtonText="삭제"
      cancelButtonText="취소"
      onClickConfirm={onClose}
      onClickClose={onClose}
    >
      {`'${target.name}' 네트워크 구역을 삭제하시겠습니까?`}
    </AlertDialog>
  )
}
