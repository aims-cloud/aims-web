/**
 * 019 Phase 3 — 운영 정보 모델 순수 함수 (tasks T122). node --test, 새 패키지 없음.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  aggregateCapacity,
  countHealth,
  elapsedLabel,
  summarizeComposition,
  summarizeRackCapacity,
  toDeviceHealthReading,
} from '../../src/features/rack-layout/model/rackOperationsSummary.ts'
import { healthFromRedfish } from '../../src/features/rack-layout/model/rackOperationsPresentation.ts'
import {
  focusedRackIdOf,
  reconcileSelection,
  selectDevice,
  selectRack,
  stepUp,
} from '../../src/features/rack-layout/model/rackOperationsSelection.ts'
import { resolveNodeId } from '../../src/features/rack-layout/model/operationalLink.ts'
import type { RackDevice, RackLayout } from '../../src/features/rack-layout/types/rackLayout.ts'

const rack = { id: 1, name: 'R1', category: '', location: '', floorNo: '', zoneName: '', rowNo: '', positionNo: '', totalUnits: 42, powerCapacityKw: 0 }

function device(unitId: number, startUnit: number, unitSize: number, type = 'SERVER', bmc: string | null = 'aio01'): RackDevice {
  return { unitId, name: `d${unitId}`, type, startUnit, unitSize, colorKey: 'green', bmcEndpointId: bmc }
}

function layout(devices: RackDevice[], over: Partial<RackLayout> = {}): RackLayout {
  return { rack, totalUnits: 42, devices, excludedUnitCount: 0, serverUsedUnits: null, serverFreeUnits: null, powerCapacityKw: 0, ...over }
}

test('summarizeRackCapacity: 슬롯 집계가 권위값, 점유율 소수 1자리, 전력 용량 0 유지', () => {
  const c = summarizeRackCapacity(layout([device(1, 1, 2), device(2, 10, 1)]))
  assert.equal(c.usedUnits, 3)
  assert.equal(c.freeUnits, 39)
  assert.equal(c.occupancyPercent, 7.1)
  assert.equal(c.capacityMismatch, false)
  assert.equal(c.powerCapacityKw, 0)
})

test('summarizeRackCapacity: 서버 usedUnits 불일치는 표기 플래그만, 값은 슬롯 집계 유지', () => {
  const c = summarizeRackCapacity(layout([device(1, 1, 1)], { serverUsedUnits: 9, serverFreeUnits: 33 }))
  assert.equal(c.usedUnits, 1)
  assert.equal(c.capacityMismatch, true)
  assert.equal(c.serverUsedUnits, 9)
})

test('summarizeRackCapacity: 총 U 0 → 점유율 null, 음수 전력 용량 → invalid', () => {
  const c = summarizeRackCapacity(layout([], { totalUnits: 0, powerCapacityKw: -1 }))
  assert.equal(c.occupancyPercent, null)
  assert.equal(c.powerCapacityInvalid, true)
  assert.equal(c.powerCapacityKw, null)
})

test('aggregateCapacity: 합계 기준 점유율, 전력 용량 null 포함 시 partial', () => {
  const a = aggregateCapacity([
    summarizeRackCapacity(layout([device(1, 1, 21)])),
    summarizeRackCapacity(layout([], { powerCapacityKw: null })),
  ])
  assert.equal(a.rackCount, 2)
  assert.equal(a.occupancyPercent, 25)
  assert.equal(a.powerCapacityPartial, true)
})

test('summarizeComposition: 병합 장비 1건으로 셈, 유형 없음은 "유형 미지정"', () => {
  const s = summarizeComposition([layout([device(1, 1, 4, 'STORAGE'), device(2, 10, 1, ''), device(3, 20, 1, 'SERVER')])])
  assert.equal(s.deviceCount, 3)
  assert.deepEqual(s.byType.map((e) => [e.label, e.count]), [['SERVER', 1], ['STORAGE', 1], ['유형 미지정', 1]])
})

test('healthFromRedfish: 표준 3값만 매핑, 그 외·null 은 unknown(정상 간주 금지)', () => {
  assert.equal(healthFromRedfish('OK'), 'normal')
  assert.equal(healthFromRedfish('Warning'), 'warning')
  assert.equal(healthFromRedfish('Critical'), 'critical')
  assert.equal(healthFromRedfish('ok'), 'unknown')
  assert.equal(healthFromRedfish('Degraded'), 'unknown')
  assert.equal(healthFromRedfish(null), 'unknown')
})

test('toDeviceHealthReading: BMC 미연동은 조회 없이 unavailable/bmc-not-linked', () => {
  const r = toDeviceHealthReading(1, device(1, 1, 1, 'SERVER', null), { kind: 'pending' })
  assert.equal(r?.health, 'unknown')
  assert.equal(r?.unavailableReason, 'bmc-not-linked')
})

test('toDeviceHealthReading: pending 은 null, 오류는 사유 보존, 스냅샷은 stale + collectedAt', () => {
  assert.equal(toDeviceHealthReading(1, device(1, 1, 1), { kind: 'pending' }), null)
  assert.equal(toDeviceHealthReading(1, device(1, 1, 1), { kind: 'error', reason: 'fetch-failed' })?.unavailableReason, 'fetch-failed')
  const hw = { endpointId: 'aio01', manufacturer: null, model: null, serialNumber: null, hostName: null, powerState: 'On', health: 'Warning', cpuModel: null, cpuCount: null, coreCount: null, threadCount: null, memoryGiB: null }
  const snap = toDeviceHealthReading(1, device(1, 1, 1), { kind: 'result', live: false, detail: { live: false, collectedAt: '2026-11-19T00:00:00Z', hardware: hw } })
  assert.equal(snap?.health, 'warning')
  assert.equal(snap?.freshness, 'stale')
  assert.equal(snap?.collectedAt, '2026-11-19T00:00:00Z')
  const live = toDeviceHealthReading(1, device(1, 1, 1), { kind: 'result', live: true, detail: { live: true, collectedAt: null, hardware: { ...hw, health: 'Degraded' } } })
  assert.equal(live?.health, 'unknown')
  assert.equal(live?.rawHealth, 'Degraded')
  assert.equal(live?.freshness, 'fresh')
})

test('countHealth: null 은 pending 으로 분리', () => {
  const c = countHealth([null, toDeviceHealthReading(1, device(1, 1, 1, 'SERVER', null), { kind: 'pending' })])
  assert.deepEqual(c, { normal: 0, warning: 0, critical: 0, unknown: 1, pending: 1 })
})

test('elapsedLabel: 임계 없음, 분/시간/일, 미래·해석 불가는 null', () => {
  const now = new Date('2026-11-19T10:00:00Z')
  assert.equal(elapsedLabel('2026-11-19T09:50:00Z', now), '10분 전')
  assert.equal(elapsedLabel('2026-11-19T07:00:00Z', now), '3시간 전')
  assert.equal(elapsedLabel('2026-11-10T07:00:00Z', now), '9일 전')
  assert.equal(elapsedLabel('2026-11-19T10:00:30Z', now), null)
  assert.equal(elapsedLabel('n/a', now), null)
  assert.equal(elapsedLabel(null, now), null)
})

test('selection: 장비 → 랙 → 없음 한 단계씩, 포커스 랙 파생, 필터 이탈 시 없음', () => {
  const d = selectDevice(3, 7)
  assert.equal(focusedRackIdOf(d), 3)
  assert.deepEqual(stepUp(d), selectRack(3))
  assert.deepEqual(stepUp(selectRack(3)), { kind: 'none' })
  assert.equal(reconcileSelection(d, new Set([3])), d)
  assert.deepEqual(reconcileSelection(d, new Set([4])), { kind: 'none' })
})

test('operationalLink: 연결 키 미제공 → 항상 null(추정 금지)', () => {
  assert.equal(resolveNodeId(device(1, 1, 1, 'SERVER', 'aio01')), null)
})
