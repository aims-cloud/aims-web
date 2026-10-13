/**
 * 032-openstack-floating-ip — fixture 분포·무결성·참조 무결성 (tasks T015, data-model §4·§5, FR-060~064).
 * (a) 목록·상세 IP 불일치 방지의 전제(IP 유일·Figma 상충 IP 미복사)와
 * (d) 가짜 할당 성공 금지(repository에 쓰기 메서드 없음)를 단언한다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixtureOpenstackFloatingIpRepository as repo } from '../../src/features/openstack-floating-ip/repository/fixtureOpenstackFloatingIpRepository.ts'
import { FLOATING_IP_HISTORY_FIXTURES as histories } from '../../src/features/openstack-floating-ip/mocks/openstackFloatingIpFixtures.ts'
import { fixtureOpenstackFlavorRepository as flavorRepo } from '../../src/features/openstack-flavor/repository/fixtureOpenstackFlavorRepository.ts'
import { fixtureOpenstackImageRepository as imageRepo } from '../../src/features/openstack-image/repository/fixtureOpenstackImageRepository.ts'
import { fixtureOpenstackSecurityGroupRepository as sgRepo } from '../../src/features/openstack-security-group/repository/fixtureOpenstackSecurityGroupRepository.ts'

const fips = repo.listFloatingIps()
const fipIds = new Set(fips.map((f) => f.id))

test('유동 IP ≥ 21건, ID 유일·형식(-8003-), 배포영역·Pool 비어 있지 않음', () => {
  assert.ok(fips.length >= 21)
  assert.equal(fipIds.size, fips.length)
  for (const f of fips) {
    assert.match(f.id, /^00000000-0000-4000-8003-\d{12}$/)
    assert.ok(f.deploymentZone.length > 0 && f.pool.length > 0)
    assert.equal(f.pool, f.pool.toLowerCase())
  }
})

test('(a) IP 주소 유일·IPv4 점 표기·RFC 5737 대역, Figma 상충 IP 미복사', () => {
  const ips = new Set(fips.map((f) => f.ipAddress))
  assert.equal(ips.size, fips.length)
  for (const f of fips) {
    assert.match(f.ipAddress, /^\d{1,3}(\.\d{1,3}){3}$/)
    assert.ok(f.ipAddress.startsWith('203.0.113.') || f.ipAddress.startsWith('198.51.100.'), f.ipAddress)
  }
  assert.ok(!ips.has('192.168.110.221') && !ips.has('192.168.110.152'))
})

test('미할당 규칙(R-09): status Active ⇔ fixedIpAddress non-null, Fixed는 10. 대역', () => {
  for (const f of fips) {
    assert.equal(f.status === 'Active', f.fixedIpAddress !== null, f.id)
    if (f.fixedIpAddress !== null) assert.ok(f.fixedIpAddress.startsWith('10.'), f.fixedIpAddress)
  }
})

test('이력 ID 형식(-8023-)·유일, 유동 IP·028~031 ID와 겹침 0', () => {
  const historyIds = new Set(histories.map((h) => h.id))
  assert.equal(historyIds.size, histories.length)
  for (const h of histories) assert.match(h.id, /^00000000-0000-4000-8023-\d{12}$/)
  const others = new Set([
    ...flavorRepo.listFlavors().map((f) => f.id),
    ...imageRepo.listImages().map((i) => i.id),
    ...sgRepo.listSecurityGroups().map((g) => g.id),
    ...historyIds,
  ])
  for (const id of fipIds) assert.ok(!others.has(id), id)
})

test('참조 무결성: 모든 이력 targetId가 유동 IP에 존재', () => {
  for (const h of histories) assert.ok(fipIds.has(h.targetId), h.id)
})

test('분포(FR-062~064): 배포영역·Pool·같은 Pool 다른 배포영역·상태 3종·설명 null·긴 설명·이력 분포', () => {
  assert.ok(new Set(fips.map((f) => f.deploymentZone)).size >= 2)
  assert.ok(new Set(fips.map((f) => f.pool)).size >= 2)
  const external = fips.filter((f) => f.pool === 'external')
  assert.ok(new Set(external.map((f) => f.deploymentZone)).size >= 2, '같은 pool·다른 배포영역')
  for (const s of ['Active', 'Down', 'Error'] as const) assert.ok(fips.some((f) => f.status === s), s)
  assert.ok(fips.filter((f) => f.status === 'Active').length >= 10)
  assert.ok(fips.filter((f) => f.status === 'Down').length >= 12)
  assert.ok(fips.filter((f) => f.description === null).length >= 10)
  assert.ok(fips.some((f) => (f.description ?? '').length > 60), '60자 초과 설명')
  assert.ok(fips.filter((f) => f.ipAddress.includes('203.0.113')).length >= 10)
  assert.equal(fips.filter((f) => f.ipAddress.includes('.250')).length, 1)

  const historyCount = (id: string) => repo.listHistories(id).length
  assert.ok(fips.filter((f) => historyCount(f.id) === 0).length >= 15)
  for (const n of [1, 2, 3]) assert.ok(fips.some((f) => historyCount(f.id) === n), `이력 ${n}건`)
  const withHistory = fips.filter((f) => historyCount(f.id) > 0)
  assert.ok(withHistory.some((f) => f.status === 'Active') && withHistory.some((f) => f.status === 'Down'), '이력 ↔ 상태 인과 없음')
  for (const r of ['성공', '실패', '진행 중'] as const) assert.ok(histories.some((h) => h.result === r), r)
  assert.ok(histories.filter((h) => h.description === null).length >= 2)
  assert.ok(histories.some((h) => h.completedAt === null && h.result === '진행 중'))
})

test('이력 샘플 값 규칙: user fixture-user-, clientIp RFC 5737 대역, 화면 용어 작업명, 일시 고정 문자열', () => {
  const operations = new Set(['프로젝트에 IP 할당', 'IP 연결', 'IP 연결 해제', '설명 변경'])
  for (const h of histories) {
    assert.match(h.user, /^fixture-user-\d{2}$/)
    assert.ok(h.clientIp.startsWith('192.0.2.') || h.clientIp.startsWith('198.51.100.'), h.clientIp)
    assert.ok(operations.has(h.operation), h.operation)
    assert.match(h.createdAt, /^2026-05-\d{2} \d{2}:\d{2}:\d{2}$/)
  }
})

test('repository: 동일 참조·미존재 ID·쓰기 메서드 없음(d)', () => {
  for (const f of fips) assert.equal(repo.getFloatingIp(f.id), f)
  assert.equal(repo.getFloatingIp('not-exist'), undefined)
  const first = fips.find((f) => repo.listHistories(f.id).length > 0)!
  assert.equal(repo.listHistories(first.id), repo.listHistories(first.id))
  assert.equal(repo.listHistories('not-exist').length, 0)
  assert.equal(repo.listHistories('not-exist'), repo.listHistories('also-not-exist'), '공유 빈 배열')
  assert.equal(repo.listFloatingIps(), repo.listFloatingIps())
  const writeKeys = Object.keys(repo).filter((k) =>
    /^(allocate|associate|disassociate|release|create|delete|remove|add|update|export)/.test(k),
  )
  assert.deepEqual(writeKeys, [])
  assert.deepEqual(Object.keys(repo).sort(), ['getFloatingIp', 'listFloatingIps', 'listHistories'])
})
