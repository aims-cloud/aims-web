import { Badge } from '@innogrid/ui'
import type { AggregateCapacity } from '../../model/rackOperationsSummary'
import type { RackCapacitySummary } from '../../types/rackOperations'
import RackKeyValueTable, { type RackKeyValuePair } from '../RackKeyValueTable'
import OpsSectionFrame from './OpsSectionFrame'

function percent(value: number | null): string {
  return value === null ? '—' : `${value}%`
}

/**
 * 용량 섹션 (specs/019 FR-053, DIFF-031). 사용 U 는 슬롯 집계 권위값이며 서버 값과 다르면 불일치를 표기한다.
 */
export function RackCapacitySection({ capacity }: { capacity: RackCapacitySummary }) {
  const rows: RackKeyValuePair[][] = [
    [{ label: '총 U', value: `${capacity.totalUnits} U` }],
    [{ label: '사용 U', value: `${capacity.usedUnits} U` }],
    [{ label: '가용 U', value: `${capacity.freeUnits} U` }],
    [{ label: '점유율', value: percent(capacity.occupancyPercent) }],
  ]
  return (
    <OpsSectionFrame
      id="ops-capacity"
      title="용량"
      status="success"
      summary={capacity.capacityMismatch ? <Badge color="warning">서버 값과 불일치</Badge> : undefined}
    >
      <RackKeyValueTable rows={rows} />
      {capacity.capacityMismatch && (
        <p role="status" className="text-[12px] text-gray-500">
          슬롯 집계를 표시합니다. 서버 사용 U {capacity.serverUsedUnits ?? '-'} · 가용 U {capacity.serverFreeUnits ?? '-'}
        </p>
      )}
    </OpsSectionFrame>
  )
}

/** 선택 없음 단계 — 표시 랙 합계(사실값 합산, DIFF-036). */
export function AggregateCapacitySection({ aggregate }: { aggregate: AggregateCapacity }) {
  const rows: RackKeyValuePair[][] = [
    [{ label: '랙 수', value: `${aggregate.rackCount}` }],
    [{ label: '총 U', value: `${aggregate.totalUnits} U` }],
    [{ label: '사용 U', value: `${aggregate.usedUnits} U` }],
    [{ label: '가용 U', value: `${aggregate.freeUnits} U` }],
    [{ label: '점유율', value: percent(aggregate.occupancyPercent) }],
  ]
  return (
    <OpsSectionFrame
      id="ops-capacity"
      title="용량 합계"
      status="success"
      summary={aggregate.mismatchRackCount > 0 ? <Badge color="warning">불일치 랙 {aggregate.mismatchRackCount}</Badge> : undefined}
    >
      <RackKeyValueTable rows={rows} />
    </OpsSectionFrame>
  )
}
