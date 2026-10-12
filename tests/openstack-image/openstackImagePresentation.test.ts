/**
 * 030-openstack-image — 표시 포맷·Badge 색 (tasks T019, research R-07·R-08, FR-012·013).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  formatSize,
  statusBadgeColor,
  visibilityLabel,
  yesNo,
} from '../../src/features/openstack-image/model/openstackImagePresentation.ts'

test('formatSize: 1024 배수는 GB, 아니면 MB', () => {
  assert.equal(formatSize(12), '12 MB')
  assert.equal(formatSize(512), '512 MB')
  assert.equal(formatSize(1536), '1536 MB')
  assert.equal(formatSize(1024), '1 GB')
  assert.equal(formatSize(40960), '40 GB')
})

test('visibilityLabel·yesNo', () => {
  assert.equal(visibilityLabel('public'), '공용')
  assert.equal(visibilityLabel('private'), '비공용')
  assert.equal(yesNo(true), '예')
  assert.equal(yesNo(false), '아니오')
})

test('statusBadgeColor: Active만 important, 나머지 neutral', () => {
  assert.equal(statusBadgeColor('Active'), 'important')
  assert.equal(statusBadgeColor('Queued'), 'neutral')
  assert.equal(statusBadgeColor('Saving'), 'neutral')
  assert.equal(statusBadgeColor('Deactivated'), 'neutral')
})
