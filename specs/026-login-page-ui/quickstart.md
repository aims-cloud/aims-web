# Quickstart: 로그인 페이지 UI 검증

**계약**: [contracts/login-ui.md](./contracts/login-ui.md) | **연구**: [research.md](./research.md)

## 전제

- 자동화 테스트 하네스 없음. `npm run dev` + 브라우저 육안·DevTools 확인.
- 백엔드 프록시 설정은 023 quickstart 「사전 준비」와 동일(`.env.local`의 `VITE_DEV_PROXY_TARGET`). 서비스 계정은 브라우저에만 입력하고 어디에도 기록하지 않는다.
- Figma 비트맵 비교용: `get_screenshot(543:78070)` 또는 `get_design_context`의 PNG를 1920 폭으로 옆에 둔다.

## 정적 게이트

```powershell
npm run lint
npm run build
```

## US1 — 화면 구성 (1920 폭)

| # | 조작 | 기대 |
|---|---|---|
| 1-1 | 미인증으로 `/login` 진입 | 요소 6종(로고·제목+구분선·아이디 필드·비밀번호 필드·로그인 버튼·저작권)이 위→아래 같은 순서. 헤더·좌측 메뉴 없음. 하단 링크 3개 **없음** |
| 1-2 | 비트맵과 나란히 비교 | 카드 상단 중앙(컨테이너 `padding-top:140px`), 콘텐츠 폭 ≈450, 저작권 하단 중앙 |
| 1-3 | 문구 대조 | 제목·라벨 2·placeholder 2·버튼·저작권 7개가 계약 §2와 글자 단위 일치 |
| 1-4 | DevTools Computed | 페이지 배경 `#F9F9F9`(gray-10), 버튼 배경 primary, 저작권 색 `#b8b8b8`(컴포넌트). Figma에 없는 요소 0개 |
| 1-5 | 로고 `<img>` | `src`가 기존 `logo.svg`, `alt="AIMS Cloud"`, 표시 크기 ≈123×18 |

## US2 — 입력 상태

| # | 조작 | 기대 |
|---|---|---|
| 2-1 | 아이디 필드 클릭 → 밖 클릭 | 포커스 시 테두리 `#525252`, 벗어나면 기본 `#dedede` |
| 2-2 | 값 입력 | placeholder 사라짐. 비밀번호에 값 입력 시 표시/숨김 토글 나타남, 비우면 사라짐 |
| 2-3 | 두 필드 비운 채 제출 | Network 요청 **0건**. 두 필드 오류 테두리 `#dc4646` + "아이디를 입력해주세요." / "비밀번호를 입력해주세요.". 포커스가 아이디 필드로 이동. `aria-invalid="true"` |
| 2-4 | 아이디만 채우고 제출 | 비밀번호만 오류, 포커스 비밀번호로 이동. 아이디 오류 표현 없음 |
| 2-5 | 둘 다 채우고 제출(DevTools throttling Slow 3G) | 요청 중 두 입력 disabled(배경 `#f9f9f9`), 버튼 `isLoading` + disabled. 버튼 5회 연타 → 요청 **1건** |
| 2-6 | 잘못된 계정 | 401 → 폼 안 `role="alert"`에 서버 문구. 비밀번호 필드 비워짐. disabled 해제. **토스트 없음**. 이동 없음 |
| 2-7 | 백엔드 중단 후 제출 | "서버에 연결할 수 없습니다. 네트워크 상태를 확인해주세요." 표시, 이동 없음 |
| 2-8 | 긴 서버 문구(임의로 DevTools에서 응답 message 길게) | 카드 폭 안에서 줄바꿈, 레이아웃 유지 |

## US3 — 키보드

| # | 조작 | 기대 |
|---|---|---|
| 3-1 | 진입 직후 Tab 반복 | 아이디 → 비밀번호 → (값 있으면 토글) → 로그인 버튼. 각 요소에 포커스 표시 |
| 3-2 | 둘 다 채우고 비밀번호 필드에서 Enter | 제출됨(Network 1건) |
| 3-3 | 비밀번호에 값 입력 → 토글에 Tab → Enter/Space | 마스킹만 전환, **제출되지 않음**(Network 0건) |
| 3-4 | 제출 중 Tab | disabled 요소 건너뜀. Enter 연타 → 요청 1건 |
| 3-5 | 스크린리더(Windows 내레이터 또는 NVDA) | 아이디 필드에서 "아이디, 편집" 낭독. 빈 값 제출 후 "잘못된 항목" 상태 낭독. 서버 실패 문구 자동 낭독 |

## US4 — 작은 화면

| # | 조작 | 기대 |
|---|---|---|
| 4-1 | 폭 1920 | 1-2와 동일 |
| 4-2 | 폭 1024 → 768 | 카드 580 유지, 중앙. 가로 스크롤 없음 |
| 4-3 | 폭 375 | 카드 = 화면 폭 − 32, 좌우 패딩 24, 입력·버튼이 카드 콘텐츠 폭을 채움. 겹침·잘림 없음. 가로 스크롤 없음 |
| 4-4 | 폭 1024, 높이 600 | 세로 스크롤로 저작권까지 도달. 저작권이 카드 위에 겹치지 않음. `document.documentElement.scrollWidth <= innerWidth` |
| 4-5 | 폭 375, 높이 600 | 4-3 + 4-4 동시 충족 |

## 회귀 — 023 승계 동작 (변경 없어야 함)

| # | 조작 | 기대 (023 quickstart 대응) |
|---|---|---|
| R-1 | 미인증으로 `/observability/log` 접근 | `/login?returnTo=%2Fobservability%2Flog` (US1-1) |
| R-2 | 올바른 계정으로 로그인 | `/observability/log`로 이동 (US1-5) |
| R-3 | `returnTo=https://evil.example`, `//evil` | 로그인 후 `/` (US1-5) |
| R-4 | sessionStorage `aims-auth` | `password` 키 없음 (US1-6) |
| R-5 | 인증 상태에서 `/login` 진입 | 즉시 `/`. 새 로그인 화면 미노출 (US2-5) |
| R-6 | 로그인 후 상세 URL 새로고침 | Loading → 동일 화면. 로그인 화면 미노출 (US2-1) |
| R-7 | Network | `/api/v1/auth/login` body `{ email, password }` — 필드 이름 불변. Console에 토큰·비밀번호 출력 없음 |

## 최종 게이트

1. `npm run lint` 0오류, `npm run build` 성공.
2. `git diff --stat` — 변경 파일이 `LoginPage.tsx`·`LoginForm.tsx`(+ specs) 뿐. `router.tsx`·`authApi.ts`·`useLogin.ts`·`authStore.ts`·`index.css` 무변경.
3. `grep -rn "Label" src/features/auth src/pages/auth` → innogrid `Label` import 0건.
4. `grep -rn "chevron\|toast" src/features/auth/components/LoginForm.tsx` → 0건(무관 요소·중복 알림 없음).
5. research R-12 확인 사항 7건이 스크린샷과 함께 정리됨.

## 검증 결과 기록 (2026-09-21, `npm run dev` :5181 + Chrome, 1920×911)

전제: 서비스 계정이 없어 **실제 로그인 성공(R-2·R-6)은 수행하지 못했다.** 로그인 endpoint는 페이지 내 fetch 스텁(1.5s 지연 후 401 `{success:false,message}`)으로 대체해 요청 수·body·실패 표현을 확인했다. 스텁은 실패만 돌려주며 성공을 흉내 내지 않았다. 창 크기 변경이 브라우저 자동화에서 막혀 US4는 같은 출처 `<iframe>`(375/768/1024/1920 × 600/900)으로 뷰포트를 강제해 측정했다.

| # | 결과 | 실측 |
|---|---|---|
| 1-1 | ✅ | 로고·제목+구분선·아이디·비밀번호·버튼·저작권 순서. `<nav>` 없음. 하단 링크 없음 |
| 1-2 | ✅ | 카드 x670 w580 y140 h626(Figma ≈580×660@137). 콘텐츠 폭 450. 저작권 하단 중앙 |
| 1-3 | ✅ | 라벨 "아이디"/"비밀번호", placeholder 2종, 버튼 "로그인", 저작권 문구 일치 |
| 1-4 | ✅ | 저작권 `rgb(184,184,184)`(#b8b8b8 컴포넌트), 페이지 배경 gray-10 |
| 1-5 | ✅ | `logo-gray.svg` 123×18 로드됨. **초안의 `logo.svg`(white)는 흰 카드에서 보이지 않아 교체**(research R-3 정정) |
| 2-1 | ✅ | 기본 `rgb(222,222,222)`(#dedede) → 포커스 시 전환(0.3s) |
| 2-2 | ✅ | 값 입력 시 placeholder 소멸, 비밀번호 토글 노출(`aria-label="Show password"`) |
| 2-3 | ✅ | 빈 제출 요청 **0건**, 두 필드 `aria-invalid="true"`, 오류 테두리·문구 `rgb(220,70,70)`(#dc4646), 포커스 → `login-id` |
| 2-4 | ✅ | 아이디만 채움 → `login-id` invalid false, `login-password` invalid true, 포커스 → 비밀번호 |
| 2-5 | ✅ | pending 중 두 입력·버튼 disabled, `button-loading` 표시, 입력 배경 `rgb(249,249,249)`. 버튼 5회 연타 + Enter + requestSubmit → 요청 **1건** |
| 2-6 | ✅ | 401 → `role="alert"` "이메일 또는 비밀번호가 올바르지 않습니다", 비밀번호 `''`, disabled 해제, 이동 없음. `[role=status]`는 025의 빈 `toast-viewport` OL 1개뿐 — **토스트 메시지 0건** |
| 2-7 | ⚠️ 미수행 | 백엔드 중단 시나리오는 스텁 환경에서 재현하지 않았다. `toUserMessage`의 `status===0` 분기는 023 코드 그대로(무수정) |
| 2-8 | ⚠️ 미수행 | 긴 문구 줄바꿈은 육안 확인하지 않았다. 카드 콘텐츠 폭 450 내 `<p>` 블록이라 줄바꿈된다 |
| 3-1 | ✅ | 실제 Tab 키: `login-id` → `login-password` → `BUTTON:로그인`(비밀번호가 비어 토글 미노출) |
| 3-2 | ✅ | 비밀번호 필드에서 실제 Enter → 요청 1건, body `{email:"tester",password:"secret1"}` |
| 3-3 | ✅ | 토글에 포커스 후 실제 Enter → 요청 **0건**, `type` password→text 전환만 |
| 3-4 | ✅ | 2-5와 동일(pending 중 Enter 무시) |
| 3-5 | ⚠️ 정적 확인 | 스크린리더 낭독은 수행하지 않았다. `label[for]` 2쌍, `aria-invalid`, `role="alert"` DOM 존재 확인 |
| 4-1 | ✅ | 1-2와 동일 |
| 4-2 | ✅ | 768·1024: 카드 580 중앙, 가로 스크롤 없음 |
| 4-3 | ✅ | 375: 카드 x16 w328(=375−32) pl 24, 입력·버튼 폭 280(콘텐츠 폭). 가로 스크롤 없음 |
| 4-4 | ✅ | 1024×600: 문서 scrollHeight 866 > 600, 스크롤 후 저작권 뷰포트 안, 카드와 겹침 없음 |
| 4-5 | ✅ | 375×600 동일. 375×900은 스크롤 없이 전부 표시 |
| R-1 | ✅ | 미인증 `/observability/log` → `/login?returnTo=%2Fobservability%2Flog`, 로그인 폼 표시, `<nav>` 없음 |
| R-2 | ❌ 미수행 | 실제 계정 필요 |
| R-3 | ✅(로직) | `resolveReturnTo`: `https://evil.example`→`/`, `//evil`→`/`, `/login`→`/`, `/observability/log` 유지. `returnTo.ts` 무수정 |
| R-4 | ✅ | sessionStorage에 password 키 없음(023 partialize 무수정) |
| R-5 | ✅ | 인증 상태에서 `/login` → `/`, 로그인 폼 미표시 |
| R-6 | ❌ 미수행 | 실제 계정 필요 |
| R-7 | ✅ | 로그인 요청 body `{ email, password }` 필드 이름 불변. Console 출력 0건(`grep console\.` 0) |

**정적 게이트**: `npm run lint` ✅ · `npm run build` ✅ · innogrid `Label` import 0건 · LoginForm `toast` 0건 · `type="email"` 0건.

**변경 파일**: `src/pages/auth/LoginPage.tsx`, `src/features/auth/components/LoginForm.tsx`, **`src/shared/assets/icons/logo-gray.svg`(신규 — 계획에 없던 파일, research R-3 정정 참조)**. `router.tsx`·`authApi.ts`·`useLogin.ts`·`authStore.ts`·`returnTo.ts`·`RequireAuth.tsx`·`index.css` 무변경.

**구현 중 발견·수정 3건**: ① 로고 fill white → Figma SVG 추가 ② `LoginContainer` 오버라이드에 `!important` 필요(CSS 주입 순서) ③ flex stretch로 카드가 늘어남 → `self-start`. 상세는 research R-3·R-4 정정.
