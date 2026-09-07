import { AlertDialog } from '@innogrid/ui'
import type { VirtualServer } from '../types/virtualServerGroup'

interface MemberDetachDialogProps {
  /** null이면 닫힘 */
  targets: VirtualServer[] | null
  /** 함께 삭제될 간선 개수(countEdgesTouching) */
  edgeCount: number
  onConfirm: (targets: VirtualServer[]) => void
  onClose: () => void
}

/**
 * 가상서버 소속 해제 확인 (FR-034, Clarification Q1).
 * 가상서버 자체는 삭제되지 않으며, 연결된 간선은 함께 삭제된다는 사실과 개수를 알린다.
 */
export default function MemberDetachDialog({
  targets,
  edgeCount,
  onConfirm,
  onClose,
}: MemberDetachDialogProps) {
  if (targets === null) return null
  return (
    <AlertDialog
      isOpen
      type="error"
      title="가상서버 소속 해제"
      confirmButtonText="해제"
      cancelButtonText="취소"
      onClickClose={onClose}
      onClickConfirm={() => onConfirm(targets)}
    >
      {`선택한 가상서버 ${targets.length}대의 그룹 소속을 해제하시겠습니까? 가상서버는 삭제되지 않습니다.`}
      {edgeCount > 0 && ` 이 가상서버에 연결된 연결 ${edgeCount}개도 함께 삭제됩니다.`}
    </AlertDialog>
  )
}
