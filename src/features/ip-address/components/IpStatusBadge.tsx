import { Badge, type BadgeProps } from '@innogrid/ui'
import type { IpAddressViewModel } from '../types/ipAddress'

type IpStatus = IpAddressViewModel['status']

const STATUS_LABELS: Record<IpStatus, string> = {
  allocated: '할당됨',
  reserved: '예약됨',
}

/**
 * 상태 → Badge color 매핑.
 * - allocated: 'important' = #DDFAD6/#31AB17 — Figma 칩과 일치(006 판정).
 * - reserved: Figma에 칩 미정의 — 설치본 색 목록 기준 'warning'(#FCF5CA/#F5AB00,
 *   노랑)을 '예약' 의미의 근접값으로 선택(research R-08a — 렌더 대조로 확정).
 */
const STATUS_COLORS: Record<IpStatus, BadgeProps['color']> = {
  allocated: 'important',
  reserved: 'warning',
}

interface IpStatusBadgeProps {
  status: IpStatus
}

/** IP 상태 칩 — 목록·하단 패널·상세 3곳에서 동일 매핑을 공유한다. */
export default function IpStatusBadge({ status }: IpStatusBadgeProps) {
  return <Badge color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Badge>
}
