import { Badge } from '@innogrid/ui'
import { SCHEDULER_STATUS_COLORS, SCHEDULER_STATUS_LABELS } from '../model/schedulerPresentation'
import type { SchedulerStatus } from '../types/scheduler'

interface SchedulerStatusBadgeProps {
  status: SchedulerStatus
  /** SCHEDULER-API-UI-DIFF-004: Unknown일 때 병기할 서버 원문 */
  statusRaw?: string
}

/** 처리 상태 Badge — 목록·하단 패널·상세·실행 이력 공용(FR-006, 011 LogResultBadge 선례). */
export default function SchedulerStatusBadge({ status, statusRaw }: SchedulerStatusBadgeProps) {
  const label =
    status === 'Unknown' && statusRaw ? `${SCHEDULER_STATUS_LABELS.Unknown} · ${statusRaw}` : SCHEDULER_STATUS_LABELS[status]
  return <Badge color={SCHEDULER_STATUS_COLORS[status]}>{label}</Badge>
}
