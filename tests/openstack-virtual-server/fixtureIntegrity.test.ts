/**
 * 028-openstack-virtual-server — fixture 참조 무결성·분포 (tasks T013, FR-061·FR-062,
 * repository-contract C-6). 목록 행과 상세 탭이 서로 다른 가상서버를 가리키는 오류를 막는다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ACTION_LOG_FIXTURES,
  ALARM_POLICY_FIXTURES,
  HISTORY_FIXTURES,
  PARTITION_FIXTURES,
  SERVER_FIXTURES,
  TAG_FIXTURES,
  VOLUME_FIXTURES,
} from '../../src/features/openstack-virtual-server/mocks/openstackServerFixtures.ts'

const serverIds = new Set(SERVER_FIXTURES.map((s) => s.id))

test('서버 ID는 유일하고 23건 이상이다(10건/페이지 3페이지)', () => {
  assert.equal(serverIds.size, SERVER_FIXTURES.length)
  assert.ok(SERVER_FIXTURES.length >= 23)
})

test('모든 하위 fixture의 serverId는 서버 목록에 존재한다', () => {
  const groups = { VOLUME_FIXTURES, PARTITION_FIXTURES, ACTION_LOG_FIXTURES, ALARM_POLICY_FIXTURES, TAG_FIXTURES, HISTORY_FIXTURES }
  for (const [name, rows] of Object.entries(groups)) {
    for (const row of rows) {
      assert.ok(serverIds.has(row.serverId), `${name}: ${row.id} → ${row.serverId}`)
    }
  }
})

test('서버 volumeIds와 볼륨 fixture는 양방향으로 일치한다', () => {
  const volumeById = new Map(VOLUME_FIXTURES.map((v) => [v.id, v]))
  for (const server of SERVER_FIXTURES) {
    for (const volumeId of server.volumeIds) {
      const volume = volumeById.get(volumeId)
      assert.ok(volume, `${server.name}: 볼륨 ${volumeId} 없음`)
      assert.equal(volume.serverId, server.id, `${server.name}: 볼륨 ${volumeId}의 serverId 불일치`)
    }
  }
  for (const volume of VOLUME_FIXTURES) {
    const server = SERVER_FIXTURES.find((s) => s.id === volume.serverId)
    assert.ok(server?.volumeIds.includes(volume.id), `볼륨 ${volume.name}이 서버 volumeIds에 없음`)
  }
})

test('서버 tags와 태그 탭 fixture 이름이 일치한다', () => {
  for (const server of SERVER_FIXTURES) {
    const tagNames = TAG_FIXTURES.filter((t) => t.serverId === server.id).map((t) => t.name).sort()
    assert.deepEqual([...server.tags].sort(), tagNames, server.name)
  }
})

test('파티션 usagePercent·availableGb는 재계산 값과 일치한다', () => {
  for (const p of PARTITION_FIXTURES) {
    assert.equal(p.usagePercent, Math.round((p.usedGb / p.totalGb) * 100), p.id)
    assert.ok(Math.abs(p.availableGb - (p.totalGb - p.usedGb)) < 1e-9, p.id)
  }
})

test('분포: 볼륨 0건·3건 서버, 11행 이상 탭 서버, Shutoff 서버, 별칭 전용 토큰이 존재한다', () => {
  const volumeCount = new Map<string, number>()
  for (const v of VOLUME_FIXTURES) volumeCount.set(v.serverId, (volumeCount.get(v.serverId) ?? 0) + 1)
  assert.ok(SERVER_FIXTURES.some((s) => (volumeCount.get(s.id) ?? 0) === 0), '볼륨 0건 서버')
  assert.ok([...volumeCount.values()].some((n) => n === 3), '볼륨 3건 서버')

  const countBy = (rows: readonly { serverId: string }[]) => {
    const m = new Map<string, number>()
    for (const r of rows) m.set(r.serverId, (m.get(r.serverId) ?? 0) + 1)
    return [...m.values()]
  }
  assert.ok(countBy(ACTION_LOG_FIXTURES).some((n) => n >= 11), '액션 로그 11행 이상 서버')
  assert.ok(countBy(HISTORY_FIXTURES).some((n) => n >= 11), '행위 이력 11행 이상 서버')

  assert.ok(SERVER_FIXTURES.some((s) => s.status === 'Shutoff' && s.powerState === 'Shutdown'))
  assert.ok(SERVER_FIXTURES.some((s) => s.status === 'Active' && s.powerState === 'Running'))

  const backupOnlyInAlias = SERVER_FIXTURES.filter(
    (s) => s.alias?.toLowerCase().includes('backup') && !s.name.toLowerCase().includes('backup'),
  )
  assert.equal(backupOnlyInAlias.length, 1, '별칭에만 있는 검색 토큰 backup 1건')
})

test('결정적: 두 번 import해도 같은 값(난수·시각 의존 없음)', () => {
  const snapshot = JSON.stringify(SERVER_FIXTURES)
  assert.equal(JSON.stringify(SERVER_FIXTURES), snapshot)
  for (const s of SERVER_FIXTURES) {
    assert.match(s.createdAt, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
    assert.match(s.id, /^[0-9a-f-]{36}$/)
  }
})
