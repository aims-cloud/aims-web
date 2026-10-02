/**
 * 028-openstack-virtual-server — 검색 규칙·탭 모델 (tasks T015, FR-014·041, data-model §3).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DETAIL_PAGE_TABS, LIST_PANEL_TABS, tabIndexOf } from '../../src/features/openstack-virtual-server/model/detailTabs.ts'
import {
  matchesByField,
  matchesServerSearch,
  normalizeKeyword,
} from '../../src/features/openstack-virtual-server/model/openstackServerSearch.ts'
import { SERVER_FIXTURES } from '../../src/features/openstack-virtual-server/mocks/openstackServerFixtures.ts'

test('공백만인 검색어는 전체 일치', () => {
  assert.equal(normalizeKeyword('   '), '')
  assert.equal(SERVER_FIXTURES.filter((s) => matchesServerSearch(s, '   ')).length, SERVER_FIXTURES.length)
})

test('가상서버명·별칭·IP 부분 일치, 대소문자 무시', () => {
  const nfs = SERVER_FIXTURES.filter((s) => matchesServerSearch(s, 'NFS'))
  assert.ok(nfs.length >= 2)
  assert.ok(nfs.every((s) => s.name.includes('nfs')))

  const backup = SERVER_FIXTURES.filter((s) => matchesServerSearch(s, 'backup'))
  assert.equal(backup.length, 1)
  assert.ok(backup[0].alias?.includes('backup'))

  const ip = SERVER_FIXTURES.filter((s) => matchesServerSearch(s, '10.0.20'))
  assert.ok(ip.length > 0)
  assert.ok(ip.every((s) => s.ipAddress.startsWith('10.0.20.')))

  assert.equal(SERVER_FIXTURES.filter((s) => matchesServerSearch(s, 'zzz-none')).length, 0)
})

test('matchesByField는 지정 컬럼만 본다', () => {
  const row = { name: 'volume', description: 'root' }
  assert.ok(matchesByField(row, 'VOL', (r) => r.name))
  assert.ok(!matchesByField(row, 'root', (r) => r.name))
  assert.ok(matchesByField(row, '', (r) => r.name))
})

test('탭 9개 순서·라벨·정의 여부가 spec 인벤토리와 일치한다', () => {
  assert.deepEqual(
    LIST_PANEL_TABS.map((t) => t.label),
    ['상세', '볼륨', '파티션', '로그', '액션 로그', '알람', '가상서버 태그', '행위 이력', '콘솔'],
  )
  const def = Object.fromEntries(LIST_PANEL_TABS.map((t) => [t.id, t.definition]))
  assert.equal(def.detail, 'defined')
  assert.equal(def.volume, 'defined')
  assert.equal(def.console, 'defined')
  assert.equal(def.log, 'noticeOnly')
  for (const id of ['partition', 'actionLog', 'alarm', 'tag', 'history']) assert.equal(def[id], 'headerOnly')
  assert.equal(LIST_PANEL_TABS.find((t) => t.id === 'log')?.figmaNode, null)
})

test('상세 페이지 탭은 상세를 제외한 8개, 순서 보존, 첫 탭 볼륨', () => {
  assert.equal(DETAIL_PAGE_TABS.length, 8)
  assert.ok(DETAIL_PAGE_TABS.every((t) => t.id !== 'detail'))
  assert.deepEqual(DETAIL_PAGE_TABS.map((t) => t.id), LIST_PANEL_TABS.slice(1).map((t) => t.id))
  assert.equal(DETAIL_PAGE_TABS[0].id, 'volume')
  assert.equal(tabIndexOf(LIST_PANEL_TABS, 'console'), 8)
  assert.equal(tabIndexOf(DETAIL_PAGE_TABS, 'console'), 7)
})
