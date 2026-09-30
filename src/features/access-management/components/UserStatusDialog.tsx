import { useState } from 'react'
import { AlertDialog, Select } from '@innogrid/ui'
import UserStatusBadge from './UserStatusBadge'
import { USER_STATUS_LABELS } from '../model/labels'
import { USER_STATUS_VALUES, type UserStatus, type UserViewModel } from '../types/access'

type TargetStatus = Exclude<UserStatus, 'unknown'>

interface StatusOption {
  value: TargetStatus
  label: string
}

interface UserStatusDialogProps {
  target: UserViewModel
  isSelf: boolean
  isPending: boolean
  onConfirm: (status: TargetStatus) => void
  onClose: () => void
}

/**
 * 상태 변경 확인 Dialog (specs/027 ui-contract §4).
 * ACCESS-API-UI-DIFF-006: 응답 enum 3종 중 현재 상태를 제외해 제시. 전이 허용 여부는 서버 판단(거부 message 는 공통 토스트).
 * AlertDialog type 은 MCP 문서상 error|success|info 뿐이라 info 를 쓴다. onClickConfirm false 반환 → 성공 시에만 페이지가 닫는다.
 */
export default function UserStatusDialog({ target, isSelf, isPending, onConfirm, onClose }: UserStatusDialogProps) {
  const options: StatusOption[] = USER_STATUS_VALUES.filter((value) => value !== target.status).map((value) => ({
    value,
    label: USER_STATUS_LABELS[value],
  }))
  const [selected, setSelected] = useState<StatusOption | null>(null)

  return (
    <AlertDialog
      isOpen
      type="info"
      title="상태 변경"
      confirmButtonText={isPending ? '변경 중…' : '변경'}
      cancelButtonText="취소"
      onClickConfirm={() => {
        if (!isPending && selected !== null) onConfirm(selected.value)
        return false
      }}
      onClickClose={() => {
        if (!isPending) onClose()
      }}
    >
      <div className="flex flex-col gap-3 text-left">
        <p className="text-[13px] text-gray-700">
          {`${target.name} (${target.email}) 사용자의 상태를 변경합니다.`}
        </p>
        <div className="flex items-center gap-2 text-[13px] text-gray-600">
          <span>현재 상태</span>
          <UserStatusBadge status={target.status} statusRaw={target.statusRaw} />
        </div>
        <Select options={options} value={selected} onChange={setSelected} placeholder="변경할 상태를 선택해주세요." customSize={{ width: '100%' }} />
        {isSelf && (
          <p role="alert" className="text-[13px] text-red-500">
            본인 계정입니다. 진행하면 현재 세션이 종료될 수 있습니다.
          </p>
        )}
        {selected === null && <p className="text-[12px] text-gray-300">상태를 선택해야 변경할 수 있습니다.</p>}
      </div>
    </AlertDialog>
  )
}
