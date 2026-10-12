/**
 * 029-openstack-flavor — 선택 정리 규칙 (tasks T017, research R-15, FR-020·023).
 * (c) 검색·페이지 전환 후 잘못된 행 강조 회귀를 순수 함수 단위에서 막는다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  keepCurrentIfEmpty,
  reconcileSelection,
  selectedIdOf,
} from '../../src/features/openstack-flavor/model/flavorSelection.ts'
import { fixtureOpenstackFlavorRepository as repo } from '../../src/features/openstack-flavor/repository/fixtureOpenstackFlavorRepository.ts'

test('selectedIdOf: 빈 선택 null, true인 키 반환', () => {
  assert.equal(selectedIdOf({}), null)
  assert.equal(selectedIdOf({ A: false }), null)
  assert.equal(selectedIdOf({ A: true }), 'A')
})

test('reconcileSelection: 선택 행이 필터 결과에 없으면 해제, 있으면 동일 참조', () => {
  const sel = { A: true }
  assert.deepEqual(reconcileSelection(sel, new Set(['B', 'C'])), {})
  assert.equal(reconcileSelection(sel, new Set(['A', 'B'])), sel)
  const empty = {}
  assert.equal(reconcileSelection(empty, new Set(['A'])), empty)
})

test('페이지 전환 시나리오: visibleIds는 필터 결과 전체이므로 3페이지 행 선택도 유지된다', () => {
  const all = repo.listFlavors()
  const thirdPageRow = all[22] // 10건 기준 3페이지
  const sel = { [thirdPageRow.id]: true }
  const visible = new Set(all.map((f) => f.id))
  assert.equal(reconcileSelection(sel, visible), sel)
})

test('검색 시나리오: 필터 결과에서 빠지면 해제, 남아 있어도 페이지 로직은 handleSearch가 별도 해제', () => {
  const all = repo.listFlavors()
  const target = all.find((f) => f.name === 'hpc.64c')
  assert.ok(target)
  const m1Only = new Set(all.filter((f) => f.name.startsWith('m1.')).map((f) => f.id))
  assert.deepEqual(reconcileSelection({ [target.id]: true }, m1Only), {})
})

test('keepCurrentIfEmpty: 재클릭(모두 false)은 이전 유지, 다른 행은 교체', () => {
  const prev = { A: true }
  assert.equal(keepCurrentIfEmpty(prev, { A: false }), prev)
  assert.equal(keepCurrentIfEmpty(prev, {}), prev)
  assert.deepEqual(keepCurrentIfEmpty(prev, { B: true }), { B: true })
})
