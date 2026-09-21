# Phase 0 Research: 로그인 페이지 UI (Figma 기준 재구현)

**Date**: 2026-09-21 | **Spec**: [spec.md](./spec.md)

모든 항목은 실제 조회 결과다. Figma MCP(`get_design_context`·`get_metadata`·`get_screenshot`·`search_design_system`), innogrid-ui MCP(`list_components`·`get_component_props`·`get_component_spec`·`get_component_examples`·`search_docs`, 스냅샷 2026-08-27), 설치본 `@innogrid/ui@0.0.54`의 `.d.ts`·CSS·번들, 기존 코드(`specs/023`, `src/features/auth`, `src/pages/auth`).

## R-1. Figma 노드 구성 — 화면은 비트맵이다

`543:78095`(Section 10)의 자식은 3개다.

| 노드 | 종류 | 크기 | 내용 |
|---|---|---|---|
| `543:78070` "image 3" | rounded-rectangle에 **PNG fill** | 1910×902 | 로그인 화면 전체. `get_design_context`가 `<img src=…png>` 한 줄만 반환 |
| `543:78082` "솔루션 로고" | 인스턴스(SVG) | 179×75 프레임 안에 글리프 122.206×18.14 | AIMS Cloud 워드마크 |
| `543:78072` "페이지" | 프레임 | 1920×100 | `Primitive/Blue/500 #0066FF` 바 + "로그인" 40px Inter — 디자인 문서의 제목 표기. UI 아님 |

`search_design_system("로그인 login page form")` → 로그인 관련 컴포넌트·변수·스타일 0건. 벡터 원본 프레임은 이 파일에서 찾지 못했다.

**결정**: 구현 기준은 (a) 비트맵 픽셀 판독 근사값, (b) 디자인 시스템 기본값, (c) 기존 프로젝트 토큰의 순서로 잡는다. 근사값을 새 토큰으로 승격하지 않는다(spec FR-004). 벡터 원본 요청은 디자이너 확인 사항으로 남긴다.

## R-2. 비트맵 픽셀 판독 (1910×902, 1920 캔버스 기준 근사)

| 요소 | 위치·크기(근사) | 관찰 |
|---|---|---|
| 페이지 배경 | 전체 | 매우 연한 회색. 프로젝트 토큰 후보 `--color-gray-10 #F9F9F9` |
| 카드 | x 664–1243 (≈580w), y 137–797 (≈660h) | 흰 배경, 약한 라운드, 그림자 없음 또는 매우 약함 |
| 카드 콘텐츠 폭 | x 729–1179 (≈450w) | 좌우 패딩 ≈65 |
| 카드 상단 여백 | y 137–300 (≈160h) | 비어 있음 — 섹션 좌표상 로고 인스턴스(828,295 → 이미지 기준 728,195)가 이 영역에 놓임 |
| 제목 "로그인" | y ≈318 | 굵게, 진한 회색(`--color-gray-900` 계열) |
| 구분선 | y ≈354 | 1px, 연한 회색(`--color-gray-50` 계열) |
| 라벨 "아이디" / 입력 | y ≈404 / 426–474 (≈48h) | 입력 테두리 연한 회색, placeholder 연회색 |
| 라벨 "비밀번호" / 입력 | y ≈503 / 525–573 (≈48h) | 표시/숨김 토글 아이콘 **보이지 않음** |
| 버튼 "로그인" | y 593–649 (≈56h), 폭 450 | 강조 파랑 배경, 흰 글자 |
| 하단 링크 3개 | y ≈682 | **표시 안 함**(spec Q2) |
| 저작권 | y ≈857, 화면 하단 중앙 | 연회색 "2026 Innogrid. All rights reserved copyright." |

## R-3. 로고 — 기존 자산과 동일

Figma 로고 글리프 122.206×18.14 / 기존 `src/shared/assets/icons/logo.svg` viewBox 122.217×18.1526. 같은 자산이다. Header도 이 파일을 `h-[18px] w-[123px]`로 쓴다.

**결정(초안)**: `logo.svg` 재사용. 새 자산·다운로드 없음(spec FR-005). 카드 상단 여백 안, 제목 위, 콘텐츠 좌측 정렬 위치는 R-2의 좌표 추론이며 디자이너 확인 사항.

**정정(구현 중 실측, 2026-09-21)**: 글리프·viewBox·path 9개는 동일하지만 **fill이 다르다** — 기존 `logo.svg`는 `fill="white"`(GNB 다크 배경용), Figma 로그인 로고 인스턴스(543:78082)가 내보낸 SVG는 `fill="#A9A9A9"`. 흰 카드 위에서 흰 로고는 보이지 않았다(실행 화면 확인). 조치: Figma가 내보낸 SVG를 **그대로** `src/shared/assets/icons/logo-gray.svg`로 추가하고 로그인 화면은 이 파일을 쓴다. `diff`로 fill 외 모든 바이트가 `logo.svg`와 같음을 확인했다. 손으로 그리거나 색을 발명하지 않았으므로 FR-005의 취지("새 로고를 만들지 않는다")는 지키되, "기존 자산 1개만 사용"이라는 초안 가정은 틀렸음을 기록한다. `#A9A9A9`는 토큰으로 승격하지 않는다(자산 내부 값).

## R-4. 로그인 레이아웃 — `LoginContainer` 사용 (023 R-6 정정)

| 확인 | 결과 |
|---|---|
| MCP | Layout / `LAY-LAYOUT-LOGIN` — "뷰포트 전체(100vh), children 상단 중앙 배치, copyright 하단 절대 위치 슬롯". 예시 `<LoginContainer copyright="© 2026 Innogrid">` |
| 설치본 | `dist/components/layout/loginContainer/LoginContainer.d.ts` → `components/layout/index.d.ts` → `exports/layout.d.ts` → `main.d.ts`. Props `{ children, className?, copyright? }` |
| CSS 실측 | `._container{display:flex;justify-content:center;padding-top:140px;position:relative;width:100%;height:100vh;overflow:hidden;box-sizing:border-box}` `._copyright{position:absolute;bottom:40px;color:#b8b8b8}` |
| 번들 실측 | `<div class={container + className}>{children}<div class=copyright>{copyright}</div></div>` — `className`이 컨테이너에 병합됨 |

**결정: 사용한다.** 023 research R-6의 "innogrid에 카드/센터 레이아웃 컴포넌트 없음"은 설치본 0.0.26 시점 판단이며 0.0.54에서 틀렸다. 이 문서로 정정한다.

**제약 1건 — 작은 화면(US4)**: `height:100vh; overflow:hidden`은 창 높이가 카드+저작권보다 낮을 때 콘텐츠를 **잘라낸다**(spec FR-022 위반). `className`이 컨테이너에 병합되므로 Tailwind로 `min-h-screen h-auto overflow-y-auto`를 덧입혀 세로 스크롤을 허용한다. `copyright`가 `position:absolute; bottom:40px`라 스크롤 시 카드와 겹칠 수 있다 → 카드 아래 여백을 저작권 높이 이상(`pb-[80px]` 수준) 확보한다. 이 두 오버라이드는 컴포넌트 시각 규격을 바꾸지 않고 오버플로 동작만 바꾼다. quickstart US4-3에서 검증한다.

**제약 2건 — 상단 여백**: `padding-top:140px` 고정. 비트맵의 카드 상단 y≈137과 사실상 일치한다. 그대로 쓴다.

**구현 중 실측 정정 2건 (2026-09-21)**:
- **`!important`가 필요하다.** `className="h-auto min-h-screen overflow-y-auto"`를 줘도 computed는 `height:911px(=100vh)`, `overflow-y:hidden`이었다 — 컴포넌트 CSS 모듈이 Tailwind 유틸리티보다 뒤에 주입되어 같은 specificity에서 이긴다. `!h-auto !min-h-screen !overflow-y-auto`로 바꾼 뒤 `height:955px`, `overflow-y:auto`로 확인. 오버라이드는 이 두 속성에 한정한다.
- **`align-items` 기본값(stretch)이 카드를 늘린다.** 컨테이너가 flex 행이라 카드 `<main>`이 컨테이너 높이(771px)까지 늘어나 copyright와 겹쳤다. 카드에 `self-start`를 주어 콘텐츠 높이(626px, Figma ≈660)로 고정했다.
- 컨테이너에 `pb-[100px]`을 두어 copyright(`bottom:40px`)가 카드 아래 공간에 놓이게 했다. 오류 문구로 카드가 716px까지 늘어난 상태에서도 카드 하단 856 < copyright 상단 892로 겹침 없음.

## R-5. 카드 컨테이너 — 대응 컴포넌트 없음, 직접 구성

- MCP 46종 목록에 Card 없음. `search_docs("card")` 상당 항목 없음.
- 기존 `src/shared/components/ContentCard.tsx`는 **제목 헤더 바(h-11, border-b)** 를 가진 콘텐츠 카드다. Figma 로그인 카드는 헤더 바가 없고 상단 여백·로고·제목·구분선이 콘텐츠 안에 있어 구조가 다르다. 재사용 시 헤더 바를 숨기는 prop 추가가 필요해 공용 컴포넌트를 로그인 전용으로 변형하게 된다 → **기각**.
- **결정**: `LoginPage` 안에서 Tailwind 구조 클래스로 카드를 구성한다(흰 배경 `bg-white`, 라운드, 최대 폭, 패딩). 구조 레이아웃은 Constitution I 허용 범위. 부재 근거는 이 항목(spec FR-008, SC-008).

## R-6. 입력·비밀번호·버튼 — MCP + 설치본 교차 검증

| 컴포넌트 | MCP 근거 | 설치본 d.ts | 사용 props | 비고 |
|---|---|---|---|---|
| `Input` | `INP-LAYOUT-WRAPPER/SIZE/CUSTOM-SIZE`, `INP-FEEDBACK-ERROR/DISABLED/FOCUS`, `INP-SYS-NATIVE` | `type: 'email'|'number'|'password'|'text'|…`, `size`, `customSize{width,height}`, `errMessage`, `variant 'err'`, `disabled`, rest → 네이티브 input (`className`·`style` 제외) | `type="text"`, `size="large"`, `customSize={{height:48}}`, `id`, `name`, `autoComplete="username"`, `placeholder`, `value/onChange`, `errMessage`, `disabled`, `aria-invalid` | Q1 결정으로 `type="email"` → `"text"`. CSS: `[data-size]{width:100%}` — 부모 폭을 채움(spec FR-023) |
| `Password` | `PWD-LAYOUT-TOGGLE`, `PWD-INTERACTION-TOGGLE/VISIBLE`, `PWD-FEEDBACK-*`, `PWD-SYS-NATIVE` | `visible?`, `autoComplete 'current-password'|'new-password'`(기본 current), `size`, `customSize`, `errMessage`, rest → input | `size="large"`, `customSize={{height:48}}`, `id`, `name`, `placeholder`(기본값이 Figma 문구와 동일), `value/onChange`, `errMessage`, `disabled`, `aria-invalid` | 토글 버튼 번들 실측: `type:"button"`, `aria-label`, `aria-controls`, `aria-hidden` 아이콘 → **submit을 유발하지 않는다**. 값이 비어 있으면 토글이 보이지 않아(`PWD-LAYOUT-TOGGLE`) 비트맵의 "토글 없음" 초기 표현과 일치. `visible` 고정하지 않음(spec Edge Case) |
| `Button` | `BTN-INTERACTION-CLICK`(`<form onSubmit>` + `type="submit"` 예시), `BTN-FEEDBACK-LOADING/DISABLED`, `BTN-LAYOUT-SIZE/COLOR` | `size`, `color`, `isLoading`, rest → 네이티브 button (`className`·`style` 제외). **`customSize` 없음** | `type="submit"`, `size="large"`, `color="primary"`, `isLoading`, `disabled` | CSS: `inline-flex; min-width:59px; height:36px` — 폭·높이 지정 수단 없음 → R-7 |
| `Label` | **MCP 문서 없음**(`search_docs` 0건) | `exports/form`에 export 존재 | **사용 안 함** | Constitution I "MCP로 검증되지 않은 컴포넌트 사용 금지". 네이티브 `<label htmlFor>` 유지(023과 동일). `INP-LAYOUT-WRAPPER`도 "필드 레이블은 호출부 책임" |

## R-7. 버튼 폭·높이 — Figma(450×56)와 컴포넌트(자동폭×36) 차이

`Button`은 `className`·`style`·`customSize`를 모두 받지 않는다. 폭을 카드에 맞추려면 **부모 래퍼**로 강제해야 한다.

**결정**:
- 폭: 버튼을 감싸는 `<div className="flex [&>button]:flex-1">` 또는 `[&>button]:w-full`로 채운다. 컴포넌트 내부를 건드리지 않는 CSS 상속 경로다.
- 높이: 56px 강제 수단이 없다. `size="large"`(36px) **그대로 둔다**. 비트맵 56px과의 차이는 컴포넌트 제약으로 기록하고 디자이너 확인 사항(R-12)으로 남긴다. 래퍼로 `[&>button]:h-[56px]`를 강제하는 것은 컴포넌트 디자인 복제·변형에 해당해 하지 않는다.

같은 이유로 입력 높이는 컴포넌트가 제공하는 `customSize.height`(MCP `INP-LAYOUT-CUSTOM-SIZE`)로 48px을 맞춘다 — 이는 정식 API다.

## R-8. 오류 메시지 접근성 — 컴포넌트가 `aria-describedby`를 연결하지 않는다

번들 실측: `Input`/`Password`는 `errMessage`를 **형제 HelperText 컴포넌트**로 렌더하고, 내부 input에는 rest props만 전달한다. `aria-invalid`·`aria-describedby`를 자동으로 붙이지 않으며 HelperText 요소에 참조 가능한 `id`가 노출되지 않는다.

**결정**:
1. 호출부에서 `aria-invalid={Boolean(err)}`를 전달한다(MCP `INP-SYS-NATIVE` 예시 그대로).
2. 빈 필드 제출 시 **첫 오류 필드로 포커스를 이동**한다(`ref` — MCP `INP-SYS-REF`/`PWD-SYS-REF`). 보조 기술이 라벨 + invalid 상태를 읽는다.
3. 서버 실패 문구는 기존처럼 `<p role="alert">`로 폼 안에 렌더한다 — 등장 시 즉시 낭독된다.
4. 필드 오류 문구를 `aria-describedby`로 연결하는 것은 컴포넌트가 id를 노출하지 않아 불가능하다. **제약으로 기록**한다. 대안(문구를 직접 렌더해 id 부여)은 `errMessage`가 주는 오류 테두리와 문구를 이중으로 만들어 기각.

## R-9. 폼 제출·Enter·중복 방지 — 기존 `LoginForm` 로직 승계

기존 구현이 이미 충족한다: `<form onSubmit noValidate>`, `Button type="submit"`(Enter 제출 — 네이티브 폼 동작), `if (loginMutation.isPending) return` 가드 + 입력·버튼 `disabled`(중복 요청 차단), 실패 시 `setPassword('')`.

`noValidate` 유지 이유: 브라우저 기본 툴팁 대신 컴포넌트 `errMessage`로 일관 표시. Q1로 `type="text"`가 되면 형식 검사 자체가 없어져 `noValidate`의 의미는 "빈 값 `required` 툴팁 방지"만 남는다 — 그대로 둔다.

## R-10. 중복 알림 없음 — 025 토스트는 opt-in

`src/shared/notification/mutationToast.ts` 주석: "meta가 없는 mutation(로그인·토큰 갱신…)은 토스트를 띄우지 않는다." `useLogin`에 `meta` 없음. → 로그인 실패는 폼 안 `role="alert"` **한 곳**에만 표시된다. 변경 없음.

## R-11. 폰트 — Pretendard 미포함(기존 보류 유지)

`src/index.css`: "Pretendard는 아직 프로젝트에 포함되지 않았다(tasks.md T006 보류)". `--font-sans`가 시스템 폰트로 폴백. 설치본 컴포넌트는 `font-family: Pretendard Variable, Pretendard !important`를 자체 지정하나 폰트 파일이 없어 동일 폴백. **이번 범위에서 폰트를 추가하지 않는다**(사용자 요청 "기존 폰트 우선", 002 보류 결정 승계). 비트맵과 글자 모양 차이는 이 보류에 기인함을 기록.

## R-12. 디자이너 확인 사항 (구현을 막지 않음)

1. **벡터 원본** — 비트맵만 있어 색·간격·서체를 확정할 수 없다. 레이어가 있는 프레임 요청.
2. **버튼 높이** — Figma ≈56px vs 컴포넌트 large 36px. 컴포넌트에 높이 지정 수단이 없어 36px로 구현(R-7).
3. **로고 위치** — 카드 상단 여백 안, 제목 위로 추론(R-3).
4. **입력 높이 48px** — `customSize.height`로 맞췄으나 디자인 시스템 프리셋(28/32/36)에 없는 값이다. 프리셋 large(36)로 통일할지 확인.
5. **카드 그림자·라운드 값** — 비트맵에서 판독 불가. 그림자 없음·`rounded-md`로 시작.
6. **페이지 배경** — `--color-gray-10 #F9F9F9`로 시작(비트맵 근사).
7. **하단 링크 3개 미표시**(spec Q2) — 목적지 확정 시 별도 명세.

## R-13. Figma ↔ 구현 차이 요약 (사용자 요청 "차이가 생기면 이유 기록")

| 항목 | Figma | 구현 | 이유 |
|---|---|---|---|
| 라벨·검증 | "아이디" | "아이디", 형식 검사 없음, `email` 필드 전송 | spec Q1 |
| 하단 링크 3개 | 있음 | 없음 | spec Q2 — 대응 기능 없음 |
| 버튼 높이 | ≈56px | 36px(large) | `Button`에 높이 지정 수단 없음(R-7) |
| 비밀번호 토글 | 안 보임 | 값 입력 시 나타남 | 컴포넌트 규격 `PWD-LAYOUT-TOGGLE`; 초기 상태는 일치 |
| 서체 | (판독 불가) | 시스템 폰트 폴백 | Pretendard 미포함 보류(R-11) |
| 작은 화면 | 정의 없음 | 세로 스크롤 허용 | `LoginContainer` `overflow:hidden` 오버라이드(R-4) |
| 오류·로딩·비활성 표현 | 정의 없음 | 컴포넌트 기본 표현 | spec Assumptions |
| 로고 자산 | 로그인 인스턴스 fill `#A9A9A9` | Figma 내보낸 SVG를 `logo-gray.svg`로 추가(기존 `logo.svg`는 white) | R-3 정정 — 형태 동일, 색만 다름 |
| 컨테이너 오버라이드 | — | `!h-auto !min-h-screen !overflow-y-auto` + `self-start` + `pb-[100px]` | R-4 정정 — CSS 주입 순서·flex stretch 실측 |
