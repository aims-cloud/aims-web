import type { RoleSearchColumn, RoleViewModel } from '../types/access'

/** ACCESS-API-UI-DIFF-002: 서버 검색 없음 → 대소문자 무시 부분 일치. 빈 검색어는 전체 */
export function matchesRoleSearch(role: RoleViewModel, keyword: string, column: RoleSearchColumn): boolean {
  const needle = keyword.trim().toLowerCase()
  if (needle === '') return true
  const fields: Record<Exclude<RoleSearchColumn, null>, string> = {
    name: role.name,
    description: role.description ?? '',
  }
  const targets = column === null ? Object.values(fields) : [fields[column]]
  return targets.some((text) => text.toLowerCase().includes(needle))
}
