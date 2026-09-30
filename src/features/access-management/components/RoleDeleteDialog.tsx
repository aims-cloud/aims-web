import { AlertDialog } from '@innogrid/ui'
import type { RoleViewModel } from '../types/access'

interface RoleDeleteDialogProps {
  target: RoleViewModel | null
  isPending: boolean
  onConfirm: (target: RoleViewModel) => void
  onClose: () => void
}

/** 역할 삭제 확인 — ACCESS-API-UI-DIFF-011: 배정된 사용자 처리 미문서 → 영향 안내 후 서버 응답에 따른다. */
export default function RoleDeleteDialog({ target, isPending, onConfirm, onClose }: RoleDeleteDialogProps) {
  if (target === null) return null

  return (
    <AlertDialog
      isOpen
      type="error"
      title="역할 삭제"
      confirmButtonText={isPending ? '삭제 중…' : '삭제'}
      cancelButtonText="취소"
      onClickConfirm={() => {
        if (!isPending) onConfirm(target)
        return false
      }}
      onClickClose={() => {
        if (!isPending) onClose()
      }}
    >
      {`'${target.name}' 역할을 삭제합니다. 이 역할이 부여된 사용자에게 영향을 줄 수 있으며, 서버 정책에 따라 삭제가 거부될 수 있습니다.`}
    </AlertDialog>
  )
}
