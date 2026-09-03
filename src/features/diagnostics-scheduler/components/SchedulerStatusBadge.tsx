import { Badge } from '@innogrid/ui'
import { SCHEDULER_STATUS_COLORS, SCHEDULER_STATUS_LABELS } from '../model/schedulerPresentation'
import type { SchedulerStatus } from '../types/scheduler'

/** 처리 상태 Badge — 목록·하단 패널·상세·실행 이력 공용(FR-006, 011 LogResultBadge 선례). */
export default function SchedulerStatusBadge({ status }: { status: SchedulerStatus }) {
  return <Badge color={SCHEDULER_STATUS_COLORS[status]}>{SCHEDULER_STATUS_LABELS[status]}</Badge>
}
