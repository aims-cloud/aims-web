/**
 * 019 Phase 3 — 활성 알람 판정 (tasks T133, clarify Q4). node --test.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isActiveAlarm, toActiveAlarmSummary } from '../../src/features/rack-layout/model/rackOperationsAlarms.ts'
import { mapHistoryItem } from '../../src/features/alarm/api/alarmMapper.ts'

const base = { alarmId: 1, occurredAt: '2026-11-19T01:00:00Z', level: 'WARNING' }

test('isActiveAlarm: OPEN·ACKNOWLEDGED 활성, RESOLVED·억제·상태 없음 비활성', () => {
  assert.equal(isActiveAlarm({ status: 'OPEN', inhibited: false }), true)
  assert.equal(isActiveAlarm({ status: 'ACKNOWLEDGED', inhibited: null }), true)
  assert.equal(isActiveAlarm({ status: 'RESOLVED', inhibited: false }), false)
  assert.equal(isActiveAlarm({ status: 'OPEN', inhibited: true }), false)
  assert.equal(isActiveAlarm({ status: null, inhibited: false }), false)
})

test('mapHistoryItem: status·inhibited 가산 — enum 밖은 null, 기존 필드 불변', () => {
  const vm = mapHistoryItem({ ...base, status: 'ACKNOWLEDGED', inhibited: true, acknowledged: true })
  assert.equal(vm.status, 'ACKNOWLEDGED')
  assert.equal(vm.inhibited, true)
  assert.equal(vm.ack.status, 'acked')
  const unknown = mapHistoryItem({ ...base, status: 'WEIRD' })
  assert.equal(unknown.status, null)
  assert.equal(unknown.inhibited, null)
})

test('toActiveAlarmSummary: 레벨별 건수와 상태 미제공 분리', () => {
  const items = [
    mapHistoryItem({ ...base, alarmId: 1, level: 'CRITICAL', status: 'OPEN' }),
    mapHistoryItem({ ...base, alarmId: 2, level: 'WARNING', status: 'ACKNOWLEDGED', inhibited: true }),
    mapHistoryItem({ ...base, alarmId: 3, level: 'INFO', status: 'RESOLVED' }),
    mapHistoryItem({ ...base, alarmId: 4, level: 'INFO' }),
  ]
  const s = toActiveAlarmSummary(items)
  assert.equal(s.items.length, 1)
  assert.deepEqual(s.byLevel, { critical: 1, warning: 0, info: 0 })
  assert.equal(s.unknownStatusCount, 1)
})
