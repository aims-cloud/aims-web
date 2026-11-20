import { Badge, Button, Progress } from '@innogrid/ui'
import { HEALTH_BADGE_COLORS, HEALTH_LABELS, HEALTH_ORDER } from '../../model/rackOperationsPresentation'
import type { HealthCounts } from '../../types/rackOperations'
import OpsSectionFrame from './OpsSectionFrame'

interface HealthCountsListProps {
  counts: HealthCounts
}

/** 4단계 건수 — 랙 단일 상태(최악값 등)를 만들지 않는다(clarify Q2). 텍스트 라벨 병기(FR-065). */
export function HealthCountsList({ counts }: HealthCountsListProps) {
  return (
    <ul aria-label="장비 상태 건수" className="flex flex-wrap items-center gap-2">
      {HEALTH_ORDER.map((level) => (
        <li key={level} className="flex items-center gap-1 text-[12px] text-gray-700">
          <Badge color={HEALTH_BADGE_COLORS[level]}>{HEALTH_LABELS[level]}</Badge>
          <span className="font-medium">{counts[level]}</span>
        </li>
      ))}
      {counts.pending > 0 && (
        <li className="text-[12px] text-gray-500">조회 중 {counts.pending}</li>
      )}
    </ul>
  )
}

interface RackHealthSectionProps {
  counts: HealthCounts
  queried: number
  settled: number
  /** 조회 실패 장비 수 — 0 이면 재시도 버튼 없음 */
  failedCount: number
  onRetryFailed: () => void
}

/** 랙 선택 단계 — 그 랙 BMC 연동 장비만 조회한 집계(FR-055·062). 진행은 "n/N". */
export function RackHealthSection({ counts, queried, settled, failedCount, onRetryFailed }: RackHealthSectionProps) {
  const inProgress = settled < queried
  return (
    <OpsSectionFrame
      id="ops-health"
      title="장비 상태"
      status="success"
      summary={queried === 0 ? <span>BMC 연동 장비 없음</span> : <span>조회 {settled}/{queried}</span>}
    >
      {inProgress && (
        <div aria-label="상태 조회 진행" role="progressbar" aria-valuemin={0} aria-valuemax={queried} aria-valuenow={settled}>
          <Progress value={queried === 0 ? 0 : Math.round((settled / queried) * 100)} color="#58bbf8" customSize={{ height: 4 }} />
        </div>
      )}
      <HealthCountsList counts={counts} />
      {failedCount > 0 && (
        <div role="alert" className="flex items-center justify-between gap-2 text-[12px] text-red-500">
          <span>조회 실패 {failedCount}대</span>
          <Button size="small" color="secondary" onClick={onRetryFailed}>실패 재시도</Button>
        </div>
      )}
    </OpsSectionFrame>
  )
}

interface CachedHealthSectionProps {
  counts: HealthCounts
  queriedRackCount: number
  rackCount: number
}

/** 선택 없음 단계 — 캐시된 랙만 합산(DIFF-036). 선제 조회 없음을 "n/N 랙 조회됨" 으로 드러낸다. */
export function CachedHealthSection({ counts, queriedRackCount, rackCount }: CachedHealthSectionProps) {
  return (
    <OpsSectionFrame
      id="ops-health"
      title="장비 상태"
      status="success"
      summary={<span>{queriedRackCount}/{rackCount} 랙 조회됨</span>}
    >
      {queriedRackCount === 0 ? (
        <p className="text-[12px] text-gray-400">랙을 선택하면 해당 랙 장비의 상태를 조회합니다.</p>
      ) : (
        <>
          <HealthCountsList counts={counts} />
          {queriedRackCount < rackCount && (
            <p className="text-[12px] text-gray-500">조회하지 않은 랙 {rackCount - queriedRackCount}개는 집계에 포함되지 않습니다.</p>
          )}
        </>
      )}
    </OpsSectionFrame>
  )
}
