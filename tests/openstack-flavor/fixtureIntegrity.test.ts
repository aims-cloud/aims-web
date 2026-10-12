/**
 * 029-openstack-flavor — fixture 분포·무결성 (tasks T015, data-model §3·§4, FR-060~062).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixtureOpenstackFlavorRepository as repo } from '../../src/features/openstack-flavor/repository/fixtureOpenstackFlavorRepository.ts'
import { matchesFlavorSearch } from '../../src/features/openstack-flavor/model/openstackFlavorSearch.ts'

const flavors = repo.listFlavors()

test('사양 26건 이상, ID 유일, 결정적 UUID 형식', () => {
  assert.ok(flavors.length >= 26)
  const ids = new Set(flavors.map((f) => f.id))
  assert.equal(ids.size, flavors.length)
  for (const f of flavors) assert.match(f.id, /^00000000-0000-4000-8000-\d{12}$/)
})

test('숫자 필드는 정수(rxTxFactor 제외)·음수 없음, 이름·배포영역 비어 있지 않음', () => {
  for (const f of flavors) {
    for (const v of [f.vcpus, f.memoryMb, f.rootDiskGb, f.ephemeralDiskGb, f.swapDiskGb]) {
      assert.ok(Number.isInteger(v) && v >= 0, `${f.name}: ${v}`)
    }
    assert.ok(f.vcpus >= 1 && f.memoryMb >= 1)
    assert.ok(f.rxTxFactor > 0)
    assert.ok(f.name.length > 0 && f.deploymentZone.length > 0)
  }
})

test('표시 규칙·정렬 검증용 분포 (FR-062)', () => {
  assert.ok(flavors.some((f) => f.memoryMb % 1024 !== 0), 'MB 표시 레코드')
  assert.ok(flavors.some((f) => f.memoryMb % 1024 === 0), 'GB 표시 레코드')
  assert.ok(flavors.some((f) => f.ephemeralDiskGb === 0))
  assert.ok(flavors.some((f) => f.swapDiskGb === 0))
  assert.ok(flavors.some((f) => f.rootDiskGb === 0))
  assert.ok(flavors.filter((f) => !f.isPublic).length >= 1)
  assert.ok(new Set(flavors.map((f) => f.deploymentZone)).size >= 2)
  assert.ok(new Set(flavors.map((f) => f.vcpus)).size >= 5)
  assert.ok(flavors.length > 20, '10건 기준 3페이지 이상')
})

test('검색 토큰 분포: m1 ≥ 5건, large ≥ 4건', () => {
  assert.ok(flavors.filter((f) => matchesFlavorSearch(f, 'm1')).length >= 5)
  assert.ok(flavors.filter((f) => matchesFlavorSearch(f, 'large')).length >= 4)
})

test('Figma 자리표시자 수치 조합을 복사하지 않았다 (DIFF-002)', () => {
  assert.ok(!flavors.some((f) => f.vcpus === 4 && f.memoryMb === 12288 && f.rootDiskGb === 40))
  assert.ok(!flavors.some((f) => f.vcpus === 2 && f.memoryMb === 4 && f.rootDiskGb === 10))
})

test('repository 참조 안정성 (C-3)·행위 이력 항상 0건 (C-7)', () => {
  assert.equal(repo.listFlavors(), flavors)
  for (const f of flavors) assert.equal(repo.getFlavor(f.id), f)
  assert.equal(repo.getFlavor('not-exist'), undefined)
  assert.equal(repo.getFlavor(''), undefined)
  const h1 = repo.listHistories(flavors[0].id)
  const h2 = repo.listHistories(flavors[1].id)
  assert.equal(h1.length, 0)
  assert.equal(h1, h2)
  assert.equal(repo.listHistories('not-exist').length, 0)
})
