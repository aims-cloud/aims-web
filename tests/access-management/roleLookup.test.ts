/**
 * 027-permission-management — 역할명 ↔ 역할 대응 (tasks T044, DIFF-003).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assignableRoles, roleLookup } from '../../src/features/access-management/model/roleLookup.ts'
import type { RoleViewModel } from '../../src/features/access-management/types/access.ts'

const role = (id: string, name: string): RoleViewModel => ({ id, name, description: null, permissions: [], permissionCount: 0 })
const ROLES = [role('1', 'ADMIN'), role('2', 'USER'), role('3', 'DUP'), role('4', 'DUP')]

test('정상 대응: 이름이 하나만 일치하면 role 을 돌려준다', () => {
  const [a] = roleLookup(['ADMIN'], ROLES)
  assert.equal(a.role?.id, '1')
  assert.equal(a.reason, null)
})

test('missing: 역할 목록에 없는 이름은 role null + missing', () => {
  const [x] = roleLookup(['GHOST'], ROLES)
  assert.equal(x.role, null)
  assert.equal(x.reason, 'missing')
})

test('duplicate: 같은 이름이 둘 이상이면 첫 일치를 쓰지 않고 duplicate', () => {
  const [d] = roleLookup(['DUP'], ROLES)
  assert.equal(d.role, null)
  assert.equal(d.reason, 'duplicate')
})

test('assignableRoles: 보유 역할명을 제외한다', () => {
  assert.deepEqual(assignableRoles(['ADMIN'], ROLES).map((r) => r.id), ['2', '3', '4'])
  assert.equal(assignableRoles([], []).length, 0)
})
