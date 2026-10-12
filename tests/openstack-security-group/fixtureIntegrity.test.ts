/**
 * 031-openstack-security-group — fixture 분포·무결성·참조 무결성 (tasks T016, data-model §4·§5, FR-070~075).
 * (d) 가짜 성공 금지: repository에 쓰기 메서드가 없음을 키 이름으로 단언한다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fixtureOpenstackSecurityGroupRepository as repo } from '../../src/features/openstack-security-group/repository/fixtureOpenstackSecurityGroupRepository.ts'
import {
  SECURITY_GROUP_HISTORY_FIXTURES as histories,
  SECURITY_GROUP_RULE_FIXTURES as rules,
} from '../../src/features/openstack-security-group/mocks/openstackSecurityGroupFixtures.ts'
import { fixtureOpenstackFlavorRepository as flavorRepo } from '../../src/features/openstack-flavor/repository/fixtureOpenstackFlavorRepository.ts'
import { fixtureOpenstackImageRepository as imageRepo } from '../../src/features/openstack-image/repository/fixtureOpenstackImageRepository.ts'

const groups = repo.listSecurityGroups()
const groupIds = new Set(groups.map((g) => g.id))
const groupNames = new Set(groups.map((g) => g.name))

test('보안 그룹 ≥ 21건, ID 유일·형식(-8002-), 이름·배포영역 비어 있지 않음', () => {
  assert.ok(groups.length >= 21)
  assert.equal(groupIds.size, groups.length)
  for (const g of groups) {
    assert.match(g.id, /^00000000-0000-4000-8002-\d{12}$/)
    assert.ok(g.name.length > 0 && g.deploymentZone.length > 0)
  }
})

test('규칙·이력 ID 형식·유일, 세 집합 및 029·030 ID와 겹침 0', () => {
  const ruleIds = new Set(rules.map((r) => r.id))
  const historyIds = new Set(histories.map((h) => h.id))
  assert.equal(ruleIds.size, rules.length)
  assert.equal(historyIds.size, histories.length)
  for (const r of rules) assert.match(r.id, /^00000000-0000-4000-8012-\d{12}$/)
  for (const h of histories) assert.match(h.id, /^00000000-0000-4000-8022-\d{12}$/)
  const others = new Set([
    ...flavorRepo.listFlavors().map((f) => f.id),
    ...imageRepo.listImages().map((i) => i.id),
    ...ruleIds,
    ...historyIds,
  ])
  for (const id of groupIds) assert.ok(!others.has(id), id)
  for (const id of ruleIds) assert.ok(!historyIds.has(id), id)
})

test('참조 무결성: 모든 규칙 securityGroupId·이력 targetId가 보안 그룹에 존재', () => {
  for (const r of rules) assert.ok(groupIds.has(r.securityGroupId), r.id)
  for (const h of histories) assert.ok(groupIds.has(h.targetId), h.id)
})

test('규칙 값 규칙: 포트 min/max 둘 다 null 또는 둘 다 숫자(min ≤ max), Remote 상호 배타, Remote 그룹명은 유일한 fixture 이름', () => {
  const nameCount = new Map<string, number>()
  for (const g of groups) nameCount.set(g.name, (nameCount.get(g.name) ?? 0) + 1)
  for (const r of rules) {
    const bothNull = r.portRangeMin === null && r.portRangeMax === null
    const bothNumber = typeof r.portRangeMin === 'number' && typeof r.portRangeMax === 'number'
    assert.ok(bothNull || bothNumber, `${r.id} 포트 한쪽만 null`)
    if (bothNumber) {
      assert.ok(r.portRangeMin! >= 1 && r.portRangeMax! <= 65535 && r.portRangeMin! <= r.portRangeMax!, r.id)
    }
    assert.ok(!(r.remoteIpPrefix !== null && r.remoteSecurityGroupName !== null), `${r.id} Remote 둘 다 지정`)
    if (r.remoteSecurityGroupName !== null) {
      assert.ok(groupNames.has(r.remoteSecurityGroupName), `${r.id} → ${r.remoteSecurityGroupName}`)
      assert.equal(nameCount.get(r.remoteSecurityGroupName), 1, `${r.remoteSecurityGroupName}는 이름이 유일해야 참조 가능`)
    }
  }
})

test('분포(FR-072~074): 배포영역·동명이인·설명 null·규칙 0건/10건 초과·값 집합·이력 분포', () => {
  assert.ok(new Set(groups.map((g) => g.deploymentZone)).size >= 2)
  const defaults = groups.filter((g) => g.name === 'default')
  assert.equal(defaults.length, 2)
  assert.notEqual(defaults[0].deploymentZone, defaults[1].deploymentZone)
  assert.ok(groups.filter((g) => g.description === null).length >= 6)
  assert.ok(groups.some((g) => (g.description ?? '').length > 60), '60자 초과 설명')
  assert.ok(groups.some((g) => g.name.length > 40), '40자 초과 이름')
  assert.ok(groups.filter((g) => g.name.toLowerCase().includes('web')).length >= 3)

  const ruleCount = (id: string) => repo.listRules(id).length
  assert.ok(groups.filter((g) => ruleCount(g.id) === 0).length >= 5, '규칙 0건 그룹')
  const big = groups.filter((g) => ruleCount(g.id) > 10)
  assert.equal(big.length, 1)
  assert.equal(big[0].name, 'web-frontend-a')

  assert.equal(new Set(rules.map((r) => r.direction)).size, 2)
  assert.equal(new Set(rules.map((r) => r.etherType)).size, 2)
  assert.ok(rules.filter((r) => r.etherType === 'IPv6').length >= 5)
  for (const p of [null, 'tcp', 'udp', 'icmp'] as const) assert.ok(rules.some((r) => r.ipProtocol === p), String(p))
  assert.ok(rules.filter((r) => r.ipProtocol === null).length >= 8)
  assert.ok(rules.filter((r) => r.portRangeMin === null).length >= 8, '포트 전체')
  assert.ok(rules.filter((r) => r.portRangeMin !== null && r.portRangeMin === r.portRangeMax).length >= 10, '단일 포트')
  assert.ok(rules.filter((r) => r.portRangeMin !== null && r.portRangeMin !== r.portRangeMax).length >= 4, '포트 범위')
  assert.ok(rules.filter((r) => r.remoteIpPrefix !== null).length >= 25)
  assert.ok(rules.filter((r) => r.remoteSecurityGroupName !== null).length >= 8)
  assert.ok(rules.filter((r) => r.remoteIpPrefix === null && r.remoteSecurityGroupName === null).length >= 3)

  const historyCount = (id: string) => repo.listHistories(id).length
  assert.ok(groups.filter((g) => historyCount(g.id) === 0).length >= 15)
  for (const n of [1, 2, 3]) assert.ok(groups.some((g) => historyCount(g.id) === n), `이력 ${n}건 그룹`)
  for (const r of ['성공', '실패', '진행 중'] as const) assert.ok(histories.some((h) => h.result === r), r)
  assert.ok(histories.filter((h) => h.description === null).length >= 2)
  assert.ok(histories.some((h) => h.completedAt === null && h.result === '진행 중'))
})

test('이력 샘플 값 규칙: user fixture-user-, clientIp RFC 5737 대역, 일시 고정 문자열', () => {
  for (const h of histories) {
    assert.match(h.user, /^fixture-user-\d{2}$/)
    assert.ok(h.clientIp.startsWith('192.0.2.') || h.clientIp.startsWith('198.51.100.'), h.clientIp)
    assert.match(h.createdAt, /^2026-05-\d{2} \d{2}:\d{2}:\d{2}$/)
  }
})

test('Figma 자리표시자 행(A팜 / default / 설명 없음)을 전 필드 그대로 복사하지 않았다', () => {
  assert.ok(!groups.some((g) => g.deploymentZone === 'Openstack-A팜' && g.name === 'default' && g.description === null))
})

test('repository: 동일 참조·미존재 ID·쓰기 메서드 없음(d)', () => {
  for (const g of groups) assert.equal(repo.getSecurityGroup(g.id), g)
  assert.equal(repo.getSecurityGroup('not-exist'), undefined)
  const first = groups.find((g) => repo.listRules(g.id).length > 0)!
  assert.equal(repo.listRules(first.id), repo.listRules(first.id))
  assert.equal(repo.listHistories(first.id), repo.listHistories(first.id))
  assert.equal(repo.listRules('not-exist').length, 0)
  assert.equal(repo.listHistories('not-exist').length, 0)
  assert.equal(repo.listRules('not-exist'), repo.listRules('also-not-exist'), '공유 빈 배열')
  assert.equal(repo.listSecurityGroups(), repo.listSecurityGroups())
  const writeKeys = Object.keys(repo).filter((k) => /^(create|delete|remove|add|update|export)/.test(k))
  assert.deepEqual(writeKeys, [])
  assert.deepEqual(Object.keys(repo).sort(), ['getSecurityGroup', 'listHistories', 'listRules', 'listSecurityGroups'])
})
