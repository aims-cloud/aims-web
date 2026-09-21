# Contract: 로그인 화면 UI

**대상**: `/login` 라우트 화면(`src/pages/auth/LoginPage.tsx`, `src/features/auth/components/LoginForm.tsx`)

**근거**: [spec.md](../spec.md) FR-001~024, [research.md](../research.md) R-1~R-13. 인증 계약은 `specs/023-common-api-auth/contracts/auth-api-contract.md`가 소유하며 이 문서는 참조만 한다.

---

## 1. 요소 구성과 순서 (DOM 순서 = 시각 순서 = Tab 순서)

```text
LoginContainer                        ← @innogrid/ui, copyright 슬롯
└─ <main> 카드                         ← 직접 구성(R-5)
   ├─ <img alt="AIMS Cloud">           ← logo.svg
   ├─ <h1>로그인</h1> + 구분선
   └─ <form noValidate>
      ├─ <label for=login-id>아이디</label>
      ├─ Input#login-id                ← type=text (Q1)
      ├─ <label for=login-password>비밀번호</label>
      ├─ Password#login-password       ← 내부 토글은 값 있을 때만, type=button
      ├─ <p role="alert">…</p>         ← 서버 실패 시에만 렌더
      └─ 버튼 래퍼 > Button[type=submit]로그인
copyright: "2026 Innogrid. All rights reserved copyright."
```

**표시하지 않는 것**: 하단 링크 3개(Q2), 아이디 저장, 회원가입, 소셜 로그인, 언어 선택, 오류 배너(FR-007).

## 2. 문구 (글자 단위 일치, FR-003)

| 위치 | 문구 |
|---|---|
| 제목 | `로그인` |
| 라벨 | `아이디` / `비밀번호` |
| placeholder | `아이디를 입력해주세요.` / `비밀번호를 입력해주세요.` |
| 버튼 | `로그인` |
| 저작권 | `2026 Innogrid. All rights reserved copyright.` |
| 필수 안내 | `아이디를 입력해주세요.` / `비밀번호를 입력해주세요.` (errMessage) |
| 네트워크 실패 | `서버에 연결할 수 없습니다. 네트워크 상태를 확인해주세요.` (023 승계) |
| 일반 실패 | 서버 `message` 우선, 없으면 `로그인에 실패했습니다. 다시 시도해주세요.` (023 승계) |

## 3. 컴포넌트 props (설치본 d.ts 타입 그대로)

| 컴포넌트 | 고정 props | 상태 props |
|---|---|---|
| `LoginContainer` | `copyright`(문구), `className="bg-gray-10 min-h-screen h-auto overflow-y-auto"` | — |
| `Input` | `type="text" size="large" customSize={{height:48}} id="login-id" name="username" autoComplete="username" placeholder` | `value onChange errMessage disabled aria-invalid` |
| `Password` | `size="large" customSize={{height:48}} id="login-password" name="password"` (placeholder·autoComplete 기본값) | `value onChange errMessage disabled aria-invalid` |
| `Button` | `type="submit" size="large" color="primary"` | `isLoading disabled` |

`className`·`style`은 네 컴포넌트 모두 타입에서 제외돼 전달하지 않는다(`LoginContainer`만 `className` 허용).

## 4. 상태 표현

| 상태 | 입력 | 버튼 | 폼 |
|---|---|---|---|
| 기본 | 컴포넌트 기본 테두리, placeholder | primary | — |
| 포커스 | `:focus-within` 테두리 `#525252`(컴포넌트) | 브라우저 포커스 링 | — |
| 값 입력됨 | placeholder 소멸. `Password`에 토글 노출 | — | — |
| 오류(빈 값) | 오류 테두리 `#dc4646` + 하단 문구(errMessage), `aria-invalid=true`, 첫 오류 필드로 포커스 | — | 요청 없음 |
| 제출 중 | `disabled` (테두리 `#e8e8e8`, 배경 `#f9f9f9`) | `isLoading` + `disabled` | Enter·클릭 무시 |
| 서버 실패 | 비밀번호 `''`, disabled 해제 | 복귀 | `<p role="alert">` 표시 |
| 성공 | — | — | `navigate(returnTo)` — 화면 언마운트 |

## 5. 접근성

- 라벨: `<label htmlFor>` ↔ `id` 연결 2쌍.
- 오류: `aria-invalid` + errMessage 시각 표시 + 제출 시 첫 오류 필드 `focus()`. **`aria-describedby` 미연결**(컴포넌트가 문구 id 미노출 — R-8).
- 서버 실패: `role="alert"` 1곳. 토스트 없음(R-10).
- Enter: 네이티브 폼 submit. 비밀번호 토글은 `type="button"`으로 submit 아님(R-6).
- 제출 중: `disabled` 요소는 포커스 순서에서 제외.
- 랜드마크: 카드 `<main>`, 제목 `<h1>`, 로고 `alt="AIMS Cloud"`.

## 6. 반응형

| 폭 | 카드 | 패딩 |
|---|---|---|
| ≥ 640 | `max-w-[580px]` 중앙 | 좌우 65px |
| < 640 | `w-full` − 외곽 16px | 좌우 24px |

세로: 컨테이너 `min-h-screen h-auto overflow-y-auto`, 카드 하단 여백 ≥ 80px(저작권 `bottom:40px` + 글자). 가로 스크롤 0.

## 7. Figma ↔ 구현 차이 (이유 포함)

research R-13 표를 이 계약의 일부로 본다. 요약: 라벨/검증(Q1), 하단 링크 미표시(Q2), 버튼 높이 36px(컴포넌트 제약), 비밀번호 토글 노출(컴포넌트 규격), 서체 폴백(Pretendard 보류), 세로 스크롤 허용(컨테이너 오버라이드), 상태 표현은 컴포넌트 기본(Figma 미정의).

## 8. 변하지 않는 것

라우트 `/login`(AppLayout 밖), `useLogin`, `authApi.login(email, password)`, `authStore`, `returnTo` 규칙, `RequireAuth`, `AuthBootstrap`, 025 토스트 정책, `index.css` 토큰.
