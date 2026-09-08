import { useState, type FormEvent } from 'react'
import { Button, Input, Password } from '@innogrid/ui'
import { ApiError } from '../../../shared/api'
import { useLogin } from '../hooks/useLogin'

/**
 * 최소 로그인 폼 (specs/023-common-api-auth FR-001~004, research R-6).
 * innogrid Input(type email)·Password·Button 사용. 라벨은 innogrid MCP 에 Label 문서가 없어 네이티브 텍스트로 둔다.
 * 빈 필드는 요청하지 않는다. 요청 중 제출 비활성. 실패 시 서버 message 표시 + 비밀번호 비움.
 */
export default function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState<string | undefined>()
  const [passwordError, setPasswordError] = useState<string | undefined>()
  const loginMutation = useLogin()

  const serverMessage = loginMutation.isError ? toUserMessage(loginMutation.error) : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (loginMutation.isPending) return

    const trimmedEmail = email.trim()
    const missingEmail = trimmedEmail === ''
    const missingPassword = password === ''
    setEmailError(missingEmail ? '이메일을 입력해주세요.' : undefined)
    setPasswordError(missingPassword ? '비밀번호를 입력해주세요.' : undefined)
    if (missingEmail || missingPassword) return

    loginMutation.mutate(
      { email: trimmedEmail, password },
      { onError: () => setPassword('') },
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-email" className="text-[13px] font-medium text-gray-700">
          이메일
        </label>
        <Input
          id="login-email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="이메일을 입력해주세요."
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          errMessage={emailError}
          disabled={loginMutation.isPending}
          size="large"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="login-password" className="text-[13px] font-medium text-gray-700">
          비밀번호
        </label>
        <Password
          id="login-password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          errMessage={passwordError}
          disabled={loginMutation.isPending}
          size="large"
        />
      </div>
      {serverMessage !== null && (
        <p role="alert" className="text-xs font-medium text-red-500">
          {serverMessage}
        </p>
      )}
      <Button type="submit" size="large" isLoading={loginMutation.isPending} disabled={loginMutation.isPending}>
        로그인
      </Button>
    </form>
  )
}

function toUserMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return '서버에 연결할 수 없습니다. 네트워크 상태를 확인해주세요.'
    return error.message
  }
  return '로그인에 실패했습니다. 다시 시도해주세요.'
}
