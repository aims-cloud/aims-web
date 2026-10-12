/**
 * 030-openstack-image — 검색 규칙 (tasks T019, research R-03, FR-014).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { matchesImageSearch, normalizeKeyword } from '../../src/features/openstack-image/model/openstackImageSearch.ts'
import { fixtureOpenstackImageRepository as repo } from '../../src/features/openstack-image/repository/fixtureOpenstackImageRepository.ts'

const images = repo.listImages()

test('공백만인 검색어는 전체', () => {
  assert.equal(normalizeKeyword('   '), '')
  assert.equal(images.filter((i) => matchesImageSearch(i, '   ')).length, images.length)
})

test('이미지명 부분 일치·대소문자 무시', () => {
  const upper = images.filter((i) => matchesImageSearch(i, 'UBUNTU')).length
  const lower = images.filter((i) => matchesImageSearch(i, 'ubuntu')).length
  assert.ok(upper >= 4)
  assert.equal(upper, lower)
})

test('배포영역·디스크 포맷·상태 문자열은 검색 대상이 아니다', () => {
  assert.equal(images.filter((i) => matchesImageSearch(i, 'Openstack-A팜')).length, 0)
  assert.equal(images.filter((i) => matchesImageSearch(i, 'qcow2')).length, 0)
  assert.equal(images.filter((i) => matchesImageSearch(i, 'Active')).length, 0)
})

test('60자 초과 이름의 중간 토큰도 매칭된다', () => {
  const long = images.find((i) => i.name.length > 60)
  assert.ok(long)
  assert.ok(matchesImageSearch(long, 'cloud-init'))
})
