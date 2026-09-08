import { useMutation } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router-dom'
import { login } from '../api/authApi'
import { useAuthStore } from '../model/authStore'
import { resolveReturnTo } from '../model/returnTo'

/**
 * 로그인 mutation (FR-003~005). 성공 시 세션 저장 후 안전한 복귀 경로로 이동한다.
 * 비밀번호는 mutation 인자로만 전달되고 어디에도 보관되지 않는다.
 */
export function useLogin() {
  const navigate = useNavigate()
  const { search } = useLocation()
  const setSession = useAuthStore((state) => state.setSession)

  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => login(email, password),
    onSuccess: (session) => {
      setSession(session)
      navigate(resolveReturnTo(search), { replace: true })
    },
  })
}
