/**
 * 028-openstack-virtual-server — 선택 가상서버 데이터 셀렉터 (tasks T014, plan D-2, US2-7).
 * 행 변경 후 이전 상세가 남는 오류와 목록·상세 ID 불일치를 셀렉터 단위에서 막는다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { selectDetailPanelData } from '../../src/features/openstack-virtual-server/model/detailPanelData.ts'
import { fixtureOpenstackServerRepository as repo } from '../../src/features/openstack-virtual-server/repository/fixtureOpenstackServerRepository.ts'

const servers = repo.listServers()

test('모든 서버에 대해 반환된 하위 행의 serverId가 요청 ID와 같다', () => {
  for (const server of servers) {
    const data = selectDetailPanelData(repo, server.id)
    assert.ok(data)
    assert.equal(data.server.id, server.id)
    for (const rows of [data.volumes, data.partitions, data.actionLogs, data.alarmPolicies, data.tags, data.histories]) {
      for (const row of rows) assert.equal(row.serverId, server.id, `${server.name}: ${row.id}`)
    }
  }
})

test('미존재 ID는 null', () => {
  assert.equal(selectDetailPanelData(repo, 'not-exist'), null)
  assert.equal(selectDetailPanelData(repo, ''), null)
})

test('A → B 연속 선택 시 B 결과에 A의 볼륨·태그가 섞이지 않는다(이전 상세 잔존 방지)', () => {
  const withVolumes = servers.filter((s) => s.volumeIds.length > 0)
  assert.ok(withVolumes.length >= 2)
  const [a, b] = withVolumes
  const dataA = selectDetailPanelData(repo, a.id)
  const dataB = selectDetailPanelData(repo, b.id)
  assert.ok(dataA && dataB)
  const aVolumeIds = new Set(dataA.volumes.map((v) => v.id))
  for (const v of dataB.volumes) assert.ok(!aVolumeIds.has(v.id))
  const aTagIds = new Set(dataA.tags.map((t) => t.id))
  for (const t of dataB.tags) assert.ok(!aTagIds.has(t.id))
  // 볼륨이 없는 서버로 전환하면 빈 배열이어야 한다
  const none = servers.find((s) => s.volumeIds.length === 0)
  assert.ok(none)
  assert.equal(selectDetailPanelData(repo, none.id)?.volumes.length, 0)
})

test('같은 ID 재조회는 같은 참조를 반환한다(repository-contract C-3)', () => {
  const target = servers[0]
  const first = selectDetailPanelData(repo, target.id)
  const second = selectDetailPanelData(repo, target.id)
  assert.ok(first && second)
  assert.equal(first.server, second.server)
  assert.equal(first.volumes, second.volumes)
  assert.equal(first.histories, second.histories)
  // 미존재 ID의 빈 배열도 공유 참조
  assert.equal(repo.listVolumes('x'), repo.listTags('y'))
})
