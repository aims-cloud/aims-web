import { AlertDialog } from '@innogrid/ui'
import type { RoleViewModel } from '../types/access'

interface RoleRemoveDialogProps {
  target: RoleViewModel | null
  isSelf: boolean
  isPending: boolean
  onConfirm: (target: RoleViewModel) => void
  onClose: () => void
}

/** 사용자 역할 해제 확인 — 본인이면 경고 추가(DIFF-009·010). */
export default function RoleRemoveDialog({ target, isSelf, isPending, onConfirm, onClose }: RoleRemoveDialogProps) {
  if (target === null) return null

  return (
    <AlertDialog
      isOpen
      type="error"
      title="역할 해제"
      confirmButtonText={isPending ? '해제 중…' : '해제'}
      cancelButtonText="취소"
      onClickConfirm={() => {
        if (!isPending) onConfirm(target)
        return false
      }}
      onClickClose={() => {
        if (!isPending) onClose()
      }}
    >
      <div className="flex flex-col gap-2 text-left">
        <p className="text-[13px] text-gray-700">{`'${target.name}' 역할을 해제합니다.`}</p>
        {isSelf && (
          <p role="alert" className="text-[13px] text-red-500">
            본인 계정의 역할입니다. 해제하면 현재 세션의 권한이 바뀔 수 있습니다.
          </p>
        )}
      </div>
    </AlertDialog>
  )
}
