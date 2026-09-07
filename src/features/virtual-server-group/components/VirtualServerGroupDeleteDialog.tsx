import { AlertDialog } from '@innogrid/ui'
import type { VirtualServerGroup } from '../types/virtualServerGroup'

interface VirtualServerGroupDeleteDialogProps {
  /** null이면 닫힘 */
  target: VirtualServerGroup | null
  onClose: () => void
  onConfirm: (group: VirtualServerGroup) => void
}

/**
 * 그룹 삭제 확인 (AlertDialog error — 014 선례).
 * 그룹 삭제는 소속·맵만 제거하며 가상서버는 삭제하지 않는다(FR-024).
 */
export default function VirtualServerGroupDeleteDialog({
  target,
  onClose,
  onConfirm,
}: VirtualServerGroupDeleteDialogProps) {
  if (target === null) return null
  return (
    <AlertDialog
      isOpen
      type="error"
      title="가상서버 그룹 삭제"
      confirmButtonText="삭제"
      cancelButtonText="취소"
      onClickClose={onClose}
      onClickConfirm={() => onConfirm(target)}
    >
      {`'${target.name}' 그룹을 삭제하시겠습니까? 소속 가상서버는 삭제되지 않으며 그룹 소속과 네트워크 맵만 제거됩니다.`}
    </AlertDialog>
  )
}
