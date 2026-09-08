import { ApiError, apiClient } from '../../../shared/api'
import type { AuthSession, AuthUser } from '../model/authStore'

/**
 * 인증 API adapter (specs/023-common-api-auth contracts/auth-api-contract.md — 2026-09-08 실측 반영).
 *
 * 세 endpoint 모두 auth:'none' — Authorization 미주입, 갱신·재시도 루프 미진입.
 * 비밀번호는 요청 body 직렬화 시에만 메모리에 존재한다. 이 모듈은 어떤 값도 저장·로그하지 않는다.
 *
 * 실측 계약:
 * - login  → data { accessToken, refreshToken }           (사용자 정보 없음)
 * - validate → data { valid, userId(number), email, name, roles(string, 콤마 구분), organization }
 * - refresh → data { accessToken }                         (리프레시 토큰은 재발급되지 않음)
 */

const LOGIN_PATH = '/api/v1/auth/login'
const VALIDATE_PATH = '/api/v1/auth/validate'
const REFRESH_PATH = '/api/v1/auth/refresh'

const AUTH_ONLY = { auth: 'none', retryOnAuthFailure: false } as const

/** 로그인 → 토큰 발급 → validate 로 사용자 정보 확보(로그인 응답에는 사용자 정보가 없다). */
export async function login(email: string, password: string): Promise<AuthSession> {
  const envelope = await apiClient.postRaw<unknown>(LOGIN_PATH, { ...AUTH_ONLY, body: { email, password } })
  if (envelope.success === false) throw new ApiError(200, envelope.message)
  const tokens = parseTokenData(envelope.data)
  const user = await validate(tokens.accessToken)
  return { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken, user }
}

/** 토큰 검증 — body 로 전달(Swagger TokenRequest). 무효 시 401 ApiError. 유효하면 사용자 정보를 돌려준다. */
export async function validate(token: string): Promise<AuthUser | null> {
  const envelope = await apiClient.postRaw<unknown>(VALIDATE_PATH, { ...AUTH_ONLY, body: { token } })
  if (envelope.success === false) throw new ApiError(401, envelope.message)
  return parseValidateData(envelope.data)
}

/** 토큰 갱신 — 리프레시 토큰을 body 로 전달. 응답은 accessToken 만(실측). */
export async function refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string | null }> {
  const envelope = await apiClient.postRaw<unknown>(REFRESH_PATH, { ...AUTH_ONLY, body: { token: refreshToken } })
  if (envelope.success === false) throw new ApiError(401, envelope.message)
  return parseTokenData(envelope.data)
}

/** login/refresh 응답 data — accessToken 필수, refreshToken 선택. */
export function parseTokenData(data: unknown): { accessToken: string; refreshToken: string | null } {
  if (typeof data !== 'object' || data === null) {
    throw new ApiError(200, '인증 응답 형식을 확인할 수 없습니다.')
  }
  const record = data as Record<string, unknown>
  const accessToken = record.accessToken
  if (typeof accessToken !== 'string' || accessToken.length === 0) {
    throw new ApiError(200, '인증 응답에 액세스 토큰이 없습니다.')
  }
  const refreshToken = typeof record.refreshToken === 'string' && record.refreshToken.length > 0 ? record.refreshToken : null
  return { accessToken, refreshToken }
}

/** validate 응답 data → AuthUser. valid === false 는 무효 토큰으로 본다. */
export function parseValidateData(data: unknown): AuthUser | null {
  if (typeof data !== 'object' || data === null) return null
  const record = data as Record<string, unknown>
  if (record.valid === false) throw new ApiError(401, '유효하지 않은 토큰입니다.')
  const text = (v: unknown): string | null => (typeof v === 'string' && v.length > 0 ? v : typeof v === 'number' ? String(v) : null)
  const user: AuthUser = {
    id: text(record.userId ?? record.id),
    email: text(record.email),
    name: text(record.name),
    roles: parseRoles(record.roles),
  }
  const hasAny = user.id !== null || user.email !== null || user.name !== null || user.roles.length > 0
  return hasAny ? user : null
}

/** roles 는 validate 에서는 콤마 구분 문자열, 사용자 API 에서는 배열 — 둘 다 받는다. */
function parseRoles(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((r): r is string => typeof r === 'string')
  if (typeof value === 'string') return value.split(',').map((r) => r.trim()).filter((r) => r.length > 0)
  return []
}
