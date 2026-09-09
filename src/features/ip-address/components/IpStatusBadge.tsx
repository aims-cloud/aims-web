import { Badge, type BadgeProps } from '@innogrid/ui'
import type { IpAddressViewModel } from '../types/ipAddress'

type IpStatus = IpAddressViewModel['status']

const STATUS_LABELS: Record<IpStatus, string> = {
  allocated: '할당됨',
  reserved: '예약됨',
  unknown: '알 수 없음',
}

/**
 * 상태 → Badge color 매핑.
 * - allocated: 'important' = #DDFAD6/#31AB17 — Figma 칩과 일치(006 판정).
 * - reserved: Figma에 칩 미정의 — 설치본 색 목록 기준 'warning'(#FCF5CA/#F5AB00,
 *   노랑)을 '예약' 의미의 근접값으로 선택(research R-08a — 렌더 대조로 확정).
 */
// SUBNET-API-UI-DIFF-015: 서버 enum 미기재 → 알 수 없는 값은 중립색 + 원문 병기(ACTIVE 위장 금지)
const STATUS_COLORS: Record<IpStatus, BadgeProps['color']> = {
  allocated: 'important',
  reserved: 'warning',
  unknown: 'normal',
}

interface IpStatusBadgeProps {
  status: IpStatus
  /** unknown일 때 병기할 서버 원문 */
  statusRaw?: string
}

/** IP 상태 칩 — 목록·하단 패널·상세 3곳에서 동일 매핑을 공유한다. */
export default function IpStatusBadge({ status, statusRaw }: IpStatusBadgeProps) {
  const label = status === 'unknown' && statusRaw ? `${STATUS_LABELS.unknown} · ${statusRaw}` : STATUS_LABELS[status]
  return <Badge color={STATUS_COLORS[status]}>{label}</Badge>
}
