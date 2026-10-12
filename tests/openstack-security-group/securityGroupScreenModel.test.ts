/**
 * 031-openstack-security-group — 공유 화면 모델 (tasks T018, research R-14, FR-071).
 * (b) 목록·상세 값 불일치, (a) 다른 보안 그룹 선택 후 이전 규칙·이력 잔존을 셀렉터 단위에서 막는다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SECURITY_GROUP_DETAIL_LABELS } from '../../src/features/openstack-security-group/model/securityGroupDetailItems.ts'
import { selectSecurityGroupScreenModel } from '../../src/features/openstack-security-group/model/securityGroupScreenModel.ts'
import { textOrDash } from '../../src/features/openstack-security-group/model/openstackSecurityGroupPresentation.ts'
import { fixtureOpenstackSecurityGroupRepository as repo } from '../../src/features/openstack-security-group/repository/fixtureOpenstackSecurityGroupRepository.ts'

const groups = repo.listSecurityGroups()

type Item = { label: string; value: unknown }
function valueOf(items: Item[], label: string): unknown {
  const item = items.find((i) => i.label === label)
  assert.ok(item, label)
  return item.value
}
function spanProps(value: unknown): { title: string; children: string } {
  const el = value as { props?: { title?: string; children?: string } }
  assert.ok(el.props && typeof el.props.title === 'string' && typeof el.props.children === 'string')
  return { title: el.props.title, children: el.props.children }
}

test('26건 전수(b): detailItems 라벨 순서·값이 목록 행과 일치, 규칙·이력이 그 그룹 ID로만 묶임', () => {
  for (const g of groups) {
    const model = selectSecurityGroupScreenModel(repo, g.id)
    assert.ok(model, g.id)
    assert.equal(model.group, g)
    const items = model.detailItems
    assert.deepEqual(items.map((i) => i.label), [...SECURITY_GROUP_DETAIL_LABELS])
    assert.equal(valueOf(items, '배포영역'), g.deploymentZone)
    assert.equal(valueOf(items, 'ID'), g.id)
    assert.deepEqual(spanProps(valueOf(items, '보안 그룹명')), { title: g.name, children: g.name })
    const desc = textOrDash(g.description)
    assert.deepEqual(spanProps(valueOf(items, '설명')), { title: desc, children: desc })

    const rawRules = repo.listRules(g.id)
    assert.equal(model.rules.length, rawRules.length)
    for (const view of model.rules) {
      assert.equal(view.deploymentZone, g.deploymentZone)
      const raw = rawRules.find((r) => r.id === view.id)
      assert.ok(raw && raw.securityGroupId === g.id, view.id)
    }
    for (const h of model.histories) assert.equal(h.targetId, g.id)
  }
})

test('규칙 0건·이력 0건 그룹은 빈 배열, 미존재 ID는 null', () => {
  const noRules = groups.find((g) => repo.listRules(g.id).length === 0)!
  const noHistory = groups.find((g) => repo.listHistories(g.id).length === 0)!
  assert.equal(selectSecurityGroupScreenModel(repo, noRules.id)!.rules.length, 0)
  assert.equal(selectSecurityGroupScreenModel(repo, noHistory.id)!.histories.length, 0)
  assert.equal(selectSecurityGroupScreenModel(repo, 'not-exist'), null)
  assert.equal(selectSecurityGroupScreenModel(repo, ''), null)
})

test('(a) A → B 연속 조회: B의 규칙·이력 id가 A와 하나도 겹치지 않는다', () => {
  const withBoth = groups.filter((g) => repo.listRules(g.id).length > 0 && repo.listHistories(g.id).length > 0)
  assert.ok(withBoth.length >= 2)
  const [a, b] = withBoth
  const modelA = selectSecurityGroupScreenModel(repo, a.id)!
  const modelB = selectSecurityGroupScreenModel(repo, b.id)!
  assert.notEqual(modelB.group.id, modelA.group.id)
  const aRuleIds = new Set(modelA.rules.map((r) => r.id))
  const aHistoryIds = new Set(modelA.histories.map((h) => h.id))
  for (const r of modelB.rules) assert.ok(!aRuleIds.has(r.id), r.id)
  for (const h of modelB.histories) assert.ok(!aHistoryIds.has(h.id), h.id)
  assert.ok(modelB.rules.length > 0 && modelB.histories.length > 0)
})

test('같은 이름 default(A팜·B팜)는 ID 기준으로 서로 다른 상세·규칙을 가진다 (FR-071)', () => {
  const [d1, d2] = groups.filter((g) => g.name === 'default')
  const m1 = selectSecurityGroupScreenModel(repo, d1.id)!
  const m2 = selectSecurityGroupScreenModel(repo, d2.id)!
  assert.notEqual(valueOf(m1.detailItems, 'ID'), valueOf(m2.detailItems, 'ID'))
  assert.notEqual(valueOf(m1.detailItems, '배포영역'), valueOf(m2.detailItems, '배포영역'))
  assert.notDeepEqual(m1.rules.map((r) => r.id), m2.rules.map((r) => r.id))
})
