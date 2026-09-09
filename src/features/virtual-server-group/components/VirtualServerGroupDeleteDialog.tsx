import { AlertDialog } from '@innogrid/ui'
import type { VirtualServerGroup } from '../types/virtualServerGroup'

interface VirtualServerGroupDeleteDialogProps {
  /** null이면 닫힘 */
  target: VirtualServerGroup | null
  isPending: boolean
  onClose: () => void
  onConfirm: (group: VirtualServerGroup) => void
}

/**
 * 그룹 삭제 확인 (AlertDialog error — 014 선례).
 * VSG-API-UI-DIFF-024: DELETE /vm-groups/{id}만 호출한다. 가상서버 삭제 API는 사용하지 않으며 문구도 이를 명시한다.
 * 결과는 공통 Mutation 토스트(specs/025)가 알리며 실패 시 다이얼로그를 유지한다.
 */
export default function VirtualServerGroupDeleteDialog({
  target,
  isPending,
  onClose,
  onConfirm,
}: VirtualServerGroupDeleteDialogProps) {
  if (target === null) return null
  return (
    <AlertDialog
      isOpen
      type="error"
      title="가상서버 그룹 삭제"
      confirmButtonText={isPending ? '삭제 중…' : '삭제'}
      cancelButtonText="취소"
      onClickClose={() => {
        if (!isPending) onClose()
      }}
      onClickConfirm={() => {
        // AlertDialog는 onClickConfirm이 false를 반환하면 닫지 않는다(confirm = Radix Action). 닫힘은 페이지가 성공 시 수행한다
        if (!isPending) onConfirm(target)
        return false
      }}
    >
      {`'${target.name}' 그룹을 삭제하시겠습니까? 소속 가상서버는 삭제되지 않으며 그룹 소속과 네트워크 맵만 제거됩니다.`}
    </AlertDialog>
  )
}
