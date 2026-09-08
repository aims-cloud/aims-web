import type { QueryClient } from '@tanstack/react-query'
import { logout, refreshAccessToken } from '../features/auth/model/authSession'
import { useAuthStore } from '../features/auth/model/authStore'
import { configureApiClient } from '../shared/api'

/**
 * shared/api ↔ features/auth 연결 (specs/023-common-api-auth research R-4).
 * shared/api 는 features 를 모른다 — 이 app 계층 파일이 getter·갱신·실패 콜백을 주입한다.
 * 갱신 불가·미인증 시 세션을 정리하면 RequireAuth 가 status 변화를 보고 /login?returnTo 로 이동한다.
 */
export function setupApiClient(queryClient: QueryClient): void {
  configureApiClient({
    baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
    getAccessToken: () => useAuthStore.getState().accessToken,
    getSessionId: () => useAuthStore.getState().sessionId,
    refreshAccessToken,
    onAuthFailure: () => {
      if (useAuthStore.getState().status === 'unauthenticated') return
      void logout(queryClient)
    },
  })
}
