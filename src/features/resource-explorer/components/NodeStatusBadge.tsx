import { Badge, type BadgeProps } from '@innogrid/ui'
import type { NodeStatus } from '../types/explorer'

const STATUS_LABELS: Record<NodeStatus, string> = {
  running: 'Running',
  pending: 'Pending',
  stop: 'Stop',
  error: 'Error',
}

/**
 * 노드·VM 상태 칩 (Figma 10:44212 "Running" 초록 칩 기준).
 * running='important'(#DDFAD6/#31AB17)는 Figma 색과 일치(006 판정 승계), stop='neutral'(회색)·error='error'(빨강).
 * RESOURCE-EXPLORER-API-UI-DIFF-028: API `PENDING` 추가 → 'purple'(Figma 역할 카드 Pending 보라). 미지 값은 원값을 neutral로.
 */
const STATUS_COLORS: Record<NodeStatus, BadgeProps['color']> = {
  running: 'important',
  pending: 'purple',
  stop: 'neutral',
  error: 'error',
}

interface NodeStatusBadgeProps {
  status: NodeStatus | null
  /** 미지 enum 원값 — status null일 때 표시 */
  raw?: string | null
}

export default function NodeStatusBadge({ status, raw }: NodeStatusBadgeProps) {
  if (status === null) {
    return raw === null || raw === undefined ? <span className="text-gray-300">-</span> : <Badge color="neutral">{raw}</Badge>
  }
  return <Badge color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Badge>
}
