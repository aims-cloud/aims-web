import type { ReactNode } from 'react'
import { Button, Loading } from '@innogrid/ui'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { restoreSession } from '../model/authSession'
import { buildLoginPath } from '../model/returnTo'

/**
 * 보호 라우트 (specs/023-common-api-auth FR-007·008, plan §5).
 * checking → 전면 Loading (보호 화면·로그인 화면 모두 미노출)
 * unauthenticated → /login?returnTo=현재경로
 * check-failed → 안내 + 다시 시도 (네트워크 오류를 만료로 취급하지 않음)
 * authenticated → children
 * 클라이언트 제어는 UX 용이며 서버 권한 검증을 대체하지 않는다 — 403 은 각 화면이 표시한다.
 */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const { pathname, search } = useLocation()

  if (status === 'checking') {
    return (
      <div className="flex h-screen items-center justify-center bg-white" aria-busy>
        <Loading size="large" label="인증 상태를 확인하는 중입니다." />
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return <Navigate to={buildLoginPath(pathname, search)} replace />
  }

  if (status === 'check-failed') {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-white">
        <p role="alert" className="text-sm font-medium text-gray-700">
          인증 상태를 확인할 수 없습니다. 네트워크 상태를 확인한 뒤 다시 시도해주세요.
        </p>
        <Button color="secondary" onClick={() => void restoreSession()}>
          다시 시도
        </Button>
      </div>
    )
  }

  return <>{children}</>
}
