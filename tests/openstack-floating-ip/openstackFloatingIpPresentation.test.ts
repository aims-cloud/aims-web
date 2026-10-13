/**
 * 032-openstack-floating-ip — 표시 포맷·Badge 색 (tasks T016, research R-08, FR-018, clarify FIP-DIFF-004).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statusBadgeColor, textOrDash } from '../../src/features/openstack-floating-ip/model/openstackFloatingIpPresentation.ts'

test('textOrDash: null/undefined/빈 문자열 → "-", 그 외 원문', () => {
  assert.equal(textOrDash(null), '-')
  assert.equal(textOrDash(undefined), '-')
  assert.equal(textOrDash(''), '-')
  assert.equal(textOrDash('10.0.1.10'), '10.0.1.10')
})

test('statusBadgeColor: Active = important(긍정), Down·Error = neutral', () => {
  assert.equal(statusBadgeColor('Active'), 'important')
  assert.equal(statusBadgeColor('Down'), 'neutral')
  assert.equal(statusBadgeColor('Error'), 'neutral')
})
