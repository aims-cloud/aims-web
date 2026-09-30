import type { BadgeProps } from '@innogrid/ui'
import type { UserStatus } from '../types/access'

/** 상태 라벨·Badge 색 (specs/027 research R-12). normal = 파랑(설치본 실측). */
export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: '활성',
  INACTIVE: '비활성',
  PENDING: '대기',
  unknown: '알 수 없음',
}

export const USER_STATUS_COLORS: Record<UserStatus, BadgeProps['color']> = {
  ACTIVE: 'normal',
  INACTIVE: 'neutral',
  PENDING: 'warning',
  unknown: 'neutral',
}

export function userStatusLabel(status: UserStatus, statusRaw: string): string {
  return status === 'unknown' && statusRaw !== '' ? `${USER_STATUS_LABELS.unknown} · ${statusRaw}` : USER_STATUS_LABELS[status]
}
