import type { AggregateCapacity } from '../../model/rackOperationsSummary'
import type { RackCapacitySummary } from '../../types/rackOperations'
import RackKeyValueTable, { type RackKeyValuePair } from '../RackKeyValueTable'
import OpsSectionFrame from './OpsSectionFrame'
import UnavailableValue from './UnavailableValue'

function kw(value: number | null, invalid: boolean): string | null {
  if (invalid) return '값 오류'
  return value === null ? null : `${value} kW`
}

/**
 * 전력 섹션 (specs/019 FR-056, DIFF-032).
 * 전력 용량 = Rack.powerCapacityKw(정격, 서버 값, 0 유지). 소비 전력은 랙/장비 단위 API 가 없어 "서버 미제공"(Tier C).
 * 용량에서 소비를 추정하지 않는다(FR-063).
 */
export function RackPowerSection({ capacity }: { capacity: RackCapacitySummary }) {
  const cap = kw(capacity.powerCapacityKw, capacity.powerCapacityInvalid)
  const rows: RackKeyValuePair[][] = [
    [{ label: '전력 용량(서버 값)', value: cap ?? <UnavailableValue reason="not-provided" /> }],
    [{ label: '소비 전력', value: <UnavailableValue reason="not-provided" /> }],
  ]
  return (
    <OpsSectionFrame id="ops-power" title="전력" status="success">
      <RackKeyValueTable rows={rows} />
    </OpsSectionFrame>
  )
}

export function AggregatePowerSection({ aggregate }: { aggregate: AggregateCapacity }) {
  const rows: RackKeyValuePair[][] = [
    [
      {
        label: '전력 용량 합(서버 값)',
        value: `${aggregate.powerCapacityKw} kW${aggregate.powerCapacityPartial ? ' (일부 미제공)' : ''}`,
      },
    ],
    [{ label: '소비 전력', value: <UnavailableValue reason="not-provided" /> }],
  ]
  return (
    <OpsSectionFrame id="ops-power" title="전력" status="success">
      <RackKeyValueTable rows={rows} />
    </OpsSectionFrame>
  )
}

/** 장비 단계 — 노드 최근값 연결 키 미제공(DIFF-033·034) → 섹션 전체 미제공. */
export function DevicePowerSection() {
  return <OpsSectionFrame id="ops-power" title="전력" status="unavailable" unavailableReason="not-linked" />
}
