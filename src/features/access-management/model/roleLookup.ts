import type { RoleAssignment, RoleViewModel } from '../types/access'

/**
 * ACCESS-API-UI-DIFF-003: 사용자 응답의 roles 는 역할명, 부여·해제는 roleId → 역할 목록으로 이름을 대응한다.
 * 미존재(missing)·중복 이름(duplicate)은 role null 로 두어 해제 버튼을 만들지 않는다(잘못된 역할 해제 방지).
 */
export function roleLookup(userRoles: string[], roles: RoleViewModel[]): RoleAssignment[] {
  return userRoles.map((name) => {
    const matches = roles.filter((role) => role.name === name)
    if (matches.length === 1) return { name, role: matches[0], reason: null }
    return { name, role: null, reason: matches.length === 0 ? 'missing' : 'duplicate' }
  })
}

/** 부여 후보 = 역할 목록 − 보유 역할명 */
export function assignableRoles(userRoles: string[], roles: RoleViewModel[]): RoleViewModel[] {
  const owned = new Set(userRoles)
  return roles.filter((role) => !owned.has(role.name))
}
