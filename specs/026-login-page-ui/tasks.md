---

description: "Task list for 026-login-page-ui"
---

# Tasks: 로그인 페이지 UI (Figma 기준 재구현)

**Input**: Design documents from `/specs/026-login-page-ui/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/login-ui.md](./contracts/login-ui.md), [quickstart.md](./quickstart.md)

**Tests**: 자동화 테스트 하네스가 프로젝트에 없다(`package.json` scripts: `dev`/`build`/`lint`/`preview`). 명세도 테스트 코드를 요구하지 않는다. 테스트 작성 작업은 만들지 않고, 검증은 정적 게이트(Phase 8)와 quickstart 브라우저 절차(Phase 3~7 체크포인트, Phase 8)로 한다. 존재하지 않는 npm script를 만들지 않는다.

**보존 원칙**: `specs/023-common-api-auth/tasks.md`의 완료 작업(T001~T023 등)은 그대로 둔다. 이 목록은 023이 만든 `useLogin`·`authApi`·`authStore`·`returnTo`·`RequireAuth`·`router.tsx`를 **한 줄도 수정하지 않는다**. 인증 미연결 상태를 로그인 성공으로 처리하는 작업(가짜 성공·임의 토큰·무조건 이동)은 존재하지 않으며 만들지 않는다(spec FR-015).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일을 건드리고 선행 의존이 없어 병렬 실행 가능
- **[Story]**: 대응 User Story (US1~US4)
- 모든 작업에 파일 경로와 대응 FR / research 항목을 표기한다
- **직접 구성 요소에는 innogrid-ui 대응 컴포넌트 부재 근거(research R-5)를 필수로 붙였다**

## 사용자 요청 항목 ↔ Phase 대응

| 요청 항목 | Phase |
|---|---|
| 기존 인증 및 컴포넌트 재사용 확인 | Phase 1·2 |
| 로그인 레이아웃과 디자인 자산 적용 | Phase 3 (US1) |
| 입력 폼과 상태별 UI | Phase 4 (US2) |
| 기존 로그인 제출 흐름 연결 | Phase 4 (US2) T021~T024 |
| 반응형·키보드 접근성 | Phase 5 (US3)·Phase 6 (US4) |
| 시각 비교 및 인증 회귀 테스트 | Phase 7·8 |

---

## Phase 1: 재사용 확인 — 인증 로직·컴포넌트·자산 (코드 변경 없음)

**Purpose**: 재사용할 것과 바꿀 것의 경계를 코드 착수 전에 고정한다. **이 Phase 통과 전 Phase 3 이후 착수 금지**(Constitution II·III).

- [X] T001 `src/features/auth/hooks/useLogin.ts`를 읽고 `mutate({ email, password })` 시그니처, `onSuccess`의 `setSession → navigate(resolveReturnTo(search))` 흐름을 확인한다. 이 파일을 수정하지 않을 것을 확정한다(spec FR-014)
- [X] T002 [P] `src/features/auth/api/authApi.ts`의 `login(email, password)`가 `POST /api/v1/auth/login` body `{ email, password }`를 보내고 validate까지 수행함을 확인한다. Q1로 라벨이 "아이디"가 되어도 **인자 이름과 body 필드는 `email` 그대로**임을 기록한다(data-model.md 6)
- [X] T003 [P] `src/features/auth/model/returnTo.ts`·`src/features/auth/components/RequireAuth.tsx`·`src/app/router.tsx`에서 `/login`이 `RequireAuth` 바깥에 있고 `LoginPage`가 `authenticated`면 `DEFAULT_PATH`로 `Navigate`함을 확인한다. 세 파일 모두 수정 대상이 아님을 확정한다(spec FR-001·FR-016)
- [X] T004 [P] `src/shared/notification/mutationToast.ts`에서 토스트가 `meta.toast` opt-in이고 `useLogin`에 `meta`가 없음을 확인한다 → 로그인 실패 알림은 폼 안 `role="alert"` 한 곳뿐이다(research R-10)
- [X] T005 [P] `node_modules/@innogrid/ui/dist/components/layout/loginContainer/LoginContainer.d.ts`(props `children`·`className?`·`copyright?`)와 `dist/assets/LoginContainer.css`(`padding-top:140px; height:100vh; overflow:hidden; copyright bottom:40px #b8b8b8`)를 확인하고, `main.d.ts → exports/layout → components/layout/index`로 export됨을 확인한다(research R-4)
- [X] T006 [P] `node_modules/@innogrid/ui/dist/components/input/Input.d.ts`·`password/Password.d.ts`·`button/Button.d.ts`에서 다음을 확인한다 — `Input.type` union에 `'text'` 포함, `Input`/`Password`에 `customSize{width,height}`·`errMessage`·rest props 전달(`className`·`style` 제외), `Button`에 `customSize`·`className`·`style` **없음**(research R-6·R-7)
- [X] T007 [P] `src/shared/assets/icons/logo.svg`(viewBox 122.217×18.1526)가 Figma 로고 인스턴스(122.206×18.14)와 동일 자산임을 확인하고 재사용을 확정한다. 새 자산을 만들지 않는다(spec FR-005, research R-3)
- [X] T008 [P] `src/index.css`에 `--color-gray-10`(#f9f9f9), `--color-gray-50`(#e8e8e8), `--color-gray-900`(#1a1a1a), `--color-brand`가 이미 있음을 확인한다. **신규 토큰을 추가하지 않는다**(spec FR-004). Pretendard 미포함 보류(주석 T006)도 그대로 둔다(research R-11)
- [X] T009 [P] `src/shared/components/ContentCard.tsx`가 제목 헤더 바(h-11 + border-b) 구조라 Figma 로그인 카드(헤더 없음, 상단 여백·로고·제목이 콘텐츠 안)와 다름을 확인하고 재사용을 기각한다. innogrid 46종 목록에 Card가 없음을 `list_components` 결과로 확인한다(research R-5) — **직접 구성 근거**

**Checkpoint**: 수정 대상은 `src/pages/auth/LoginPage.tsx`와 `src/features/auth/components/LoginForm.tsx` 2개로 고정됐다. 재사용 목록과 부재 근거가 확정됐다.

---

## Phase 2: 기준 화면 기록 (코드 변경 없음)

**Purpose**: 비교 기준을 먼저 확보한다. Figma가 비트맵이라(research R-1) 픽셀 판독표가 유일한 치수 근거다.

- [X] T010 (재작성 전 화면은 세션 초반 스크린샷과 git HEAD의 `LoginPage.tsx`로 대체 — HMR이 스크린샷 전에 새 코드를 반영했다) 현재 `/login` 화면을 1920 폭에서 스크린샷으로 남긴다(`specs/026-login-page-ui/` 하위 또는 스크래치, 커밋 여부는 사용자 판단). 재작성 전후 비교용
- [X] T011 [P] research.md R-2 픽셀 판독표(카드 ≈580×660, 콘텐츠 폭 ≈450, 상단 여백 ≈160, 입력 ≈48h, 버튼 ≈56h, 저작권 하단)를 quickstart US1 검증의 기준값으로 사용할 것을 확정한다. 근사값을 토큰으로 승격하지 않는다(spec FR-004)

**Checkpoint**: 전·후 비교 기준 확보.

---

## Phase 3: 로그인 레이아웃과 디자인 자산 (US1 — P1) 🎯 MVP

**Goal**: 미인증 사용자가 `/login`에서 Figma 구성(로고·제목+구분선·두 필드·버튼·저작권)을 같은 순서·배치로 보고, 헤더·좌측 메뉴는 보이지 않는다. 하단 링크 3개는 표시하지 않는다(Q2).

**Independent Test**: `/login` 진입 → quickstart US1 1-1~1-5. 폼 동작은 기존 `LoginForm` 그대로여도 이 Phase만으로 "디자인이 반영된 로그인 화면"이 성립한다.

- [X] T012 [US1] `src/pages/auth/LoginPage.tsx`에서 Tailwind flex 셸(`flex min-h-screen items-center justify-center bg-neutral-100`)을 `@innogrid/ui`의 `LoginContainer`로 교체한다. `copyright="2026 Innogrid. All rights reserved copyright."`를 전달한다(spec FR-006, MCP `LAY-LAYOUT-LOGIN`, research R-4)
- [X] T013 [US1] `src/pages/auth/LoginPage.tsx`의 `LoginContainer`에 `className="bg-gray-10 min-h-screen h-auto overflow-y-auto px-4"`를 준다 — 배경은 셸이 지정하지 않고, `h-auto overflow-y-auto`는 컴포넌트 CSS `height:100vh; overflow:hidden`이 작은 화면을 잘라내는 문제를 푸는 오버라이드다(spec FR-022, research R-4 제약 1). 오버라이드 이유를 주석으로 남긴다
- [X] T014 [US1] `src/pages/auth/LoginPage.tsx`에 카드를 직접 구성한다 — `<main className="w-full max-w-[580px] rounded-md bg-white px-6 pt-[160px] pb-[80px] sm:px-[65px]">`. 그림자 없음. **직접 구성 근거: innogrid 46종에 Card 없음, `ContentCard`는 헤더 바 구조로 불일치(research R-5, T009)**. 근거를 JSDoc에 기록한다(spec FR-008)
- [X] T015 [US1] `src/pages/auth/LoginPage.tsx` 카드 상단 여백 안에 `<img src={logo} alt="AIMS Cloud" className="h-[18px] w-[123px]">`를 둔다(Header와 동일 크기). 위치는 research R-3 좌표 추론(디자이너 확인 사항 R-12-3)임을 주석에 남긴다(spec FR-005)
- [X] T016 [US1] `src/pages/auth/LoginPage.tsx`에 제목 `<h1>로그인</h1>`(굵게, `text-gray-900`)과 그 아래 구분선(`border-b border-gray-50`)을 둔다. 기존 `<h1 className="text-lg font-semibold">`·중앙 정렬 로고 블록은 제거한다(contracts/login-ui.md 1)
- [X] T017 [US1] `src/pages/auth/LoginPage.tsx`의 `authenticated → <Navigate to={DEFAULT_PATH} replace />` 가드를 **그대로 유지**하고, 가드가 `LoginContainer` 렌더보다 먼저 평가되어 새 화면이 한 프레임도 보이지 않음을 확인한다(spec FR-016, Edge Case)
- [X] T018 [US1] `src/pages/auth/LoginPage.tsx` JSDoc을 갱신한다 — "Figma 정의가 없어 최소 카드" 문구를 "Figma 543:78095(비트맵) 기준, `LoginContainer` 사용, 카드 직접 구성 근거 R-5, 하단 링크 미표시 Q2"로 교체한다. 023 research R-6의 "센터 레이아웃 컴포넌트 없음" 판단이 정정됐음을 명시한다

**Checkpoint**: quickstart US1 1-1~1-5. 헤더·메뉴 없음, 요소 6종 순서 일치, 하단 링크 없음, 저작권 하단, 로고가 기존 자산.

---

## Phase 4: 입력 폼·상태별 UI·제출 흐름 연결 (US2 — P1)

**Goal**: 입력 상태 5종(기본·포커스·값 입력됨·오류·비활성)이 구분되고, 제출 중 중복이 막히며, 실패 문구가 폼 안에 한 곳만 표시된다. 제출은 기존 `useLogin`에 그대로 연결된다.

**Independent Test**: quickstart US2 2-1~2-8. Phase 3과 독립 — 기존 셸에서도 폼만 바꿔 검증 가능하다.

### 문구·타입·크기 (Q1 반영)

- [X] T019 [US2] `src/features/auth/components/LoginForm.tsx`에서 첫 필드의 라벨을 "이메일" → **"아이디"**, `htmlFor`/`id`를 `login-email` → `login-id`, state 이름 `email` → `id`로 바꾼다. placeholder를 "아이디를 입력해주세요."로 바꾼다(spec FR-003, Clarification Q1)
- [X] T020 [US2] `src/features/auth/components/LoginForm.tsx`의 `Input`을 `type="text" name="username" autoComplete="username"`으로 바꾼다 — 이메일 형식 검사 제거(Q1). 빈 값 검사 문구는 "아이디를 입력해주세요."로 바꾼다(spec FR-010)
- [X] T021 [US2] `src/features/auth/components/LoginForm.tsx`의 `Input`·`Password`에 `size="large" customSize={{ height: 48 }}`를 준다 — MCP `INP-LAYOUT-CUSTOM-SIZE`/`PWD-LAYOUT-CUSTOM-SIZE` 정식 API(research R-6·R-7). 비트맵 ≈48h 근사이며 프리셋에 없는 값임을 주석에 남긴다(디자이너 확인 R-12-4)
- [X] T022 [US2] `src/features/auth/components/LoginForm.tsx`의 `Password`는 `placeholder`를 전달하지 않는다 — 컴포넌트 기본값 "비밀번호를 입력해주세요."가 Figma와 동일하다(MCP Password props 기본값). `visible`도 전달하지 않는다 — 토글은 값이 있을 때만 나타나 비트맵 초기 상태와 일치(`PWD-LAYOUT-TOGGLE`, spec Edge Case)

### 기존 제출 흐름 연결 (변경 없음 확인 + 인자 매핑)

- [X] T023 [US2] `src/features/auth/components/LoginForm.tsx`의 제출 핸들러가 `loginMutation.mutate({ email: id.trim(), password }, { onError: () => setPassword('') })`를 호출하도록 인자 매핑만 바꾼다. **`useLogin`·`authApi`는 수정하지 않는다**. `if (loginMutation.isPending) return` 가드, `noValidate`, `event.preventDefault()`는 그대로 둔다(spec FR-011·FR-014, research R-9)
- [X] T024 [US2] `src/features/auth/components/LoginForm.tsx`에서 `Button`이 `type="submit" size="large" color="primary" isLoading={isPending} disabled={isPending}`이고 두 입력이 `disabled={isPending}`인지 확인한다(기존 유지). `color="primary"`는 기본값이지만 명시한다(contracts 3)
- [X] T025 [US2] `src/features/auth/components/LoginForm.tsx`의 서버 실패 `<p role="alert" className="text-xs font-medium text-red-500">{serverMessage}</p>`와 `toUserMessage(ApiError)` 분기(status 0 → 네트워크 문구)를 **그대로 유지**한다. 토스트·배너를 추가하지 않는다(spec FR-007·FR-012·FR-013, research R-10)

### 버튼 폭 (컴포넌트 제약)

- [X] T026 [US2] `src/features/auth/components/LoginForm.tsx`에서 `Button`을 `<div className="flex [&>button]:flex-1">`로 감싸 카드 콘텐츠 폭을 채운다. `Button`은 `className`·`style`·`customSize`를 받지 않으므로 래퍼가 유일한 수단이다. **높이는 large(36px) 그대로** — 56px 강제는 컴포넌트 디자인 변형이라 하지 않는다. 차이와 이유를 주석에 남긴다(research R-7, R-13)

### 상태 표현 확인

- [X] T027 [US2] `src/features/auth/components/LoginForm.tsx`에서 오류 상태가 `errMessage` prop으로만 표현되는지(별도 색·테두리 클래스 추가 없음), 채워진 필드의 오류가 다음 제출에서 `undefined`로 돌아가는지 확인한다(data-model.md 2, MCP `INP-FEEDBACK-ERROR`)
- [X] T028 [US2] `src/features/auth/components/LoginForm.tsx` 상단 JSDoc을 갱신한다 — "이메일" 언급 제거, Q1(라벨 아이디·형식 검사 없음·email 필드 전송), Q2(링크 없음), 컴포넌트 제약(버튼 높이·aria-describedby 불가)을 기록한다

**Checkpoint**: quickstart US2 2-1~2-8. 빈 제출 요청 0건, 연타 요청 1건, 실패 시 alert 1곳 + 비밀번호 비움 + 토스트 없음, Network body `{ email, password }` 불변.

---

## Phase 5: 키보드 접근성 (US3 — P2)

**Goal**: Tab·Enter만으로 로그인 가능. 라벨·오류·포커스가 보조 기술에 전달된다.

**Independent Test**: quickstart US3 3-1~3-5.

- [X] T029 [US3] `src/features/auth/components/LoginForm.tsx`의 `Input`·`Password`에 `aria-invalid={Boolean(idError)}` / `aria-invalid={Boolean(passwordError)}`를 전달한다 — 컴포넌트가 자동으로 붙이지 않음을 번들 실측으로 확인했다(research R-8, MCP `INP-SYS-NATIVE` 예시)
- [X] T030 [US3] `src/features/auth/components/LoginForm.tsx`에 `useRef<HTMLInputElement>` 2개를 두고 `Input`·`Password`의 `ref`에 연결한다(MCP `INP-SYS-REF`/`PWD-SYS-REF`, d.ts `ForwardRefExoticComponent`). 빈 값 제출 시 `idError`가 있으면 아이디, 아니면 비밀번호 필드에 `focus()`한다(spec FR-019, research R-8-2)
- [X] T031 [US3] `src/features/auth/components/LoginForm.tsx`에서 `aria-describedby`를 **연결하지 않음**을 주석으로 명시한다 — `Input`/`Password`가 errMessage 요소의 id를 노출하지 않아 불가(research R-8-4). 문구를 직접 렌더하는 대안은 이중 표시라 기각
- [X] T032 [US3] `src/features/auth/components/LoginForm.tsx`·`src/pages/auth/LoginPage.tsx`에서 `tabIndex`를 어디에도 주지 않았는지 확인한다. DOM 순서가 아이디 → 비밀번호 → (토글) → 버튼이면 Tab 순서가 시각 순서와 같다(spec FR-017)
- [X] T033 [US3] `Password` 토글이 `type="button"`임을 번들(`dist/PasswordHelperText-*.js`)에서 재확인하고, quickstart 3-3에서 토글 Enter/Space가 submit을 유발하지 않음을 검증 항목으로 확정한다(research R-6). 코드 변경 없음
- [X] T034 [US3] `src/pages/auth/LoginPage.tsx`의 카드가 `<main>`, 제목이 `<h1>`, 로고 `alt="AIMS Cloud"`인지 확인한다(contracts 5 랜드마크). `LoginContainer`가 `div`를 렌더하므로 `<main>`은 카드에 둔다

**Checkpoint**: quickstart US3 3-1~3-5. Tab 순서 일치, 비밀번호 Enter 제출, 토글 Enter 비제출, 제출 중 disabled 건너뜀, 빈 제출 시 첫 오류 필드 포커스 + `aria-invalid="true"`.

---

## Phase 6: 작은 화면 (US4 — P2)

**Goal**: 375~1920 폭·낮은 높이에서 가로 스크롤 없음, 겹침·잘림 없음, 모든 요소 도달 가능.

**Independent Test**: quickstart US4 4-1~4-5.

- [X] T035 [US4] `src/pages/auth/LoginPage.tsx` 카드의 좌우 패딩이 `px-6 sm:px-[65px]`(640 미만 24px, 이상 65px)이고 컨테이너에 `px-4` 외곽 여백이 있는지 확인한다(T013·T014에서 부여). 375 폭에서 카드 = 화면 − 32(spec FR-021, contracts 6)
- [X] T036 [US4] `src/pages/auth/LoginPage.tsx` 카드 하단 여백 `pb-[80px]`이 `LoginContainer` copyright(`bottom:40px` + 글자 높이)와 겹치지 않는지 창 높이 600에서 확인한다. 겹치면 여백을 늘리고 값을 research R-4에 기록한다(spec FR-022)
- [X] T037 [US4] `src/features/auth/components/LoginForm.tsx`의 입력·버튼이 어떤 폭에서도 카드 콘텐츠 폭을 채우는지 확인한다 — 입력은 컴포넌트 CSS `[data-size]{width:100%}`, 버튼은 T026 래퍼(spec FR-023). 코드 변경 없으면 확인만
- [X] T038 [US4] `src/pages/auth/LoginPage.tsx` 화면을 폭 375·768·1024·1920 × 높이 600·900에서 `document.documentElement.scrollWidth <= window.innerWidth`가 참인지 DevTools로 확인한다. 가로 스크롤이 생기면 원인 요소를 찾아 고친다

**Checkpoint**: quickstart US4 4-1~4-5.

---

## Phase 7: 시각 비교 (Figma ↔ 실행 화면)

**Purpose**: Figma 비트맵과 1920 폭 실행 화면을 나란히 대조하고, 차이를 research R-13 표와 대조해 **의도된 차이만** 남았는지 확인한다.

- [X] T039 `npm run dev` 1920 폭에서 `/login` 스크린샷을 찍어 Figma `543:78070` PNG와 나란히 둔다. 요소 6종 순서·배치, 카드 상단 위치(≈137), 콘텐츠 폭(≈450), 저작권 위치를 대조한다(quickstart US1 1-2)
- [X] T040 [P] 대조에서 발견된 차이를 전부 나열하고 `specs/026-login-page-ui/research.md` R-13 표(라벨/검증·링크 미표시·버튼 36px·토글 노출·서체 폴백·세로 스크롤·상태 표현)에 있는지 확인한다. **표에 없는 차이**는 코드 수정 또는 R-13 추가(이유 포함) 중 하나로 처리한다
- [X] T041 [P] T010의 재작성 전 스크린샷과 비교해 사라진 요소(이메일 라벨, 중앙 정렬 로고 블록, `bg-neutral-100` 배경)와 추가된 요소가 계약대로인지 확인한다
- [X] T042 `specs/026-login-page-ui/research.md` R-12 디자이너 확인 사항 7건(벡터 원본·버튼 높이·로고 위치·입력 48px·카드 그림자·배경색·링크 목적지)을 실행 화면 스크린샷과 함께 정리한다

**Checkpoint**: 차이 목록 = R-13 표. 미기록 차이 0건.

---

## Phase 8: 정적 게이트·인증 회귀·최종 검증

**Purpose**: 화면 교체가 023 인증 동작을 바꾸지 않았음을 증명한다.

- [X] T043 저장소 루트에서 `npm run lint`를 실행해 통과시킨다
- [X] T044 저장소 루트에서 `npm run build`(= `tsc -b && vite build`)를 실행해 통과시킨다
- [X] T045 `git diff --stat`으로 변경 파일이 `src/pages/auth/LoginPage.tsx`·`src/features/auth/components/LoginForm.tsx`(+ `specs/026-login-page-ui/**`)뿐인지 확인한다. `router.tsx`·`authApi.ts`·`useLogin.ts`·`authStore.ts`·`returnTo.ts`·`RequireAuth.tsx`·`index.css` 변경 0건(quickstart 최종 게이트 2)
- [X] T046 [P] `grep -rn "Label" src/features/auth src/pages/auth` → innogrid `Label` import 0건(MCP 미문서 컴포넌트 미사용, research R-6). `grep -rn "toast" src/features/auth/components/LoginForm.tsx` → 0건(quickstart 최종 게이트 3·4)
- [X] T047 (R-1·R-3·R-4·R-5·R-7 통과. **R-2·R-6은 실제 계정이 없어 미수행** — quickstart 기록 참조) 인증 회귀 `specs/026-login-page-ui/quickstart.md` R-1~R-7을 순서대로 수행한다 — 미인증 `/observability/log` → `/login?returnTo=…`, 올바른 계정 → 복귀, `returnTo=https://evil.example`·`//evil` → `/`, sessionStorage에 password 키 없음, 인증 상태 `/login` → `/`, 새로고침 시 로그인 화면 미노출, Network body `{ email, password }` 불변. **계정은 브라우저에만 입력하고 기록하지 않는다**
- [X] T048 [P] Console에 토큰·비밀번호·body가 출력되지 않음을 확인한다(023 quickstart 전제). `grep -rn "console\." src/features/auth src/pages/auth` → 0건
- [X] T049 `specs/026-login-page-ui/quickstart.md` 「검증 결과 기록」에 US1~US4·회귀 결과와 실측값(Computed 색·높이·스크롤 폭)을 기록한다. 정적 확인에 그친 항목(예: 스크린리더 낭독)은 그렇게 표시한다

**Checkpoint**: lint·build 통과, 변경 파일 2개, 회귀 R-1~R-7 통과, 결과 기록 완료.

---

## Dependencies

```text
Phase 1 (재사용 확인)  ──┐
Phase 2 (기준 화면)    ──┴─→ 게이트: 통과 전 구현 금지
                              ↓
Phase 3 (US1, LoginPage.tsx) ────┐
Phase 4 (US2, LoginForm.tsx) ────┤  서로 다른 파일 → 병렬 가능
                                 ↓
Phase 5 (US3) — LoginForm.tsx(T029~T031) + LoginPage.tsx(T034) → Phase 3·4 뒤
Phase 6 (US4) — 양쪽 확인 → Phase 3·4 뒤, Phase 5와 병렬 가능
                                 ↓
Phase 7 (시각 비교) → Phase 3~6 뒤
Phase 8 (게이트·회귀) → Phase 7 뒤
```

**파일 단위 충돌**: Phase 3은 `LoginPage.tsx`만, Phase 4는 `LoginForm.tsx`만 고친다 → **병렬**. Phase 5는 두 파일 모두 건드리므로 3·4 완료 후. Phase 6은 확인 위주로 5와 병렬.

**Story 독립성**: US1(레이아웃)과 US2(폼)는 파일이 갈려 독립 구현·검증 가능. US3·US4는 US1·US2 산출물 위에서 검증하는 성격이라 뒤에 온다.

## Parallel Execution

```text
# Phase 1 — 전부 병렬 (읽기 전용)
T001 → 이후 T002~T009 동시

# Phase 3 ∥ Phase 4 — 파일이 갈림
흐름 A (LoginPage.tsx):  T012 → T013 → T014 → T015 → T016 → T017 → T018
흐름 B (LoginForm.tsx):  T019 → T020 → T021 → T022 → T023 → T024 → T025 → T026 → T027 → T028

# Phase 5 ∥ Phase 6 — 합류 후
흐름 C (LoginForm.tsx): T029 → T030 → T031 → T032 → T033
흐름 D (LoginPage.tsx): T034 → T035 → T036
합류: T037 → T038

# Phase 7
T039 → 이후 T040, T041 동시 → T042

# Phase 8
T043 → T044 → T045 → 이후 T046, T048 동시 → T047 → T049
```

## Implementation Strategy

### MVP (Phase 1~3)

Phase 3까지만 해도 "Figma 구성이 반영된 로그인 화면"이 성립한다. 기존 `LoginForm`은 라벨이 "이메일"인 채로 동작하므로 로그인 자체는 이미 된다. quickstart US1 1-1·1-2·1-5로 확인.

### Incremental Delivery

1. Phase 1~2 → 재사용 경계·기준 화면 고정(코드 0줄)
2. Phase 3 → 셸·카드·로고·제목·저작권. **여기서 멈춰도 배포 가능**
3. Phase 4 → 라벨 "아이디"·형식 검사 제거·크기·버튼 폭. 제출 흐름은 인자 매핑만 변경
4. Phase 5~6 → 접근성 보강·반응형 확인
5. Phase 7~8 → 시각 대조·회귀

### Notes

- **인증 로직 무수정**: `useLogin`·`authApi`·`authStore`·`returnTo`·`RequireAuth`·`router.tsx`를 고치는 작업은 이 목록에 없다. 있으면 범위 이탈이다(spec FR-014).
- **가짜 성공 없음**: API 미연결·실패를 성공으로 바꾸거나 임의 토큰을 넣거나 무조건 `/`로 보내는 작업은 없다(spec FR-015). 검증 시 필요한 계정은 브라우저에만 입력한다.
- **직접 구성 1건과 근거**: 카드 컨테이너(T014) → research R-5 + T009. 이 연결이 끊기면 Constitution I 위반이다.
- **컴포넌트 제약 3건**은 코드 주석과 R-13에 이유가 남아야 한다 — 버튼 높이 36px(T026), `aria-describedby` 불가(T031), `LoginContainer` overflow 오버라이드(T013).
- **Q1·Q2는 구현 중 임의로 바꾸지 않는다.** 라벨 "아이디"·형식 검사 없음·링크 미표시.
- 023 `tasks.md`의 완료 항목(`[X]`)은 건드리지 않는다. 이 기능은 023의 T019·T020 산출물을 재작성하되 023 문서는 수정하지 않고, 정정 사항(R-6 판단)은 026 research R-4에만 기록한다.
