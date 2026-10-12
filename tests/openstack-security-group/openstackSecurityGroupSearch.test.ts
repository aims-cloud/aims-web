/**
 * 031-openstack-security-group — 검색 규칙 (tasks T020, research R-03·R-04, FR-012·043·053).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  matchesByFields,
  matchesSecurityGroupSearch,
  normalizeKeyword,
} from '../../src/features/openstack-security-group/model/openstackSecurityGroupSearch.ts'
import { ruleSearchFields, toRuleView } from '../../src/features/openstack-security-group/model/securityGroupRuleView.ts'
import { fixtureOpenstackSecurityGroupRepository as repo } from '../../src/features/openstack-security-group/repository/fixtureOpenstackSecurityGroupRepository.ts'

const groups = repo.listSecurityGroups()
const views = groups.flatMap((g) => repo.listRules(g.id).map((r) => toRuleView(r, g)))
const histories = groups.flatMap((g) => repo.listHistories(g.id))
const countGroups = (k: string) => groups.filter((g) => matchesSecurityGroupSearch(g, k)).length
const countRules = (k: string) => views.filter((v) => matchesByFields(k, ruleSearchFields(v))).length
const countHistories = (k: string) => histories.filter((h) => matchesByFields(k, [h.user])).length

test('normalizeKeyword: trim·소문자', () => {
  assert.equal(normalizeKeyword('  Web '), 'web')
})

test('목록: 공백만 → 전체, 대소문자 무시, 배포영역·설명은 검색하지 않음', () => {
  assert.equal(countGroups(''), groups.length)
  assert.equal(countGroups('   '), groups.length)
  assert.equal(countGroups('DEFAULT'), 2)
  assert.ok(countGroups('web') >= 3)
  assert.equal(countGroups('Openstack-A팜'), 0)
  assert.equal(countGroups('기본 보안 그룹'), 0)
})

test('규칙: 표시 문자열 6컬럼 부분 일치, 배포영역 제외, "전체"·"-" 검색 가능', () => {
  assert.ok(countRules('tcp') > 0)
  assert.equal(countRules('tcp'), countRules('TCP'))
  assert.ok(countRules('전체') > 0)
  assert.ok(countRules('-') > 0)
  assert.ok(countRules('0.0.0.0') > 0)
  assert.ok(countRules('INGRESS') > 0)
  assert.equal(countRules('Openstack-A팜'), 0)
  assert.equal(countRules(''), views.length)
})

test('이력: 사용자 컬럼만, 작업명은 0건', () => {
  assert.ok(countHistories('fixture-user-01') > 0)
  assert.equal(countHistories('보안 그룹 생성'), 0)
  assert.equal(countHistories(''), histories.length)
})
