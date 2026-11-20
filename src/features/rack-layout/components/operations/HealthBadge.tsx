import { Badge } from '@innogrid/ui'
import { HEALTH_BADGE_COLORS, HEALTH_LABELS, UNAVAILABLE_REASON_LABELS } from '../../model/rackOperationsPresentation'
import type { HealthLevel, UnavailableReason } from '../../types/rackOperations'

interface HealthBadgeProps {
  health: HealthLevel
  /** unknown 일 때 서버 원문 — 매핑 밖 값임을 드러낸다 */
  rawHealth?: string | null
  /** unknown 일 때 사유 부제(FR-055, clarify Q7) */
  reason?: UnavailableReason | null
}

/** 상태 배지 — 색과 텍스트 라벨을 항상 함께 둔다(FR-065). 매핑 밖 원문은 괄호로 병기한다(DIFF-037). */
export default function HealthBadge({ health, rawHealth = null, reason = null }: HealthBadgeProps) {
  const detail =
    health === 'unknown'
      ? reason !== null
        ? UNAVAILABLE_REASON_LABELS[reason]
        : rawHealth !== null
          ? `알 수 없음 · 원문 ${rawHealth}`
          : null
      : null
  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge color={HEALTH_BADGE_COLORS[health]}>{HEALTH_LABELS[health]}</Badge>
      {detail !== null && <span className="text-[12px] text-gray-500">{detail}</span>}
    </span>
  )
}
