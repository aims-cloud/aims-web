/**
 * 029-openstack-flavor — 탭 모델·행위 이력 컬럼 라벨 (tasks T044, data-model §1.3, FR-040·043).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DETAIL_PAGE_TABS, HISTORY_COLUMN_LABELS, LIST_PANEL_TABS } from '../../src/features/openstack-flavor/model/detailTabs.ts'

test('하단 패널 탭은 상세·행위 이력 순서', () => {
  assert.deepEqual(LIST_PANEL_TABS.map((t) => t.label), ['상세', '행위 이력'])
  assert.deepEqual(LIST_PANEL_TABS.map((t) => t.definition), ['defined', 'headerOnly'])
  assert.deepEqual(LIST_PANEL_TABS.map((t) => t.figmaNode), ['609:11586', '609:12655'])
})

test('상세 페이지 탭은 행위 이력 하나', () => {
  assert.equal(DETAIL_PAGE_TABS.length, 1)
  assert.equal(DETAIL_PAGE_TABS[0].id, 'history')
})

test('행위 이력 컬럼 라벨은 Figma 609:13598 순서 9개', () => {
  assert.deepEqual([...HISTORY_COLUMN_LABELS], ['사용자', '접속 IP', '작업', '내용', '결과', '설명', '생성 일시', '완료 일시', '상세보기'])
})
