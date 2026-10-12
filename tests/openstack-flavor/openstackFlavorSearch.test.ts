/**
 * 029-openstack-flavor — 검색 규칙 (tasks T018, research R-05, FR-014).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { matchesByField, matchesFlavorSearch, normalizeKeyword } from '../../src/features/openstack-flavor/model/openstackFlavorSearch.ts'
import { fixtureOpenstackFlavorRepository as repo } from '../../src/features/openstack-flavor/repository/fixtureOpenstackFlavorRepository.ts'

const flavors = repo.listFlavors()

test('공백만인 검색어는 전체', () => {
  assert.equal(normalizeKeyword('   '), '')
  assert.equal(flavors.filter((f) => matchesFlavorSearch(f, '   ')).length, flavors.length)
})

test('대소문자 무시·부분 일치', () => {
  const upper = flavors.filter((f) => matchesFlavorSearch(f, 'LARGE'))
  const lower = flavors.filter((f) => matchesFlavorSearch(f, 'large'))
  assert.ok(upper.length >= 4)
  assert.deepEqual(upper, lower)
  assert.ok(flavors.filter((f) => matchesFlavorSearch(f, ' m1 ')).length >= 5)
})

test('배포영역·숫자는 검색 대상이 아니다 (사양명 단일 컬럼)', () => {
  assert.equal(flavors.filter((f) => matchesFlavorSearch(f, 'Openstack-A팜')).length, 0)
  assert.equal(flavors.filter((f) => matchesFlavorSearch(f, '00000000-0000')).length, 0)
  assert.equal(flavors.filter((f) => matchesFlavorSearch(f, 'zzz-none')).length, 0)
})

test('matchesByField: 지정 컬럼 기준', () => {
  const row = { user: 'Admin', ip: '10.0.0.1' }
  assert.ok(matchesByField(row, 'adm', (r) => r.user))
  assert.ok(!matchesByField(row, '10.0', (r) => r.user))
  assert.ok(matchesByField(row, '', (r) => r.user))
})
