/**
 * 032-openstack-floating-ip — 선택 정리 규칙 (tasks T018, research R-16, ui-contract §8).
 * (c) 검색·페이지 전환 후 잘못된 행 강조: visibleIds는 필터 결과 전체이므로 페이지 전환으로는 선택이 바뀌지 않는다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  keepCurrentIfEmpty,
  reconcileSelection,
  selectedIdOf,
} from '../../src/features/openstack-floating-ip/model/floatingIpSelection.ts'
import { fixtureOpenstackFloatingIpRepository as repo } from '../../src/features/openstack-floating-ip/repository/fixtureOpenstackFloatingIpRepository.ts'
import { matchesFloatingIpSearch } from '../../src/features/openstack-floating-ip/model/openstackFloatingIpSearch.ts'

const all = repo.listFloatingIps()
const allIds = new Set(all.map((f) => f.id))

test('selectedIdOf', () => {
  assert.equal(selectedIdOf({}), null)
  assert.equal(selectedIdOf({ A: false }), null)
  assert.equal(selectedIdOf({ A: true }), 'A')
})

test('reconcileSelection: 필터 결과에 없으면 해제, 있으면 동일 참조', () => {
  const sel = { A: true }
  assert.deepEqual(reconcileSelection(sel, new Set(['B', 'C'])), {})
  assert.equal(reconcileSelection(sel, new Set(['A', 'B'])), sel)
  const empty = {}
  assert.equal(reconcileSelection(empty, new Set()), empty)
})

test('keepCurrentIfEmpty: 재클릭으로 모두 false면 이전 선택 유지', () => {
  const prev = { A: true }
  assert.equal(keepCurrentIfEmpty(prev, { A: false }), prev)
  assert.deepEqual(keepCurrentIfEmpty(prev, { B: true }), { B: true })
})

test('(c) 페이지 전환: visibleIds = 전체 27건이면 3페이지 행 선택도 유지', () => {
  const thirdPageRow = all[22]
  const sel = { [thirdPageRow.id]: true }
  assert.equal(reconcileSelection(sel, allIds), sel)
})

test('(c) 검색으로 visibleIds 축소 시 빠진 선택은 해제, 남은 선택은 유지', () => {
  const aIds = new Set(all.filter((f) => matchesFloatingIpSearch(f, '203.0.113')).map((f) => f.id))
  const nonA = all.find((f) => !aIds.has(f.id))!
  const a = all.find((f) => aIds.has(f.id))!
  assert.deepEqual(reconcileSelection({ [nonA.id]: true }, aIds), {})
  const keep = { [a.id]: true }
  assert.equal(reconcileSelection(keep, aIds), keep)
})
