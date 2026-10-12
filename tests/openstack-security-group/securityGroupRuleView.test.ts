/**
 * 031-openstack-security-group — 규칙 표시 변환 (tasks T017, research R-08, FR-042, SG-DIFF-009).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ruleSearchFields, toRuleView } from '../../src/features/openstack-security-group/model/securityGroupRuleView.ts'
import { fixtureOpenstackSecurityGroupRepository as repo } from '../../src/features/openstack-security-group/repository/fixtureOpenstackSecurityGroupRepository.ts'
import type { OsSecurityGroup, OsSecurityGroupRule } from '../../src/features/openstack-security-group/types/openstackSecurityGroup.ts'

const group: OsSecurityGroup = { id: 'g', deploymentZone: 'Zone-X', name: 'sg', description: null }
const base: OsSecurityGroupRule = {
  id: 'r',
  securityGroupId: 'g',
  direction: 'ingress',
  etherType: 'IPv4',
  ipProtocol: null,
  portRangeMin: null,
  portRangeMax: null,
  remoteIpPrefix: null,
  remoteSecurityGroupName: null,
}

test('ipProtocol: null → "전체", tcp → "TCP"', () => {
  assert.equal(toRuleView(base, group).ipProtocol, '전체')
  assert.equal(toRuleView({ ...base, ipProtocol: 'tcp' }, group).ipProtocol, 'TCP')
  assert.equal(toRuleView({ ...base, ipProtocol: 'icmp' }, group).ipProtocol, 'ICMP')
})

test('portRange: (null,null) → "전체", (22,22) → "22", (80,443) → "80 - 443"', () => {
  assert.equal(toRuleView(base, group).portRange, '전체')
  assert.equal(toRuleView({ ...base, portRangeMin: 22, portRangeMax: 22 }, group).portRange, '22')
  assert.equal(toRuleView({ ...base, portRangeMin: 80, portRangeMax: 443 }, group).portRange, '80 - 443')
})

test('Remote: null → "-", 값 있으면 원문; 배포영역은 보안 그룹 값', () => {
  const v = toRuleView(base, group)
  assert.equal(v.remoteIpPrefix, '-')
  assert.equal(v.remoteSecurityGroup, '-')
  assert.equal(v.deploymentZone, 'Zone-X')
  assert.equal(v.id, 'r')
  assert.equal(v.direction, 'ingress')
  assert.equal(v.etherType, 'IPv4')
  assert.equal(toRuleView({ ...base, remoteIpPrefix: '0.0.0.0/0' }, group).remoteIpPrefix, '0.0.0.0/0')
  assert.equal(toRuleView({ ...base, remoteSecurityGroupName: 'other' }, group).remoteSecurityGroup, 'other')
})

test('ruleSearchFields: 6개, 배포영역 미포함', () => {
  const fields = ruleSearchFields(toRuleView(base, group))
  assert.equal(fields.length, 6)
  assert.ok(!fields.includes('Zone-X'))
  assert.ok(fields.includes('전체') && fields.includes('-'))
})

test('fixture 전수 변환: "전체"·"-"·단일·범위 각 ≥ 1건', () => {
  const views = repo
    .listSecurityGroups()
    .flatMap((g) => repo.listRules(g.id).map((r) => toRuleView(r, g)))
  assert.ok(views.length >= 40)
  assert.ok(views.some((v) => v.ipProtocol === '전체' && v.portRange === '전체'))
  assert.ok(views.some((v) => v.remoteIpPrefix === '-' && v.remoteSecurityGroup !== '-'))
  assert.ok(views.some((v) => v.remoteIpPrefix !== '-' && v.remoteSecurityGroup === '-'))
  assert.ok(views.some((v) => /^\d+$/.test(v.portRange)))
  assert.ok(views.some((v) => /^\d+ - \d+$/.test(v.portRange)))
  for (const v of views) assert.ok(/^(전체|TCP|UDP|ICMP)$/.test(v.ipProtocol), v.ipProtocol)
})
