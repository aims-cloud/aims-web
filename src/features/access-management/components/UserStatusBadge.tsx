import { Badge } from '@innogrid/ui'
import { USER_STATUS_COLORS, userStatusLabel } from '../model/labels'
import type { UserStatus } from '../types/access'

interface UserStatusBadgeProps {
  status: UserStatus
  statusRaw: string
}

/** 사용자 상태 칩 — 목록·하단 패널·상세·상태 변경 Dialog 가 같은 매핑을 공유한다(DIFF-006). */
export default function UserStatusBadge({ status, statusRaw }: UserStatusBadgeProps) {
  return <Badge color={USER_STATUS_COLORS[status]}>{userStatusLabel(status, statusRaw)}</Badge>
}
