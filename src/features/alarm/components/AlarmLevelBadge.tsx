import { Badge, type BadgeProps } from '@innogrid/ui'
import type { AlarmLevel } from '../types/alarm'
import { LEVEL_LABELS } from '../model/labels'

/**
 * 알람 레벨 칩 (Figma 칩_상태값 — 심각 빨강·주의 노랑·정보 초록).
 * Badge color 매핑은 008 AlarmLevelBadge에서 렌더 대조로 확정된 값과 동일하다.
 * resource-explorer 것을 import하지 않고 재정의한다 — feature 간 의존 금지(plan R-03c).
 */
const LEVEL_COLORS: Record<AlarmLevel, BadgeProps['color']> = {
  critical: 'error',
  warning: 'warning',
  info: 'important',
}

interface AlarmLevelBadgeProps {
  level: AlarmLevel
}

export default function AlarmLevelBadge({ level }: AlarmLevelBadgeProps) {
  return <Badge color={LEVEL_COLORS[level]}>{LEVEL_LABELS[level]}</Badge>
}
