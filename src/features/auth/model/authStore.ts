import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * 인증 상태 단일 원본 (specs/023-common-api-auth data-model.md §1, research R-5).
 *
 * - status·sessionId 는 비영속: 부트스트랩마다 'checking' 으로 시작한다.
 * - accessToken·refreshToken·user 만 sessionStorage 에 영속(클라리파이 확정 — 탭 종료 시 소멸).
 * - 비밀번호는 어떤 형태로도 이 store 에 들어오지 않는다.
 * - httpClient 는 이 store 를 import 하지 않는다 — app/apiClientSetup 이 getter 를 주입한다.
 */

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated' | 'check-failed'

export interface AuthUser {
  id: string | null
  email: string | null
  name: string | null
  /** 표시·진단용. 클라이언트 권한 제어에 사용하지 않는다(Out of Scope) */
  roles: string[]
}

export interface AuthSession {
  accessToken: string
  refreshToken: string | null
  user: AuthUser | null
}

interface PersistedAuth {
  accessToken: string | null
  refreshToken: string | null
  user: AuthUser | null
}

interface AuthState extends PersistedAuth {
  status: AuthStatus
  /** 로그인·로그아웃마다 +1 — 이전 세션 응답 폐기 키 */
  sessionId: number
  setSession: (session: AuthSession) => void
  setAccessToken: (token: string) => void
  setStatus: (status: Exclude<AuthStatus, 'authenticated'>) => void
  clearSession: () => void
}

export const AUTH_STORAGE_KEY = 'aims-auth'

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      status: 'checking',
      sessionId: 0,
      accessToken: null,
      refreshToken: null,
      user: null,
      setSession: (session) =>
        set((state) => ({
          status: 'authenticated',
          sessionId: state.sessionId + 1,
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          user: session.user,
        })),
      setAccessToken: (token) => set({ accessToken: token }),
      setStatus: (status) => set({ status }),
      clearSession: () =>
        set((state) => ({
          status: 'unauthenticated',
          sessionId: state.sessionId + 1,
          accessToken: null,
          refreshToken: null,
          user: null,
        })),
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
      }),
      // 손상된 저장 값은 세션 필드를 비워 미인증으로 시작한다(Edge Case — 요청 없이 처리)
      merge: (persisted, current) => ({ ...current, ...sanitizePersisted(persisted) }),
    },
  ),
)

function sanitizePersisted(value: unknown): PersistedAuth {
  const empty: PersistedAuth = { accessToken: null, refreshToken: null, user: null }
  if (typeof value !== 'object' || value === null) return empty
  const record = value as Record<string, unknown>
  const accessToken = typeof record.accessToken === 'string' && record.accessToken.length > 0 ? record.accessToken : null
  if (accessToken === null) return empty
  const refreshToken = typeof record.refreshToken === 'string' && record.refreshToken.length > 0 ? record.refreshToken : null
  return { accessToken, refreshToken, user: sanitizeUser(record.user) }
}

function sanitizeUser(value: unknown): AuthUser | null {
  if (typeof value !== 'object' || value === null) return null
  const record = value as Record<string, unknown>
  const text = (v: unknown): string | null => (typeof v === 'string' ? v : null)
  return {
    id: text(record.id),
    email: text(record.email),
    name: text(record.name),
    roles: Array.isArray(record.roles) ? record.roles.filter((r): r is string => typeof r === 'string') : [],
  }
}
