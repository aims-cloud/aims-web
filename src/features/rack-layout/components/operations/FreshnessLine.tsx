import { Badge } from '@innogrid/ui'
import { formatHistoryDateTime } from '../../../../shared/api/historyMapper'
import { elapsedLabel } from '../../model/rackOperationsSummary'
import type { DataFreshness } from '../../types/rackOperations'

interface FreshnessLineProps {
  freshness: DataFreshness
  collectedAt: string | null
  now: Date
}

/**
 * 신선도 줄 (specs/019 FR-059, clarify Q6 — 고정 임계 없음).
 * fresh = "실시간" / stale = "실시간 아님" 배지 + 마지막 수집 + 경과 / unknown = 수집 시각 미제공 / unavailable = 표시 없음.
 * RACK-LAYOUT-API-UI-DIFF-015: 스냅샷을 실시간으로 오인시키지 않는다.
 */
export default function FreshnessLine({ freshness, collectedAt, now }: FreshnessLineProps) {
  if (freshness === 'unavailable') return null
  const elapsed = elapsedLabel(collectedAt, now)
  const when = collectedAt === null ? '수집 시각 미상' : `${formatHistoryDateTime(collectedAt)}${elapsed === null ? '' : ` (${elapsed})`}`
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-[12px] text-gray-500">
      {freshness === 'fresh' && <><Badge color="normal">실시간</Badge>{collectedAt !== null && <span>수집 {when}</span>}</>}
      {freshness === 'stale' && <><Badge color="neutral">Stale</Badge><span>{when}</span></>}
      {freshness === 'unknown' && <span>수집 시각 미제공</span>}
    </p>
  )
}
