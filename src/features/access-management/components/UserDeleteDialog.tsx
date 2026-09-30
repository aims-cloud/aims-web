import { AlertDialog } from '@innogrid/ui'
import type { UserViewModel } from '../types/access'

interface UserDeleteDialogProps {
  target: UserViewModel | null
  isSelf: boolean
  isPending: boolean
  onConfirm: (target: UserViewModel) => void
  onClose: () => void
}

/**
 * 사용자 삭제 확인 (specs/027 ui-contract §4).
 * ACCESS-API-UI-DIFF-009: 본인 삭제는 서버 정책 미문서 — 차단하지 않고 경고를 추가한다(clarify Q4). 성공 시 페이지가 logout.
 * onClickConfirm false 반환 → 실패 시 열림 유지.
 */
export default function UserDeleteDialog({ target, isSelf, isPending, onConfirm, onClose }: UserDeleteDialogProps) {
  if (target === null) return null

  return (
    <AlertDialog
      isOpen
      type="error"
      title="사용자 삭제"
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
      <div className="flex flex-col gap-2 text-left">
        <p className="text-[13px] text-gray-700">{`${target.name} (${target.email}) 사용자를 삭제합니다. 삭제 후 되돌릴 수 없습니다.`}</p>
        {isSelf && (
          <p role="alert" className="text-[13px] text-red-500">
            본인 계정입니다. 삭제하면 현재 세션이 종료됩니다.
          </p>
        )}
      </div>
    </AlertDialog>
  )
}
