import type { UserSearchColumn, UserViewModel } from '../types/access'

/** ACCESS-API-UI-DIFF-002: 서버 검색 없음 → 대소문자 무시 부분 일치. 빈 검색어는 전체 */
export function matchesUserSearch(user: UserViewModel, keyword: string, column: UserSearchColumn): boolean {
  const needle = keyword.trim().toLowerCase()
  if (needle === '') return true
  const fields: Record<Exclude<UserSearchColumn, null>, string> = {
    email: user.email,
    name: user.name,
    organization: user.organization ?? '',
  }
  const targets = column === null ? Object.values(fields) : [fields[column]]
  return targets.some((text) => text.toLowerCase().includes(needle))
}
