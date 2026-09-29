/**
 * 010-alarm-management Phase 3 — 필터 조회 조건의 종속 정리·scope 불변식 (tasks T117, R8).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  initialHistoryQuery,
  initialPolicyQuery,
  withHistoryFilter,
  withPolicyFilter,
} from '../../src/features/alarm/model/alarmQuery.ts'

const TODAY = new Date(2026, 8, 29)

test('초기 조건: roleName·areaId 는 null(전체)', () => {
  const q = initialHistoryQuery(TODAY)
  assert.equal(q.roleName, null)
  assert.equal(q.areaId, null)
  const p = initialPolicyQuery()
  assert.equal(p.roleName, null)
  assert.equal(p.areaId, null)
})

test('역할 변경 → areaId null + page 1', () => {
  const q = { ...initialHistoryQuery(TODAY), roleName: 'r1', areaId: 'mdc-a', page: 4 }
  const next = withHistoryFilter(q, { roleName: 'r2' })
  assert.equal(next.roleName, 'r2')
  assert.equal(next.areaId, null)
  assert.equal(next.page, 1)
  const cleared = withHistoryFilter(q, { roleName: null })
  assert.equal(cleared.roleName, null)
  assert.equal(cleared.areaId, null)
})

test('배포영역만 변경 → roleName 유지, 같은 역할 재선택은 areaId 유지', () => {
  const q = { ...initialHistoryQuery(TODAY), roleName: 'r1', areaId: 'mdc-a' }
  const next = withHistoryFilter(q, { areaId: 'mdc-b' })
  assert.equal(next.roleName, 'r1')
  assert.equal(next.areaId, 'mdc-b')
  const same = withHistoryFilter(q, { roleName: 'r1' })
  assert.equal(same.areaId, 'mdc-a')
})

test('정책 필터도 동일 규칙', () => {
  const q = { ...initialPolicyQuery(), roleName: 'r1', areaId: 'mdc-a', page: 2 }
  const next = withPolicyFilter(q, { roleName: 'r9' })
  assert.deepEqual([next.roleName, next.areaId, next.page], ['r9', null, 1])
  const area = withPolicyFilter(q, { areaId: 'x' })
  assert.deepEqual([area.roleName, area.areaId], ['r1', 'x'])
})

test('scope 모드에서는 roleName·areaId patch 를 무시하고 null 을 유지한다(DIFF-048)', () => {
  const scope = { roleName: 'scope-role', areaId: 'TB:scope' }
  const q = initialHistoryQuery(TODAY, null, scope)
  const next = withHistoryFilter(q, { roleName: 'r1', areaId: 'mdc-a' })
  assert.equal(next.roleName, null)
  assert.equal(next.areaId, null)
  assert.deepEqual(next.scope, scope)
  const p = withPolicyFilter(initialPolicyQuery(scope), { roleName: 'r1' })
  assert.equal(p.roleName, null)
})

test('기존 조건(레벨·기간·검색)과 함께 적용된다', () => {
  const q = withHistoryFilter(initialHistoryQuery(TODAY), { level: 'critical', keyword: 'cpu', roleName: 'r1' })
  assert.deepEqual([q.level, q.keyword, q.roleName, q.areaId, q.page], ['critical', 'cpu', 'r1', null, 1])
})
