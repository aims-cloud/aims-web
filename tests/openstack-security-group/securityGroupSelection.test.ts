/**
 * 031-openstack-security-group — 선택 정리 규칙 (tasks T019, research R-15, ui-contract §9).
 * (c) 페이지 이동 후 잘못된 행 강조: visibleIds는 필터 결과 전체이므로 페이지 전환으로는 선택이 바뀌지 않는다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  keepCurrentIfEmpty,
  reconcileSelection,
  selectedIdOf,
} from '../../src/features/openstack-security-group/model/securityGroupSelection.ts'
import { fixtureOpenstackSecurityGroupRepository as repo } from '../../src/features/openstack-security-group/repository/fixtureOpenstackSecurityGroupRepository.ts'
import { matchesSecurityGroupSearch } from '../../src/features/openstack-security-group/model/openstackSecurityGroupSearch.ts'

const all = repo.listSecurityGroups()
const allIds = new Set(all.map((g) => g.id))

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

test('(c) 페이지 전환: visibleIds = 전체 26건이면 3페이지 행 선택도 유지', () => {
  const thirdPageRow = all[22]
  const sel = { [thirdPageRow.id]: true }
  assert.equal(reconcileSelection(sel, allIds), sel)
})

test('검색으로 visibleIds 축소 시 빠진 선택은 해제, 남은 선택은 유지', () => {
  const webIds = new Set(all.filter((g) => matchesSecurityGroupSearch(g, 'web')).map((g) => g.id))
  const nonWeb = all.find((g) => !webIds.has(g.id))!
  const web = all.find((g) => webIds.has(g.id))!
  assert.deepEqual(reconcileSelection({ [nonWeb.id]: true }, webIds), {})
  const keep = { [web.id]: true }
  assert.equal(reconcileSelection(keep, webIds), keep)
})
