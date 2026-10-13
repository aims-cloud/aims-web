/**
 * 032-openstack-floating-ip — 검색 규칙 (tasks T019, research R-03·R-04, FR-012·043, clarify FIP-DIFF-011).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  matchesByFields,
  matchesFloatingIpSearch,
  normalizeKeyword,
} from '../../src/features/openstack-floating-ip/model/openstackFloatingIpSearch.ts'
import { fixtureOpenstackFloatingIpRepository as repo } from '../../src/features/openstack-floating-ip/repository/fixtureOpenstackFloatingIpRepository.ts'

const fips = repo.listFloatingIps()
const histories = fips.flatMap((f) => repo.listHistories(f.id))
const countFips = (k: string) => fips.filter((f) => matchesFloatingIpSearch(f, k)).length
const countHistories = (k: string) => histories.filter((h) => matchesByFields(k, [h.user])).length

test('normalizeKeyword: trim·소문자', () => {
  assert.equal(normalizeKeyword('  ACTIVE '), 'active')
})

test('목록: 공백만 → 전체, IP 주소 앞부분·중간 부분 일치, "." 단순 포함', () => {
  assert.equal(countFips(''), fips.length)
  assert.equal(countFips('   '), fips.length)
  assert.ok(countFips('203.0.113') >= 10)
  assert.equal(countFips('.250'), 1)
  assert.ok(countFips('198.51.100.2') >= 5)
  assert.equal(countFips('203.0.113.10'), 1)
})

test('목록: Pool·상태·Fixed 주소·배포영역은 검색하지 않음', () => {
  assert.equal(countFips('external'), 0)
  assert.equal(countFips('Active'), 0)
  assert.equal(countFips('down'), 0)
  assert.equal(countFips('10.0.'), 0)
  assert.equal(countFips('Openstack-A팜'), 0)
})

test('이력: 사용자 컬럼만, 작업명은 0건', () => {
  assert.ok(countHistories('fixture-user-01') > 0)
  assert.equal(countHistories('FIXTURE-USER-01'), countHistories('fixture-user-01'))
  assert.equal(countHistories('IP 연결'), 0)
  assert.equal(countHistories(''), histories.length)
})
