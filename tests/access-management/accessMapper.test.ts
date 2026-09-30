/**
 * 027-permission-management — DTO → ViewModel mapper (tasks T043, research R-15).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MappingError,
  mapPermissions,
  mapRole,
  mapUser,
  mapUsers,
  parsePermissionKey,
} from '../../src/features/access-management/api/accessMapper.ts'

test('mapUser: 정상 응답 → ViewModel(id 문자열, status enum, roles 배열)', () => {
  const vm = mapUser({ id: 7, email: 'a@b.c', name: '홍길동', organization: '이노그리드', status: 'ACTIVE', roles: ['ADMIN'], createdAt: '2026-09-30T01:02:03Z' })
  assert.equal(vm.id, '7')
  assert.equal(vm.status, 'ACTIVE')
  assert.equal(vm.statusRaw, 'ACTIVE')
  assert.deepEqual(vm.roles, ['ADMIN'])
  assert.match(vm.createdAt ?? '', /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
})

test('mapUser: id 누락·비정수 → MappingError', () => {
  assert.throws(() => mapUser({ email: 'a@b.c', name: 'x' }), MappingError)
  assert.throws(() => mapUser({ id: '7', email: 'a@b.c', name: 'x' }), MappingError)
})

test('mapUser: 미정의 status 는 unknown + 원문 보존, roles·organization·createdAt 누락 관용', () => {
  const vm = mapUser({ id: 1, email: 'a@b.c', name: 'x', status: 'LOCKED' })
  assert.equal(vm.status, 'unknown')
  assert.equal(vm.statusRaw, 'LOCKED')
  assert.deepEqual(vm.roles, [])
  assert.equal(vm.organization, null)
  assert.equal(vm.createdAt, null)
})

test('mapUser: 소문자 status 는 대문자 enum 으로 정규화(서버 대소문자 무시)', () => {
  assert.equal(mapUser({ id: 1, email: 'a@b.c', name: 'x', status: 'pending' }).status, 'PENDING')
})

test('mapUsers: 배열 아님 → MappingError', () => {
  assert.throws(() => mapUsers({ items: [] }), MappingError)
})

test('mapRole: permissions 누락 → [] · permissionCount 0', () => {
  const vm = mapRole({ id: 3, name: 'OPERATOR' })
  assert.deepEqual(vm.permissions, [])
  assert.equal(vm.permissionCount, 0)
  assert.equal(vm.description, null)
})

test('parsePermissionKey: 리소스:액션 분해, 구분자 없으면 관대 처리(U2)', () => {
  assert.deepEqual(parsePermissionKey('vm:create'), { key: 'vm:create', resource: 'vm', action: 'create', description: null, id: null })
  assert.equal(parsePermissionKey('vm').action, '-')
  assert.equal(parsePermissionKey('a:b:c').action, 'b:c')
})

test('mapPermissions: 객체 배열(형태 ①)', () => {
  const list = mapPermissions([{ id: 9, resource: 'vm', action: 'delete', description: 'VM 삭제' }])
  assert.deepEqual(list, [{ key: 'vm:delete', resource: 'vm', action: 'delete', description: 'VM 삭제', id: '9' }])
})

test('mapPermissions: 문자열 배열(형태 ②)', () => {
  assert.equal(mapPermissions(['vm:create'])[0].resource, 'vm')
})

test('mapPermissions: 비허용 형태 → MappingError(추측 표시 금지)', () => {
  assert.throws(() => mapPermissions({ vm: ['create'] }), MappingError)
  assert.throws(() => mapPermissions([{ name: 'vm:create' }]), MappingError)
  assert.throws(() => mapPermissions([42]), MappingError)
})
