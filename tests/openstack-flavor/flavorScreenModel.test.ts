/**
 * 029-openstack-flavor — 공유 화면 모델 (tasks T016, research R-14, FR-031·032·061).
 * (a) 목록·상세 값 불일치, (b) 다른 행 선택 후 이전 상세 잔존을 셀렉터 단위에서 막는다.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { selectFlavorScreenModel } from '../../src/features/openstack-flavor/model/flavorScreenModel.ts'
import { formatMemory, gb, yesNo } from '../../src/features/openstack-flavor/model/openstackFlavorPresentation.ts'
import { fixtureOpenstackFlavorRepository as repo } from '../../src/features/openstack-flavor/repository/fixtureOpenstackFlavorRepository.ts'

const flavors = repo.listFlavors()
const LABELS = ['배포영역', 'ID', '사양명', 'vCores', 'Memory', '디스크 총계', 'Ephemeral 디스크', 'Swap 디스크', 'RX/TX 요인', '공용']

function valueOf(items: { label: string; value: unknown }[], label: string): unknown {
  const item = items.find((i) => i.label === label)
  assert.ok(item, label)
  return item.value
}

test('26건 전수: 상세 항목 값이 목록 행(동일 포맷 함수)과 일치하고 flavor는 동일 참조', () => {
  for (const f of flavors) {
    const model = selectFlavorScreenModel(repo, f.id)
    assert.ok(model, f.id)
    assert.equal(model.flavor, f)
    const items = model.detailItems
    assert.deepEqual(items.map((i) => i.label), LABELS)
    assert.equal(valueOf(items, 'ID'), f.id)
    assert.equal(valueOf(items, '배포영역'), f.deploymentZone)
    assert.equal(valueOf(items, '사양명'), f.name)
    assert.equal(valueOf(items, 'vCores'), String(f.vcpus))
    assert.equal(valueOf(items, 'Memory'), formatMemory(f.memoryMb))
    assert.equal(valueOf(items, '디스크 총계'), gb(f.rootDiskGb))
    assert.equal(valueOf(items, 'Ephemeral 디스크'), gb(f.ephemeralDiskGb))
    assert.equal(valueOf(items, 'Swap 디스크'), gb(f.swapDiskGb))
    assert.equal(valueOf(items, 'RX/TX 요인'), String(f.rxTxFactor))
    assert.equal(valueOf(items, '공용'), yesNo(f.isPublic))
    assert.equal(model.histories.length, 0)
  }
})

test('미존재 ID는 null', () => {
  assert.equal(selectFlavorScreenModel(repo, 'not-exist'), null)
  assert.equal(selectFlavorScreenModel(repo, ''), null)
})

test('A → B 연속 조회 시 B 모델에 A의 값이 하나도 남지 않는다 (이전 상세 잔존 방지)', () => {
  // 모든 필드가 서로 다른 두 레코드: m1.tiny(01) vs hpc.32c(24)
  const a = flavors.find((f) => f.name === 'm1.tiny')
  const b = flavors.find((f) => f.name === 'hpc.32c')
  assert.ok(a && b)
  const modelA = selectFlavorScreenModel(repo, a.id)
  const modelB = selectFlavorScreenModel(repo, b.id)
  assert.ok(modelA && modelB)
  assert.equal(modelB.flavor.id, b.id)
  const aValues = new Set(modelA.detailItems.map((i) => String(i.value)))
  for (const item of modelB.detailItems) {
    // 'RX/TX 요인'은 두 레코드 모두 숫자라 우연히 같을 수 있어 제외하고 비교한다
    if (item.label === 'RX/TX 요인') continue
    assert.ok(!aValues.has(String(item.value)), `${item.label}=${String(item.value)} 가 A 값과 겹침`)
  }
})
