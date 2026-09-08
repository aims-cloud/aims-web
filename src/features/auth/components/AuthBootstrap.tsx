import { useEffect, type ReactNode } from 'react'
import { restoreSession } from '../model/authSession'

/** 앱 마운트 시 인증 상태를 1회 복원한다(FR-008·009). StrictMode 이중 실행은 sessionId 비교로 무해하다. */
export default function AuthBootstrap({ children }: { children: ReactNode }) {
  useEffect(() => {
    void restoreSession()
  }, [])
  return <>{children}</>
}
