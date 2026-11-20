import type { RackDevice, RackLayout, RackUnitHardware } from '../types/rackLayout'
import type {
  DeviceHealthReading,
  HealthCounts,
  RackCapacitySummary,
  RackCompositionSummary,
  UnavailableReason,
} from '../types/rackOperations'
import { healthFromRedfish } from './rackOperationsPresentation.ts'

/**
 * 운영 정보 요약·판독 순수 함수 (specs/019 FR-053~055·059, data-model §24~25).
 * 입력은 서버 응답을 매핑한 도메인 값뿐이며 추정·보간·기본값 생성이 없다(FR-063).
 */

/**
 * RACK-LAYOUT-API-UI-DIFF-031: 사용 U 는 layout 점유 슬롯 집계가 권위값이다.
 * 서버 usedUnits/freeUnits 는 대조만 하고 다르면 `capacityMismatch` 로 드러낸다(조용히 고치지 않음).
 * RACK-LAYOUT-API-UI-DIFF-032: powerCapacityKw 는 정격 용량 — 0 은 0, 소비 전력로 쓰지 않는다.
 */
export function summarizeRackCapacity(layout: RackLayout): RackCapacitySummary {
  const totalUnits = layout.totalUnits
  const usedUnits = layout.devices.reduce((sum, d) => sum + d.unitSize, 0)
  const freeUnits = Math.max(0, totalUnits - usedUnits)
  const occupancyPercent = totalUnits > 0 ? Math.round((usedUnits / totalUnits) * 1000) / 10 : null
  const capacityMismatch =
    (layout.serverUsedUnits !== null && layout.serverUsedUnits !== usedUnits) ||
    (layout.serverFreeUnits !== null && layout.serverFreeUnits !== freeUnits)
  const kw = layout.powerCapacityKw
  const powerCapacityInvalid = kw !== null && (!Number.isFinite(kw) || kw < 0)
  return {
    totalUnits,
    usedUnits,
    freeUnits,
    occupancyPercent,
    serverUsedUnits: layout.serverUsedUnits,
    serverFreeUnits: layout.serverFreeUnits,
    capacityMismatch,
    powerCapacityKw: powerCapacityInvalid ? null : kw,
    powerCapacityInvalid,
  }
}

export interface AggregateCapacity {
  rackCount: number
  totalUnits: number
  usedUnits: number
  freeUnits: number
  occupancyPercent: number | null
  mismatchRackCount: number
  /** 전력 용량 합 — 어느 랙이든 null 이면 "일부 미제공" */
  powerCapacityKw: number
  powerCapacityPartial: boolean
}

/** 선택 없음 단계 — 조회된 레이아웃의 사실값 합산(추정 아님, DIFF-036). */
export function aggregateCapacity(summaries: readonly RackCapacitySummary[]): AggregateCapacity {
  const totalUnits = summaries.reduce((s, c) => s + c.totalUnits, 0)
  const usedUnits = summaries.reduce((s, c) => s + c.usedUnits, 0)
  return {
    rackCount: summaries.length,
    totalUnits,
    usedUnits,
    freeUnits: Math.max(0, totalUnits - usedUnits),
    occupancyPercent: totalUnits > 0 ? Math.round((usedUnits / totalUnits) * 1000) / 10 : null,
    mismatchRackCount: summaries.filter((c) => c.capacityMismatch).length,
    powerCapacityKw: summaries.reduce((s, c) => s + (c.powerCapacityKw ?? 0), 0),
    powerCapacityPartial: summaries.some((c) => c.powerCapacityKw === null),
  }
}

export const UNTYPED_LABEL = '유형 미지정'

/** 장비 수 = 병합 후 devices.length(DIFF-010). 유형은 assetType 원문 기준 집계(FR-054). */
export function summarizeComposition(layouts: readonly RackLayout[]): RackCompositionSummary {
  const counts = new Map<string, number>()
  let deviceCount = 0
  let excludedUnitCount = 0
  for (const layout of layouts) {
    deviceCount += layout.devices.length
    excludedUnitCount += layout.excludedUnitCount
    for (const d of layout.devices) {
      const key = d.type === '' ? UNTYPED_LABEL : d.type
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  const byType = [...counts.entries()]
    .map(([type, count]) => ({ type, label: type, count }))
    // 건수 내림차순 → "유형 미지정" 은 항상 마지막 → 코드포인트 순(로케일 무관 결정적)
    .sort((a, b) =>
      b.count - a.count ||
      Number(a.type === UNTYPED_LABEL) - Number(b.type === UNTYPED_LABEL) ||
      (a.type < b.type ? -1 : a.type > b.type ? 1 : 0),
    )
  return { deviceCount, byType, excludedUnitCount }
}

export type HardwareOutcome =
  | { kind: 'result'; live: boolean; detail: RackUnitHardware | null }
  | { kind: 'error'; reason: Extract<UnavailableReason, 'fetch-failed' | 'contract-error'> }
  | { kind: 'pending' }

/**
 * RACK-LAYOUT-API-UI-DIFF-037: 응답 3분기 → 상태·신선도·사유.
 * BMC 미연동(bmcEndpointId null)은 조회 없이 판정한다(호출 절감). 'pending' 은 null 을 돌려줘 집계에서 제외한다.
 */
export function toDeviceHealthReading(
  rackId: number,
  device: RackDevice,
  outcome: HardwareOutcome,
): DeviceHealthReading | null {
  const base = { rackId, unitId: device.unitId, rawHealth: null, powerState: null, collectedAt: null }
  if (device.bmcEndpointId === null) {
    return { ...base, health: 'unknown', freshness: 'unavailable', unavailableReason: 'bmc-not-linked' }
  }
  if (outcome.kind === 'pending') return null
  if (outcome.kind === 'error') {
    return { ...base, health: 'unknown', freshness: 'unavailable', unavailableReason: outcome.reason }
  }
  if (outcome.detail === null) {
    // 200 + data 없음 — 서버가 미연동으로 판정한 경우(DIFF-014)
    return { ...base, health: 'unknown', freshness: 'unavailable', unavailableReason: 'bmc-not-linked' }
  }
  const hw = outcome.detail.hardware
  return {
    ...base,
    health: healthFromRedfish(hw.health),
    rawHealth: hw.health,
    powerState: hw.powerState,
    freshness: outcome.live ? 'fresh' : 'stale',
    collectedAt: outcome.detail.collectedAt,
    unavailableReason: null,
  }
}

export function countHealth(readings: readonly (DeviceHealthReading | null)[]): HealthCounts {
  const counts: HealthCounts = { normal: 0, warning: 0, critical: 0, unknown: 0, pending: 0 }
  for (const r of readings) {
    if (r === null) counts.pending += 1
    else counts[r.health] += 1
  }
  return counts
}

/**
 * 경과 시간 라벨 — 임계 판정 없음(clarify Q6). 해석 불가·미래 시각은 null.
 * `now` 는 호출자가 주입한다(순수 함수 — 현재 시각 생성 금지).
 */
export function elapsedLabel(iso: string | null, now: Date): string | null {
  if (iso === null) return null
  const t = Date.parse(iso)
  if (!Number.isFinite(t)) return null
  const diffMs = now.getTime() - t
  if (diffMs < 0) return null
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return '방금 전'
  if (minutes < 60) return `${minutes}분 전`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}시간 전`
  return `${Math.floor(hours / 24)}일 전`
}
