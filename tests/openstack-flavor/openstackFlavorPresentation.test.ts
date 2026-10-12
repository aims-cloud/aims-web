/**
 * 029-openstack-flavor — 표시 포맷 (tasks T018, research R-08, FR-012·013).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatMemory, gb, textOrDash, yesNo } from '../../src/features/openstack-flavor/model/openstackFlavorPresentation.ts'

test('formatMemory: 1024 배수는 GB, 아니면 MB', () => {
  assert.equal(formatMemory(512), '512 MB')
  assert.equal(formatMemory(1536), '1536 MB')
  assert.equal(formatMemory(1024), '1 GB')
  assert.equal(formatMemory(2048), '2 GB')
  assert.equal(formatMemory(65536), '64 GB')
})

test('gb: 0 포함', () => {
  assert.equal(gb(0), '0 GB')
  assert.equal(gb(40), '40 GB')
})

test('yesNo·textOrDash', () => {
  assert.equal(yesNo(true), '예')
  assert.equal(yesNo(false), '아니오')
  assert.equal(textOrDash(null), '-')
  assert.equal(textOrDash(''), '-')
  assert.equal(textOrDash('x'), 'x')
})
