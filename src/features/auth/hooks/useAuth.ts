import { useAuthStore, type AuthStatus, type AuthUser } from '../model/authStore'

/**
 * 컴포넌트용 인증 상태 셀렉터. 토큰은 노출하지 않는다 — 헤더 구성은 shared/api 가 담당한다.
 */
export function useAuth(): { status: AuthStatus; user: AuthUser | null; isAuthenticated: boolean } {
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  return { status, user, isAuthenticated: status === 'authenticated' }
}
