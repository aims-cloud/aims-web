/**
 * 로그인 복귀 경로 (specs/023-common-api-auth FR-005, data-model §6).
 * 애플리케이션 내부 경로만 허용한다 — 외부 URL·프로토콜 상대 경로(//)·로그인 화면 자체는 기본 페이지로 대체.
 */

export const LOGIN_PATH = '/login'
export const DEFAULT_PATH = '/'
export const RETURN_TO_PARAM = 'returnTo'

export function isInternalPath(path: string | null): path is string {
  if (path === null) return false
  if (!path.startsWith('/')) return false
  if (path.startsWith('//')) return false
  if (path === LOGIN_PATH || path.startsWith(`${LOGIN_PATH}?`) || path.startsWith(`${LOGIN_PATH}/`)) return false
  return true
}

/** 현재 location.search 에서 안전한 복귀 경로를 구한다. */
export function resolveReturnTo(search: string): string {
  const value = new URLSearchParams(search).get(RETURN_TO_PARAM)
  return isInternalPath(value) ? value : DEFAULT_PATH
}

/** 보호 경로 → 로그인 경로(+returnTo). 로그인 화면 자체는 기억하지 않는다(루프 방지). */
export function buildLoginPath(pathname: string, search: string): string {
  const target = `${pathname}${search}`
  if (!isInternalPath(target)) return LOGIN_PATH
  return `${LOGIN_PATH}?${RETURN_TO_PARAM}=${encodeURIComponent(target)}`
}
