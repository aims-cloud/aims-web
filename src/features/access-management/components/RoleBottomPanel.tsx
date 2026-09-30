import { Button } from '@innogrid/ui'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import type { RoleViewModel } from '../types/access'

interface RoleBottomPanelProps {
  role: RoleViewModel
  onClickDetail: (role: RoleViewModel) => void
}

/** 역할 선택 시 하단 요약 패널. */
export default function RoleBottomPanel({ role, onClickDetail }: RoleBottomPanelProps) {
  const items = [
    { label: '이름', value: role.name },
    { label: '설명', value: role.description ?? '-' },
    { label: '권한 수', value: String(role.permissionCount) },
    { label: '역할 ID', value: role.id },
  ]

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-900">상세</span>
        <Button color="tertiary" onClick={() => onClickDetail(role)}>
          상세 보기
        </Button>
      </div>
      <KeyValueTable items={items} />
    </div>
  )
}
