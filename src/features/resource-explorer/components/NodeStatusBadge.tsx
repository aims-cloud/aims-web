import { Badge, type BadgeProps } from '@innogrid/ui'
import type { NodeStatus } from '../types/explorer'

const STATUS_LABELS: Record<NodeStatus, string> = {
  running: 'Running',
  stop: 'Stop',
  error: 'Error',
}

/**
 * 노드 상태 칩 (Figma 10:44212 "Running" 초록 칩 기준).
 * running='important'(#DDFAD6/#31AB17)는 Figma 색과 일치(006 판정 승계),
 * stop='neutral'(회색)·error='error'(빨강)는 상태 카드 점 색과 동일 계열.
 */
const STATUS_COLORS: Record<NodeStatus, BadgeProps['color']> = {
  running: 'important',
  stop: 'neutral',
  error: 'error',
}

interface NodeStatusBadgeProps {
  status: NodeStatus
}

export default function NodeStatusBadge({ status }: NodeStatusBadgeProps) {
  return <Badge color={STATUS_COLORS[status]}>{STATUS_LABELS[status]}</Badge>
}
