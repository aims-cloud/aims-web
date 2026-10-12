/**
 * 030-openstack-image — fixture 분포·무결성 (tasks T016, data-model §3·§4, FR-050~052).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixtureOpenstackImageRepository as repo } from '../../src/features/openstack-image/repository/fixtureOpenstackImageRepository.ts'
import { fixtureOpenstackFlavorRepository as flavorRepo } from '../../src/features/openstack-flavor/repository/fixtureOpenstackFlavorRepository.ts'
import { matchesImageSearch } from '../../src/features/openstack-image/model/openstackImageSearch.ts'

const images = repo.listImages()

test('이미지 27건 이상, ID 유일, 결정적 UUID(-8001-) 형식, 029 ID와 겹치지 않음', () => {
  assert.ok(images.length >= 27)
  const ids = new Set(images.map((i) => i.id))
  assert.equal(ids.size, images.length)
  for (const i of images) assert.match(i.id, /^00000000-0000-4000-8001-\d{12}$/)
  const flavorIds = new Set(flavorRepo.listFlavors().map((f) => f.id))
  for (const id of ids) assert.ok(!flavorIds.has(id), `029 사양 ID와 중복: ${id}`)
})

test('sizeMb 정수 ≥ 1, 이름·배포영역 비어 있지 않음', () => {
  for (const i of images) {
    assert.ok(Number.isInteger(i.sizeMb) && i.sizeMb >= 1, `${i.name}: ${i.sizeMb}`)
    assert.ok(i.name.length > 0 && i.deploymentZone.length > 0)
  }
})

test('표시 규칙·정렬 검증용 분포 (FR-052)', () => {
  const count = <K extends keyof (typeof images)[number]>(key: K, value: (typeof images)[number][K]) =>
    images.filter((i) => i[key] === value).length
  for (const s of ['Active', 'Queued', 'Saving', 'Deactivated'] as const) assert.ok(count('status', s) >= 1, s)
  for (const v of ['public', 'private'] as const) assert.ok(count('visibility', v) >= 1, v)
  assert.ok(count('isProtected', true) >= 1)
  assert.ok(new Set(images.map((i) => i.diskFormat)).size >= 3)
  assert.ok(images.some((i) => i.sizeMb % 1024 !== 0), 'MB 표시 레코드')
  assert.ok(images.some((i) => i.sizeMb % 1024 === 0), 'GB 표시 레코드')
  assert.ok(images.some((i) => i.name.length > 60), '60자 초과 이름')
  assert.ok(images.some((i) => i.name.includes(' ')), '공백 포함 이름')
  assert.ok(new Set(images.map((i) => i.deploymentZone)).size >= 2)
  assert.ok(images.length > 20, '10건 기준 3페이지 이상')
})

test('검색 토큰 분포: rocky ≥ 4, ubuntu ≥ 4, minimal ≥ 3', () => {
  assert.ok(images.filter((i) => matchesImageSearch(i, 'rocky')).length >= 4)
  assert.ok(images.filter((i) => matchesImageSearch(i, 'ubuntu')).length >= 4)
  assert.ok(images.filter((i) => matchesImageSearch(i, 'minimal')).length >= 3)
})

test('Figma 자리표시자 행을 전 필드 그대로 복사하지 않았다', () => {
  assert.ok(
    !images.some(
      (i) =>
        i.deploymentZone === 'Openstack-A팜' &&
        i.name === 'OP-Rocky-9.6-Minimal-10G' &&
        i.status === 'Active' &&
        i.diskFormat === 'qcow2' &&
        i.sizeMb === 40960 &&
        i.visibility === 'public' &&
        i.isProtected === false,
    ),
  )
})

test('repository 참조 안정성 (C-3)·미존재 undefined·쓰기 메서드 없음 (C-2·C-7)', () => {
  assert.equal(repo.listImages(), images)
  for (const i of images) assert.equal(repo.getImage(i.id), i)
  assert.equal(repo.getImage('not-exist'), undefined)
  assert.equal(repo.getImage(''), undefined)
  assert.deepEqual(Object.keys(repo).sort(), ['getImage', 'listImages'])
})
