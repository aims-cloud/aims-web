/**
 * 002-layout-redesign 플랫폼 전환 증분 — 경로 → 플랫폼 판정 (tasks T101,
 * contracts/platform-switch.md §2, FR-027).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_PLATFORM_ID,
  OPENSTACK_PATH_PREFIX,
  PLATFORM_META,
  PLATFORM_ORDER,
  resolvePlatformId,
} from '../../src/features/navigation/model/platform.ts'

test('resolvePlatformId: Openstack 루트와 하위 경로는 openstack', () => {
  assert.equal(resolvePlatformId('/openstack'), 'openstack')
  assert.equal(resolvePlatformId('/openstack/compute/keypair'), 'openstack')
  assert.equal(resolvePlatformId('/openstack/unknown'), 'openstack')
})

test('resolvePlatformId: 세그먼트 경계가 아닌 접두어 일치는 cmp', () => {
  assert.equal(resolvePlatformId('/openstackx'), 'cmp')
  assert.equal(resolvePlatformId('/openstack-foo/bar'), 'cmp')
})

test('resolvePlatformId: 그 외 모든 경로는 기본 플랫폼 cmp (FR-026)', () => {
  assert.equal(DEFAULT_PLATFORM_ID, 'cmp')
  for (const p of ['/', '/dashboard/gpu', '/unknown', '/access/users/7', '']) {
    assert.equal(resolvePlatformId(p), 'cmp', p)
  }
})

test('PLATFORM_META: 두 플랫폼만 존재하고 순서는 CMP → Openstack (FR-025)', () => {
  assert.deepEqual([...PLATFORM_ORDER], ['cmp', 'openstack'])
  assert.deepEqual(Object.keys(PLATFORM_META).sort(), ['cmp', 'openstack'])
  assert.equal(PLATFORM_META.cmp.pathPrefix, '')
  assert.equal(PLATFORM_META.cmp.entryPath, '/')
  assert.equal(PLATFORM_META.openstack.pathPrefix, OPENSTACK_PATH_PREFIX)
  assert.equal(PLATFORM_META.openstack.entryPath, OPENSTACK_PATH_PREFIX)
  assert.equal(PLATFORM_META.openstack.navLabel, 'OPENSTACK')
})
