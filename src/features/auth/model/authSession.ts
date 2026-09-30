import type { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../shared/api'
import { refresh, validate } from '../api/authApi'
import { classifyAuthFailure } from './authErrors'
import { useAuthStore } from './authStore'

/**
 * 세션 복원·갱신·로그아웃 정책 (specs/023-common-api-auth plan §4, data-model §1·§4).
 * React 밖에서도 호출되므로 store 는 getState() 로 접근한다.
 */

let restoreInFlight: Promise<void> | null = null

/** 앱 시작 시 1회. 보관 토큰을 validate 로 검증해 status 를 확정한다(FR-008·009). 동시 호출은 하나로 합친다. */
export function restoreSession(): Promise<void> {
  if (restoreInFlight !== null) return restoreInFlight
  restoreInFlight = runRestore().finally(() => {
    restoreInFlight = null
  })
  return restoreInFlight
}

async function runRestore(): Promise<void> {
  const store = useAuthStore.getState()
  const token = store.accessToken
  if (token === null) {
    store.setStatus('unauthenticated')
    return
  }
  store.setStatus('checking')
  const sessionId = store.sessionId

  try {
    const user = await validate(token)
    if (useAuthStore.getState().sessionId !== sessionId) return
    // validate 가 사용자 정보를 함께 주므로(실측) 복원 시 최신 값으로 갱신한다
    useAuthStore.setState({ status: 'authenticated', user: user ?? useAuthStore.getState().user })
    return
  } catch (error) {
    if (useAuthStore.getState().sessionId !== sessionId) return
    const kind = classifyAuthFailure(error, true)
    if (kind === 'network' || kind === 'server') {
      // 인증 만료와 구분 — 서버에 닿지 못했으면 세션을 버리지 않고 재시도 수단을 제공한다
      store.setStatus('check-failed')
      return
    }
  }

  // validate 401/403 — 리프레시가 있으면 1회 시도
  try {
    await refreshAccessToken()
    if (useAuthStore.getState().sessionId !== sessionId) return
    useAuthStore.setState({ status: 'authenticated' })
  } catch {
    if (useAuthStore.getState().sessionId !== sessionId) return
    useAuthStore.getState().clearSession()
  }
}

/**
 * 현재 토큰을 재검증해 표시용 사용자 정보(roles 등)만 갱신한다 — status 는 바꾸지 않는다.
 * 027 권한 관리: 본인 역할 부여·해제·상태 변경 성공 직후 호출(FR-047, ACCESS-API-UI-DIFF-010).
 * restoreSession 은 status 를 'checking' 으로 바꿔 RequireAuth 가 전면 Loading 을 그리므로(화면 언마운트) 쓰지 않는다.
 * validate 401/403 → 023 규칙(갱신 1회, 실패 시 세션 정리). 네트워크·서버 오류는 무시(다음 요청이 판정).
 */
export async function revalidateUser(): Promise<void> {
  const store = useAuthStore.getState()
  const token = store.accessToken
  if (token === null || store.status !== 'authenticated') return
  const sessionId = store.sessionId
  try {
    const user = await validate(token)
    if (useAuthStore.getState().sessionId !== sessionId) return
    if (user !== null) useAuthStore.setState({ user })
    return
  } catch (error) {
    if (useAuthStore.getState().sessionId !== sessionId) return
    const kind = classifyAuthFailure(error, true)
    if (kind === 'network' || kind === 'server') return
  }
  try {
    await refreshAccessToken()
  } catch {
    if (useAuthStore.getState().sessionId !== sessionId) return
    useAuthStore.getState().clearSession()
  }
}

let inFlight: Promise<string> | null = null

/**
 * 액세스 토큰 갱신 — single-flight (FR-021, research R-9).
 * 리프레시 토큰이 없으면 즉시 실패(자동 갱신 비활성 — R-3). 갱신 중 로그아웃되면 결과를 폐기한다.
 */
export function refreshAccessToken(): Promise<string> {
  if (inFlight !== null) return inFlight

  const store = useAuthStore.getState()
  const refreshToken = store.refreshToken
  if (refreshToken === null) {
    return Promise.reject(new ApiError(401, '갱신할 인증 정보가 없습니다.'))
  }
  const sessionId = store.sessionId

  inFlight = refresh(refreshToken)
    .then((session) => {
      if (useAuthStore.getState().sessionId !== sessionId) {
        throw new ApiError(401, '세션이 종료되었습니다.')
      }
      useAuthStore.getState().setAccessToken(session.accessToken)
      if (session.refreshToken !== null) useAuthStore.setState({ refreshToken: session.refreshToken })
      return session.accessToken
    })
    .finally(() => {
      inFlight = null
    })
  return inFlight
}

/**
 * 로그아웃 순서 (FR-011·012):
 * ① 세션 정리(sessionId+1 → 이후 도착 응답은 StaleSessionError) ② 진행 중 쿼리 취소 ③ 캐시 전체 제거.
 * 서버 로그아웃 endpoint 는 없다(contracts/auth-api-contract.md §4) — 서버 호출 없음.
 * 화면 이동은 호출자(useLogout / RequireAuth)가 담당한다.
 */
export async function logout(queryClient: QueryClient): Promise<void> {
  useAuthStore.getState().clearSession()
  sessionStorage.removeItem('aims-auth')
  await queryClient.cancelQueries()
  queryClient.clear()
}
