/**
 * 030-openstack-image — 공유 화면 모델 (tasks T017, research R-14, FR-031·032·051).
 * (b) 목록·상세 값 불일치, (a) 다른 행 선택 후 이전 상세 잔존을 셀렉터 단위에서 막는다.
 * 상태 렌더러는 스텁(라벨 문자열에 접두어)으로 주입해 호출 인자가 image.status와 같은지 확인한다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { IMAGE_DETAIL_LABELS } from '../../src/features/openstack-image/model/imageDetailItems.ts'
import { selectImageScreenModel } from '../../src/features/openstack-image/model/imageScreenModel.ts'
import { formatSize, visibilityLabel, yesNo } from '../../src/features/openstack-image/model/openstackImagePresentation.ts'
import { fixtureOpenstackImageRepository as repo } from '../../src/features/openstack-image/repository/fixtureOpenstackImageRepository.ts'

const images = repo.listImages()
const renderStatus = (status: string) => `badge:${status}`

type Item = { label: string; value: unknown }
function valueOf(items: Item[], label: string): unknown {
  const item = items.find((i) => i.label === label)
  assert.ok(item, label)
  return item.value
}
/** createElement('span', {title, className}, name) → props 읽기 */
function nameProps(value: unknown): { title: string; children: string } {
  const el = value as { props?: { title?: string; children?: string } }
  assert.ok(el.props && typeof el.props.title === 'string' && typeof el.props.children === 'string')
  return { title: el.props.title, children: el.props.children }
}

test('27건 전수: 상세 항목 라벨 순서(4번째 "상태")와 값이 목록 행(동일 포맷 함수)과 일치하고 image는 동일 참조', () => {
  for (const img of images) {
    const model = selectImageScreenModel(repo, img.id, renderStatus)
    assert.ok(model, img.id)
    assert.equal(model.image, img)
    assert.ok(!('histories' in model), '행위 이력 필드 없음')
    const items = model.detailItems
    assert.deepEqual(items.map((i) => i.label), [...IMAGE_DETAIL_LABELS])
    assert.equal(IMAGE_DETAIL_LABELS[3], '상태')
    assert.equal(valueOf(items, '배포영역'), img.deploymentZone)
    assert.equal(valueOf(items, 'ID'), img.id)
    assert.deepEqual(nameProps(valueOf(items, '가상서버 이미지명')), { title: img.name, children: img.name })
    assert.equal(valueOf(items, '상태'), `badge:${img.status}`)
    assert.equal(valueOf(items, '가시성'), visibilityLabel(img.visibility))
    assert.equal(valueOf(items, '보호됨'), yesNo(img.isProtected))
    assert.equal(valueOf(items, '디스크 포맷'), img.diskFormat)
    assert.equal(valueOf(items, '크기'), formatSize(img.sizeMb))
  }
})

test('미존재 ID는 null', () => {
  assert.equal(selectImageScreenModel(repo, 'not-exist', renderStatus), null)
  assert.equal(selectImageScreenModel(repo, '', renderStatus), null)
})

test('A → B 연속 조회 시 B 모델에 A의 값이 하나도 남지 않는다 (이전 상세 잔존 방지)', () => {
  // 모든 필드가 서로 다른 두 레코드: #1(A팜/Rocky/Active/qcow2/20480/public/false) vs #12(B팜 아님 → A팜… ) → #11 사용
  const a = images.find((i) => i.name === 'OP-Rocky-9.6-Minimal-10G')
  const b = images.find((i) => i.name === 'custom-cache-redis-7')
  assert.ok(a && b)
  for (const key of ['deploymentZone', 'name', 'status', 'diskFormat', 'sizeMb', 'visibility', 'isProtected'] as const) {
    assert.notEqual(a[key], b[key], `테스트 전제: ${key}가 달라야 함`)
  }
  const modelA = selectImageScreenModel(repo, a.id, renderStatus)
  const modelB = selectImageScreenModel(repo, b.id, renderStatus)
  assert.ok(modelA && modelB)
  assert.equal(modelB.image.id, b.id)
  const str = (v: unknown) => (typeof v === 'string' ? v : nameProps(v).title)
  const aValues = new Set(modelA.detailItems.map((i) => str(i.value)))
  for (const item of modelB.detailItems) {
    assert.ok(!aValues.has(str(item.value)), `${item.label}=${str(item.value)} 가 A 값과 겹침`)
  }
})
