import { useRef, useState, type FormEvent } from 'react'
import { Button, Input, Password } from '@innogrid/ui'
import { ApiError } from '../../../shared/api'
import { useLogin } from '../hooks/useLogin'

/**
 * 로그인 폼 — Figma 543:78095 기준 (specs/026-login-page-ui). 인증 처리는 `useLogin`이
 * 소유하고, 이 컴포넌트는 입력·검증·상태 표현·submit 이벤트만 담당한다(plan 책임 분리).
 *
 * 컴포넌트: innogrid `Input`·`Password`·`Button` (MCP props + 설치본 d.ts 검증, research R-6).
 * 라벨은 innogrid `Label`이 MCP에 문서화되지 않아 네이티브 `<label htmlFor>`를 쓴다.
 *
 * 명세 결정:
 * - Q1: 라벨·placeholder는 "아이디", 이메일 형식 검사는 하지 않는다(빈 값 검사만).
 *   입력값은 인증 계약의 `email` 필드로 그대로 전송한다 — 계약은 바꾸지 않는다(FR-014).
 * - Q2: 하단 링크 3개는 표시하지 않는다.
 * - 빈 필드는 요청하지 않는다(FR-010). 요청 중 제출 비활성(FR-011).
 *   실패 시 서버 message 표시 + 비밀번호 비움(FR-012). 토스트는 opt-in이라 뜨지 않는다(R-10).
 *
 * 컴포넌트 제약으로 Figma와 다른 점 (research R-7·R-8·R-13):
 * - 버튼 높이: Figma ≈56px, 구현 36px(large). `Button`은 `className`·`style`·`customSize`를
 *   받지 않아 높이 지정 수단이 없다. 폭만 래퍼로 채운다.
 * - `aria-describedby`: `Input`/`Password`가 errMessage 요소의 id를 노출하지 않아 연결할 수
 *   없다. 대신 `aria-invalid`를 전달하고 제출 시 첫 오류 필드로 포커스를 이동한다.
 * - 입력 높이 48px은 정식 API `customSize.height`로 맞췄으나 프리셋(28/32/36)에 없는
 *   비트맵 근사값이다 — 디자이너 확인 사항(R-12-4).
 */
export default function LoginForm() {
  const [id, setId] = useState('')
  const [password, setPassword] = useState('')
  const [idError, setIdError] = useState<string | undefined>()
  const [passwordError, setPasswordError] = useState<string | undefined>()
  const idRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const loginMutation = useLogin()

  const isPending = loginMutation.isPending
  const serverMessage = loginMutation.isError ? toUserMessage(loginMutation.error) : null

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isPending) return

    const trimmedId = id.trim()
    const missingId = trimmedId === ''
    const missingPassword = password === ''
    setIdError(missingId ? '아이디를 입력해주세요.' : undefined)
    setPasswordError(missingPassword ? '비밀번호를 입력해주세요.' : undefined)
    if (missingId || missingPassword) {
      // 보조 기술이 라벨 + invalid 상태를 읽도록 첫 오류 필드로 포커스를 옮긴다(FR-019).
      ;(missingId ? idRef : passwordRef).current?.focus()
      return
    }

    loginMutation.mutate(
      { email: trimmedId, password },
      { onError: () => setPassword('') },
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[8px]">
        <label htmlFor="login-id" className="text-[13px] font-medium text-gray-900">
          아이디
        </label>
        <Input
          ref={idRef}
          id="login-id"
          type="text"
          name="username"
          autoComplete="username"
          placeholder="아이디를 입력해주세요."
          size="large"
          customSize={{ height: 48 }}
          value={id}
          onChange={(event) => setId(event.target.value)}
          errMessage={idError}
          aria-invalid={idError !== undefined}
          disabled={isPending}
        />
      </div>
      <div className="flex flex-col gap-[8px]">
        <label htmlFor="login-password" className="text-[13px] font-medium text-gray-900">
          비밀번호
        </label>
        {/*
          placeholder·autoComplete는 컴포넌트 기본값("비밀번호를 입력해주세요." / current-password)이
          Figma·계약과 같아 전달하지 않는다. `visible`도 두지 않는다 — 토글은 값이 있을 때만
          나타나고(PWD-LAYOUT-TOGGLE) `type="button"`이라 submit을 유발하지 않는다.
        */}
        <Password
          ref={passwordRef}
          id="login-password"
          name="password"
          size="large"
          customSize={{ height: 48 }}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          errMessage={passwordError}
          aria-invalid={passwordError !== undefined}
          disabled={isPending}
        />
      </div>
      {serverMessage !== null && (
        <p role="alert" className="text-xs font-medium text-red-500">
          {serverMessage}
        </p>
      )}
      {/* Button은 className·style을 받지 않으므로 래퍼로만 폭을 채운다(R-7). 높이는 large 36px 그대로. */}
      <div className="flex [&>button]:flex-1">
        <Button type="submit" size="large" color="primary" isLoading={isPending} disabled={isPending}>
          로그인
        </Button>
      </div>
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
