/**
 * 027-permission-management — 클라이언트 검색 (tasks T045, DIFF-002).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { matchesRoleSearch } from '../../src/features/access-management/model/roleSearch.ts'
import { matchesUserSearch } from '../../src/features/access-management/model/userSearch.ts'
import type { RoleViewModel, UserViewModel } from '../../src/features/access-management/types/access.ts'

const USER: UserViewModel = {
  id: '1',
  email: 'Hong@Innogrid.com',
  name: '홍길동',
  organization: null,
  status: 'ACTIVE',
  statusRaw: 'ACTIVE',
  roles: [],
  createdAt: null,
}

test('빈 검색어는 전체 일치', () => {
  assert.equal(matchesUserSearch(USER, '', null), true)
  assert.equal(matchesUserSearch(USER, '   ', 'email'), true)
})

test('전체 컬럼: 이메일·이름 어디든 부분 일치, 대소문자 무시', () => {
  assert.equal(matchesUserSearch(USER, 'innogrid', null), true)
  assert.equal(matchesUserSearch(USER, '길동', null), true)
  assert.equal(matchesUserSearch(USER, 'nobody', null), false)
})

test('컬럼 지정: 해당 컬럼만 검사, null 조직은 빈 문자열로 취급', () => {
  assert.equal(matchesUserSearch(USER, '홍', 'email'), false)
  assert.equal(matchesUserSearch(USER, '홍', 'name'), true)
  assert.equal(matchesUserSearch(USER, 'x', 'organization'), false)
})

test('역할 검색: 이름·설명', () => {
  const role: RoleViewModel = { id: '1', name: 'ADMIN', description: '시스템 관리자', permissions: [], permissionCount: 0 }
  assert.equal(matchesRoleSearch(role, 'admin', null), true)
  assert.equal(matchesRoleSearch(role, '관리자', 'description'), true)
  assert.equal(matchesRoleSearch(role, '관리자', 'name'), false)
})
