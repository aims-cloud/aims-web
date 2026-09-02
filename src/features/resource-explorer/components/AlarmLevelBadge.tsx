import { Badge, type BadgeProps } from '@innogrid/ui'
import type { AlarmLevel } from '../types/explorer'

const LEVEL_LABELS: Record<AlarmLevel, string> = {
  critical: '심각',
  warning: '주의',
  info: '정보',
}

/**
 * 알람 레벨 칩 (Figma 10:46097 — 심각 빨강·주의 노랑·정보 초록).
 * Badge color 매핑은 research R-12b — 실행 화면 대조로 확정한다.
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
