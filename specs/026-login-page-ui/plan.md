# Implementation Plan: 로그인 페이지 UI (Figma 기준 재구현)

**Branch**: `026-login-page-ui` | **Date**: 2026-09-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/026-login-page-ui/spec.md`

## Summary

`/login` 화면의 **표현만** Figma `543:78095` 기준으로 교체한다. 인증 로직(요청·세션·복귀·오류 분류·보호 라우트)은 `specs/023`의 `useLogin`·`authApi`·`returnTo`·`RequireAuth`를 그대로 쓰고 한 줄도 바꾸지 않는다.

핵심 판단 다섯 가지.

1. **Figma는 비트맵이다**(research R-1). 치수·색·서체 확정값이 없으므로 "요소 구성·순서·배치·문구 일치 + 디자인 시스템 기본값"이 목표다. 근사값을 토큰으로 승격하지 않는다.
2. **페이지 셸은 `LoginContainer`로 교체한다**(R-4). MCP `LAY-LAYOUT-LOGIN`과 설치본 export를 모두 확인했다. 023 R-6의 "없음" 판단을 정정한다. 단 `height:100vh; overflow:hidden`이 작은 화면을 잘라내므로 `className`으로 세로 스크롤을 허용한다.
3. **UI와 인증 처리를 분리한다.** `LoginPage`(셸·카드·로고·제목·저작권) / `LoginForm`(입력·검증·상태 표현·제출 이벤트) / `useLogin`(요청·세션·이동)의 3층을 유지한다. `LoginForm`은 `useLogin` 훅의 `mutate`·`isPending`·`error`만 소비하고 API·store를 직접 알지 않는다.
4. **버튼 높이는 컴포넌트 제약으로 Figma와 다르다**(R-7). `Button`에 높이 지정 수단이 없어 large(36px)로 두고 차이를 기록한다. 폭은 래퍼로 채운다.
5. **접근성은 컴포넌트가 주지 않는 것을 호출부가 보강한다**(R-8). `aria-invalid`, 첫 오류 필드 포커스 이동, `role="alert"` 서버 문구. `aria-describedby`는 컴포넌트가 id를 노출하지 않아 불가 — 제약으로 기록.

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), React 19.2

**Primary Dependencies**: `@innogrid/ui@0.0.54`(`LoginContainer`·`Input`·`Password`·`Button`), `react-router-dom@7`, Tailwind CSS 4, `@tanstack/react-query@5`(기존 `useLogin`), `zustand@5`(기존 `authStore`). **신규 패키지 0개**

**Storage**: N/A — 이번 범위에 새 상태·영속 없음. 비밀번호는 mutation 인자로만 존재(023 FR-006)

**Testing**: 자동화 하네스 없음. `npm run lint` → `npm run build` → `npm run dev` + [quickstart.md](./quickstart.md) 브라우저 절차(창 폭 4지점, 키보드 전용, 023 US1·US2 회귀)

**Target Platform**: 데스크톱 브라우저 기준(Figma 1920). 375·768·1024 폭은 "깨지지 않음" 기준(spec US4)

**Project Type**: 단일 프런트엔드 SPA. 기존 `pages/auth/LoginPage.tsx`·`features/auth/components/LoginForm.tsx` 재작성, 그 외 무수정

**Performance Goals**: 해당 없음(정적 화면). 이미 인증된 사용자의 `/login` 진입 시 새 화면이 한 프레임도 보이지 않아야 함(spec Edge Case — 기존 `Navigate` 유지)

**Constraints**: Constitution I(디자인 시스템 우선, 미검증 API 금지), 인증 계약 무변경(spec FR-014·015), Figma에 없는 요소 추가 금지(FR-007), 새 토큰·자산·폰트 추가 없음(R-1·R-3·R-11)

**Scale/Scope**: 소스 파일 2개 재작성(`LoginPage.tsx`, `LoginForm.tsx`), 라우터·API·store·토큰 무수정

## Constitution Check

*GATE: Phase 0 이전 통과, Phase 1 이후 재확인 — 두 시점 모두 PASS*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | `LoginContainer`·`Input`·`Password`·`Button` 4종을 MCP(feature ID) + 설치본 d.ts + 번들 실측으로 검증(R-4·R-6). `Label`은 MCP 문서 부재로 **사용하지 않음**(네이티브 `<label>`). 직접 구성 2건 — 카드 컨테이너(R-5: Card 컴포넌트 부재, `ContentCard`는 헤더 바 구조가 달라 기각), 저작권은 `LoginContainer`의 `copyright` 슬롯 사용. Tailwind는 카드 구조·버튼 폭 래퍼·컨테이너 오버플로 오버라이드에만 사용. 컴포넌트 디자인 복제 0건 |
| II. Spec-Driven Development | PASS | Figma를 `get_design_context`·`get_metadata`·`get_screenshot`으로 직접 읽어 비트맵임을 확인하고 추측 대신 근사값·기본값 규칙을 spec FR-004로 명시. 인증 계약은 023 contracts 그대로. 확정 불가 7건은 R-12에 디자이너 확인 사항으로 기록. Figma↔구현 차이 7건은 R-13에 이유와 함께 기록 |
| III. Reuse Before Creation | PASS | `useLogin`·`authApi`·`returnTo`·`RequireAuth`·`ApiError`·`logo.svg`·기존 토큰(`gray-10/50/900`, `brand`) 재사용. 신규 패키지·훅·store·토큰·자산 0개. `ContentCard` 재사용은 검토 후 구조 불일치로 기각(R-5) |
| IV. Type Safety / Error Handling | PASS | 컴포넌트 props는 설치본 d.ts 타입 그대로. `any`·단언·`@ts-ignore` 없음. 오류는 기존 `toUserMessage(ApiError)` 분기 유지, 빈 catch 없음 |
| V. Minimal Change Scope | PASS | 재작성 2파일로 한정. `router.tsx`·`authApi.ts`·`useLogin.ts`·`authStore.ts`·`index.css` 무수정. Header·AppLayout 무관 |

**게이트 위반 없음. Complexity Tracking 해당 없음.**

## Figma → innogrid-ui 매핑표

| Figma 요소(비트맵 판독) | 요구 | innogrid-ui | Props | MCP 근거 | 설치본 확인 | 직접 구현·차이 |
|---|---|---|---|---|---|---|
| 페이지 배경 + 상단 중앙 + 하단 저작권 | 100vh, 카드 상단 y≈137, 저작권 하단 | `LoginContainer` | `copyright="2026 Innogrid. All rights reserved copyright."`, `className="bg-gray-10 min-h-screen h-auto overflow-y-auto"` | Layout / `LAY-LAYOUT-LOGIN` | `LoginContainer.d.ts`; CSS `padding-top:140px; overflow:hidden; copyright bottom:40px #b8b8b8` | 배경색 Tailwind(셸이 배경 미지정). `overflow` 오버라이드는 US4 때문(R-4) |
| 흰 카드 ≈580×660 | 흰 배경, 라운드, 콘텐츠 폭 ≈450 | 없음 | — | Card 없음(46종 목록) | — | **직접 구성**(R-5). `w-full max-w-[580px] rounded-md bg-white px-[65px] pt-[160px] pb-[…]`, 좁은 폭에서 `px` 축소 |
| 로고 122×18 | 카드 상단 여백 안 | 없음(이미지) | — | — | — | 기존 `logo.svg` `<img alt="AIMS Cloud">` |
| 제목 "로그인" + 구분선 | 굵은 제목, 1px 선 | 없음 | — | — | — | `<h1>` + `border-b border-gray-50` |
| 라벨 "아이디"/"비밀번호" | 13px 진회색 | `Label` **사용 안 함** | — | MCP 문서 없음 | export 존재 | 네이티브 `<label htmlFor>`(R-6) |
| 아이디 입력 ≈450×48 | placeholder "아이디를 입력해주세요." | `Input` | `type="text" size="large" customSize={{height:48}} id name autoComplete="username" errMessage disabled aria-invalid` | `INP-LAYOUT-*`, `INP-FEEDBACK-*`, `INP-SYS-NATIVE` | `Input.d.ts` | Q1: `type email→text` |
| 비밀번호 입력 ≈450×48 | placeholder "비밀번호를 입력해주세요." | `Password` | `size="large" customSize={{height:48}} id name errMessage disabled aria-invalid`(autoComplete 기본 current-password, placeholder 기본값 일치) | `PWD-LAYOUT-TOGGLE`, `PWD-INTERACTION-VISIBLE`, `PWD-SYS-NATIVE` | `Password.d.ts`; 토글 `type="button"` 번들 실측 | 값 입력 시 토글 노출(컴포넌트 규격) |
| 로그인 버튼 ≈450×56 | primary, 전폭 | `Button` | `type="submit" size="large" color="primary" isLoading disabled` | `BTN-INTERACTION-CLICK`, `BTN-FEEDBACK-LOADING` | `Button.d.ts` — `customSize`·`className` 없음 | 폭: 래퍼 `[&>button]:w-full`. **높이 36px**(R-7) |
| 하단 링크 3개 | — | — | — | — | — | **미표시**(spec Q2) |
| 서버 오류 문구 | (Figma 정의 없음) | 없음 | — | — | — | 기존 `<p role="alert">` 유지(R-8·R-10) |

## 책임 분리 (UI ↔ 인증)

```text
LoginPage (pages/auth)            LoginForm (features/auth/components)        useLogin (features/auth/hooks)
────────────────────────          ─────────────────────────────────────       ──────────────────────────────
authenticated → <Navigate />      로컬 state: id, password, fieldErrors        useMutation(login)
<LoginContainer copyright>        빈 값 검사 → errMessage + 첫 필드 focus       onSuccess: setSession → navigate(returnTo)
  카드(로고·제목·구분선)            isPending → disabled/isLoading              (변경 없음)
  <LoginForm />                   error → toUserMessage → role="alert"
                                  onSubmit → mutate({email:id, password})
```

- `LoginForm`은 `useLogin()`의 `mutate`·`isPending`·`isError`·`error`만 쓴다. `authApi`·`authStore`·`navigate`를 import하지 않는다.
- `LoginPage`는 폼 상태를 알지 않는다. 레이아웃·정적 요소만.
- 인증 계약(`login(email, password)`), 세션 저장, 복귀 경로는 023 그대로(spec FR-014).

## 접근성 설계 (spec US3, FR-017~020)

| 요구 | 설계 | 근거 |
|---|---|---|
| Tab 순서 | DOM 순서 = 시각 순서(아이디 → 비밀번호 → [토글: 값 있을 때만] → 로그인). `tabIndex` 조작 없음 | 네이티브 |
| Enter 제출 | `<form onSubmit>` + `Button type="submit"` | MCP `BTN-INTERACTION-CLICK` 예시 |
| 라벨 연결 | `<label htmlFor="login-id">` ↔ `Input id="login-id"`, 비밀번호 동일 | `INP-SYS-NATIVE` id prop |
| 포커스 표시 | 컴포넌트 `:focus-within` 테두리(`#525252`) — `INP-FEEDBACK-FOCUS` | 컴포넌트 기본 |
| 오류 연결 | `aria-invalid={Boolean(err)}` + `errMessage` + 제출 시 첫 오류 필드 `ref.focus()` | R-8. `aria-describedby` 불가 기록 |
| 서버 오류 알림 | `<p role="alert">` 1곳. 토스트 없음 | R-10 |
| 제출 중 | 입력·버튼 `disabled` → 포커스 대상 제외. `isPending` 가드로 Enter 중복 차단 | R-9 |
| 비밀번호 토글 | 컴포넌트 토글이 `type="button"` — submit 아님 | R-6 번들 실측 |
| 낭독 | `<h1>로그인</h1>`, `<img alt="AIMS Cloud">`, `<main>` 랜드마크는 `LoginContainer`가 div라 카드 래퍼에 `<main>` 사용 | — |

## 작은 화면 설계 (spec US4, FR-021~023)

- 카드: `w-full max-w-[580px]`, 좌우 패딩은 `px-6 sm:px-[65px]` 식으로 좁은 폭에서 축소. 컨테이너에 `px-4` 외곽 여백.
- 세로: `LoginContainer`에 `min-h-screen h-auto overflow-y-auto` 오버라이드. 카드 하단 여백 ≥ 저작권 영역(`bottom:40px` + 글자 높이) → `pb-[80px]` 수준으로 겹침 방지.
- 입력·버튼: 컴포넌트 CSS `width:100%` + 버튼 래퍼 → 카드 콘텐츠 폭 추종.
- 검증 지점: 375 / 768 / 1024 / 1920, 창 높이 600.

## Project Structure

### Documentation (this feature)

```text
specs/026-login-page-ui/
├── plan.md              # 이 파일
├── research.md          # Phase 0 — R-1~R-13
├── data-model.md        # Phase 1 — 폼·표시 상태
├── quickstart.md        # Phase 1 — 검증 절차
├── contracts/
│   └── login-ui.md      # UI 계약(요소·상태·접근성·차이 기록)
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks 산출물
```

### Source Code (repository root)

```text
src/
├── pages/auth/LoginPage.tsx                     # 재작성 — LoginContainer + 카드 + 로고·제목·구분선 + <LoginForm/>
├── features/auth/
│   ├── components/LoginForm.tsx                 # 재작성 — 라벨/placeholder/type/크기, aria-invalid, 첫 오류 포커스
│   ├── hooks/useLogin.ts                        # 무수정
│   ├── api/authApi.ts                           # 무수정
│   ├── model/{authStore,returnTo,authErrors}.ts # 무수정
│   └── components/RequireAuth.tsx               # 무수정
├── app/router.tsx                               # 무수정 (/login 이미 AppLayout 밖)
├── shared/assets/icons/logo.svg                 # 무수정 (재사용)
└── index.css                                    # 무수정 (신규 토큰 없음)
```

**Structure Decision**: 기존 배치를 유지한다. 화면 셸·정적 요소는 `pages/auth`, 폼과 상태 표현은 `features/auth/components`, 인증 처리는 `features/auth/hooks`. 새 디렉터리·파일을 만들지 않는다.

## 변경 범위와 검증 방법 (파일 단위)

| 파일 | 변경 | 검증 |
|---|---|---|
| `src/pages/auth/LoginPage.tsx` | Tailwind flex 셸 → `LoginContainer`(배경·오버플로 className, copyright). 카드 안에 로고·`<h1>`·구분선·`<LoginForm/>`. `Navigate` 가드 유지 | quickstart US1-1~4, US4-1~4, 회귀 R-2 |
| `src/features/auth/components/LoginForm.tsx` | 라벨 "아이디"·`Input type="text" autoComplete="username"`·placeholder, 두 입력 `size="large" customSize.height 48`·`aria-invalid`, 첫 오류 필드 focus(ref), 버튼 폭 래퍼. 상태·제출·오류 로직은 기존 유지 | quickstart US2-1~6, US3-1~4 |

공통 게이트: `npm run lint` → `npm run build` → quickstart 전체.

## 회귀 검증 (사용자 요청)

023 quickstart **US1 1~6, US2 1~5**를 그대로 재수행한다(quickstart.md 「회귀」). 특히: `returnTo` 복귀, 외부 URL → `/`, 인증 상태에서 `/login` → `/`, 새로고침 시 로그인 화면 미노출, sessionStorage에 password 키 없음.

## Complexity Tracking

해당 없음 — Constitution Check 위반 없음.
