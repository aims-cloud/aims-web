import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { logout } from '../model/authSession'
import { LOGIN_PATH } from '../model/returnTo'

/** 로그아웃 → 세션·캐시 정리(authSession.logout 순서) → /login (FR-011). */
export function useLogout() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return async () => {
    await logout(queryClient)
    navigate(LOGIN_PATH, { replace: true })
  }
}
