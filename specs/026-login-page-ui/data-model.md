# Phase 1 Data Model: 로그인 페이지 UI

**Spec**: [spec.md](./spec.md) Key Entities | **Research**: [research.md](./research.md)

이 기능은 서버 데이터·영속 상태를 새로 만들지 않는다. 아래는 화면이 다루는 **지역 상태와 파생 표시 상태**다. 인증 세션(`AuthSession`·`AuthStatus`)은 `specs/023-common-api-auth/data-model.md`가 소유하며 변경하지 않는다.

## 1. LoginFormValues — 폼 입력값 (지역 state, `LoginForm`)

| 필드 | 타입 | 규칙 |
|---|---|---|
| `id` | `string` | 라벨 "아이디". 제출 시 `trim()`. **형식 검사 없음**(spec Q1). 인증 계약의 `email` 인자로 전달 |
| `password` | `string` | 마스킹 입력. 제출 실패 시 `''`로 초기화(023 FR-004). 어디에도 보관하지 않음(023 FR-006) |

`useState` 2개. Zustand·Query에 올리지 않는다(Constitution IV — 지역 상태).

## 2. FieldErrors — 필드 오류 (지역 state, `LoginForm`)

| 필드 | 타입 | 값 |
|---|---|---|
| `idError` | `string \| undefined` | 빈 값 제출 시 `'아이디를 입력해주세요.'` |
| `passwordError` | `string \| undefined` | 빈 값 제출 시 `'비밀번호를 입력해주세요.'` |

- 제출 시점에만 갱신한다(입력 중 실시간 검증 없음 — Figma·spec에 정의 없음).
- 값이 채워진 필드는 다음 제출에서 `undefined`로 돌아간다(spec US2-3).
- `Input`/`Password`의 `errMessage`로 전달되어 오류 테두리 + 하단 문구를 만든다(`INP-FEEDBACK-ERROR`).

## 3. SubmitState — 제출 상태 (파생, `useLogin` mutation)

| 상태 | 출처 | 화면 표현 |
|---|---|---|
| `idle` | `!isPending && !isError` | 기본 |
| `pending` | `isPending` | 두 입력 `disabled`, 버튼 `isLoading` + `disabled`. 제출 핸들러 조기 반환(중복 차단) |
| `error` | `isError` | `toUserMessage(error)` → `<p role="alert">`. 비밀번호 `''` |
| `success` | `onSuccess` | `useLogin`이 `setSession` → `navigate(returnTo)`. 화면은 언마운트 |

저장하지 않는다. TanStack Query mutation 상태를 그대로 읽는다.

## 4. InputVisualState — 입력 표시 상태 (파생, 저장하지 않음)

| 상태 | 결정 조건 | 표현 주체 |
|---|---|---|
| 기본 | 아래 어느 것도 아님 | 컴포넌트 기본 |
| 포커스 | `:focus-within` | 컴포넌트(`INP-FEEDBACK-FOCUS`) |
| 값 입력됨 | `value !== ''` | 컴포넌트(placeholder 소멸). `Password`는 이때 토글 노출(`PWD-LAYOUT-TOGGLE`) |
| 오류 | `errMessage !== undefined` | 컴포넌트(`INP-FEEDBACK-ERROR`) + 호출부 `aria-invalid=true` |
| 비활성 | `disabled` (= `isPending`) | 컴포넌트(`INP-FEEDBACK-DISABLED`) |

우선순위(컴포넌트 규격): 비활성·오류 > 포커스 > 기본.

## 5. 접근성 연결 (정적)

| 요소 | 속성 |
|---|---|
| 아이디 `<label>` | `htmlFor="login-id"` |
| 아이디 `Input` | `id="login-id" name="username" autoComplete="username" aria-invalid={!!idError}` |
| 비밀번호 `<label>` | `htmlFor="login-password"` |
| 비밀번호 `Password` | `id="login-password" name="password" aria-invalid={!!passwordError}` (autoComplete 기본 `current-password`) |
| 서버 오류 `<p>` | `role="alert"` |
| 제출 시 포커스 | 첫 오류 필드 `ref.current?.focus()` — `idError` 우선, 없으면 `passwordError` |

`aria-describedby`는 컴포넌트가 오류 문구 요소의 id를 노출하지 않아 연결하지 않는다(research R-8).

## 6. 변하지 않는 것

- `AuthSession`, `AuthStatus`, `authStore` partialize, sessionStorage 키 `aims-auth` — 023 소유, 무수정.
- `login(email, password)` 시그니처 — `LoginForm`은 `mutate({ email: id.trim(), password })`로 호출한다. 인자 이름은 계약을 따르고 화면 라벨만 "아이디"다.
