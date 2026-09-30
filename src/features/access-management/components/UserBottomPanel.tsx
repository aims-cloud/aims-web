import { Button } from '@innogrid/ui'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import UserStatusBadge from './UserStatusBadge'
import type { UserViewModel } from '../types/access'

interface UserBottomPanelProps {
  user: UserViewModel
  onClickDetail: (user: UserViewModel) => void
}

/** 행 선택 시 하단 요약 패널(네트워크 구역 하단 패널의 상세 탭 구성 재사용, Tabs 없음 — 하위 자원 없음). */
export default function UserBottomPanel({ user, onClickDetail }: UserBottomPanelProps) {
  const items = [
    { label: '이메일', value: user.email },
    { label: '이름', value: user.name },
    { label: '소속 기관', value: user.organization ?? '-' },
    { label: '상태', value: <UserStatusBadge status={user.status} statusRaw={user.statusRaw} /> },
    { label: '역할', value: user.roles.length === 0 ? '역할 없음' : user.roles.join(', ') },
    { label: '생성일시', value: user.createdAt ?? '-' },
  ]

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-gray-900">상세</span>
        <Button color="tertiary" onClick={() => onClickDetail(user)}>
          상세 보기
        </Button>
      </div>
      <KeyValueTable items={items} />
    </div>
  )
}
