/**
 * 030-openstack-image — 선택 정리 규칙 (tasks T018, research R-15, FR-020·023).
 * (c) 검색·페이지 전환 후 잘못된 행 강조를 순수 함수 단위에서 막는다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { keepCurrentIfEmpty, reconcileSelection, selectedIdOf } from '../../src/features/openstack-image/model/imageSelection.ts'
import { fixtureOpenstackImageRepository as repo } from '../../src/features/openstack-image/repository/fixtureOpenstackImageRepository.ts'
import { matchesImageSearch } from '../../src/features/openstack-image/model/openstackImageSearch.ts'

test('선택 행이 필터 결과에 없으면 해제, 있으면 동일 참조 유지', () => {
  const sel = { A: true }
  assert.deepEqual(reconcileSelection(sel, new Set(['B', 'C'])), {})
  assert.equal(reconcileSelection(sel, new Set(['A', 'B'])), sel)
  const empty = {}
  assert.equal(reconcileSelection(empty, new Set(['A'])), empty)
})

test('재클릭(모두 false)은 이전 선택 유지, 다른 행은 교체', () => {
  assert.deepEqual(keepCurrentIfEmpty({ A: true }, { A: false }), { A: true })
  assert.deepEqual(keepCurrentIfEmpty({ A: true }, { B: true }), { B: true })
  assert.equal(selectedIdOf({}), null)
  assert.equal(selectedIdOf({ A: false, B: true }), 'B')
})

test('페이지 전환: visibleIds는 필터 결과 전체(27건)라 3페이지 행 선택도 유지된다', () => {
  const images = repo.listImages()
  const all = new Set(images.map((i) => i.id))
  const thirdPageId = images[22].id
  const sel = { [thirdPageId]: true }
  assert.equal(reconcileSelection(sel, all), sel)
})

test('검색으로 필터 결과가 줄어 선택 행이 빠지면 해제된다', () => {
  const images = repo.listImages()
  const target = images.find((i) => i.name.startsWith('custom-'))
  assert.ok(target)
  const rockyIds = new Set(images.filter((i) => matchesImageSearch(i, 'rocky')).map((i) => i.id))
  assert.deepEqual(reconcileSelection({ [target.id]: true }, rockyIds), {})
})
