/**
 * 032-openstack-floating-ip — 공유 화면 모델 (tasks T017, research R-15, FR-061).
 * (a) 목록·상세 IP 값 불일치, (b) 다른 유동 IP 선택 후 이전 이력 잔존을 셀렉터 단위에서 막는다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FLOATING_IP_DETAIL_LABELS } from '../../src/features/openstack-floating-ip/model/floatingIpDetailItems.ts'
import { selectFloatingIpScreenModel } from '../../src/features/openstack-floating-ip/model/floatingIpScreenModel.ts'
import { textOrDash } from '../../src/features/openstack-floating-ip/model/openstackFloatingIpPresentation.ts'
import { fixtureOpenstackFloatingIpRepository as repo } from '../../src/features/openstack-floating-ip/repository/fixtureOpenstackFloatingIpRepository.ts'
import type { OsFloatingIpStatus } from '../../src/features/openstack-floating-ip/types/openstackFloatingIp.ts'

const fips = repo.listFloatingIps()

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
/** Badge 렌더 스텁 — 호출 인자를 기록해 상태 값이 목록 행과 같은지 확인한다 */
function statusStub() {
  const calls: OsFloatingIpStatus[] = []
  const render = (status: OsFloatingIpStatus) => {
    calls.push(status)
    return `badge:${status}`
  }
  return { calls, render }
}

test('27건 전수(a): detailItems 7개 라벨 순서·값(IP 주소·Fixed·Pool·상태)이 목록 행과 일치, 이력이 그 ID로만 묶임', () => {
  for (const f of fips) {
    const stub = statusStub()
    const model = selectFloatingIpScreenModel(repo, f.id, stub.render)
    assert.ok(model, f.id)
    assert.equal(model.floatingIp, f)
    const items = model.detailItems
    assert.equal(items.length, 7)
    assert.deepEqual(items.map((i) => i.label), [...FLOATING_IP_DETAIL_LABELS])
    assert.equal(valueOf(items, '배포영역'), f.deploymentZone)
    assert.equal(valueOf(items, 'ID'), f.id)
    assert.equal(valueOf(items, 'IP 주소'), f.ipAddress)
    assert.equal(valueOf(items, '상태'), `badge:${f.status}`)
    assert.deepEqual(stub.calls, [f.status])
    assert.equal(valueOf(items, 'Fixed IP'), textOrDash(f.fixedIpAddress))
    assert.equal(valueOf(items, 'Pool'), f.pool)
    const desc = textOrDash(f.description)
    assert.deepEqual(spanProps(valueOf(items, '설명')), { title: desc, children: desc })
    for (const h of model.histories) assert.equal(h.targetId, f.id)
    assert.equal(model.histories.length, repo.listHistories(f.id).length)
  }
})

test('미할당(Down·Error) 유동 IP는 Fixed IP "-", Active는 실값', () => {
  for (const f of fips) {
    const model = selectFloatingIpScreenModel(repo, f.id, (s) => s)!
    const fixed = valueOf(model.detailItems, 'Fixed IP')
    if (f.status === 'Active') assert.notEqual(fixed, '-')
    else assert.equal(fixed, '-')
  }
})

test('이력 0건 유동 IP는 빈 배열, 미존재 ID는 null', () => {
  const noHistory = fips.find((f) => repo.listHistories(f.id).length === 0)!
  assert.equal(selectFloatingIpScreenModel(repo, noHistory.id, (s) => s)!.histories.length, 0)
  assert.equal(selectFloatingIpScreenModel(repo, 'not-exist', (s) => s), null)
  assert.equal(selectFloatingIpScreenModel(repo, '', (s) => s), null)
})

test('(b) A → B 연속 조회: B의 이력 id가 A와 하나도 겹치지 않고 IP 주소도 다르다', () => {
  const withHistory = fips.filter((f) => repo.listHistories(f.id).length > 0)
  assert.ok(withHistory.length >= 2)
  const [a, b] = withHistory
  const modelA = selectFloatingIpScreenModel(repo, a.id, (s) => s)!
  const modelB = selectFloatingIpScreenModel(repo, b.id, (s) => s)!
  assert.notEqual(modelB.floatingIp.id, modelA.floatingIp.id)
  assert.notEqual(valueOf(modelB.detailItems, 'IP 주소'), valueOf(modelA.detailItems, 'IP 주소'))
  const aHistoryIds = new Set(modelA.histories.map((h) => h.id))
  for (const h of modelB.histories) assert.ok(!aHistoryIds.has(h.id), h.id)
  assert.ok(modelB.histories.length > 0)
})

test('같은 Pool external(A팜·B팜)은 ID 기준으로 서로 다른 상세를 가진다 (FR-061)', () => {
  const ext = fips.filter((f) => f.pool === 'external')
  const a = ext.find((f) => f.deploymentZone === 'Openstack-A팜')!
  const b = ext.find((f) => f.deploymentZone === 'Openstack-B팜')!
  const m1 = selectFloatingIpScreenModel(repo, a.id, (s) => s)!
  const m2 = selectFloatingIpScreenModel(repo, b.id, (s) => s)!
  assert.notEqual(valueOf(m1.detailItems, 'ID'), valueOf(m2.detailItems, 'ID'))
  assert.notEqual(valueOf(m1.detailItems, '배포영역'), valueOf(m2.detailItems, '배포영역'))
  assert.notEqual(valueOf(m1.detailItems, 'IP 주소'), valueOf(m2.detailItems, 'IP 주소'))
})
