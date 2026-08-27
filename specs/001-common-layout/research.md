# Phase 0 Research: 공통 레이아웃 (Header + Navigation)

**Date**: 2026-08-26 | **Plan**: [plan.md](./plan.md)

## R-001: 현재 프로젝트 구조와 라우팅 수단

**Decision**: 저장소는 Vite React 스타터 상태다. React Router 7(`react-router-dom`)을 도입하고 `createBrowserRouter` + 중첩 라우트 + `<Outlet />` 패턴을 사용한다.

**Rationale**: `src/` 전체가 `App.tsx`(Vite 데모 화면), `App.css`, `index.css`, `main.tsx`, `assets/` 뿐이며 라우터·레이아웃·공통 컴포넌트·상태 관리가 전무하다. 따를 기존 패턴이 없으므로 `CLAUDE.md` 4장이 규정한 구조를 기준으로 삼는다. 중첩 라우트의 부모 엘리먼트에 AppLayout을 두면 자식 라우트가 바뀌어도 부모는 리렌더될 뿐 언마운트되지 않아 FR-006과 SC-005를 구조적으로 보장한다.

**Alternatives considered**:
- 각 페이지가 `<AppLayout>`을 직접 감싸는 방식 — 라우트 전환마다 Layout이 언마운트/재마운트되어 SC-005(깜빡임 없음)와 Navigation 스크롤 위치 유지가 깨진다. FR-004(중복 정의 없이 재사용)에도 어긋난다.
- `<BrowserRouter>` + `<Routes>` JSX 방식 — 동작은 같으나 라우트가 60개로 많아 데이터 기반 라우트 정의가 관리에 유리하다.

## R-002: 기존 디자인 시스템 및 공통 UI 컴포넌트 (2026-08-27 전면 개정)

**개정 사유**: 최초 조사는 설치본의 export 목록만 확인했고 innogrid-ui MCP 문서를 조회하지 않았다. Constitution v1.0.0 Principle I(Design System First)은 MCP 조회를 필수로 규정하므로 재조사했다.

**Decision**: 설치본 `innogrid-ui@0.0.26`에 실재하는 `InnogridUIProvider`, `SearchInput`, `Badge`를 사용한다. 앱 셸·Navigation 메뉴 항목·Header 아이콘은 대응 컴포넌트 부재가 확인되어 직접 구현한다.

**Rationale**: innogrid-ui MCP(`사내 문서 서버`)와 `node_modules/innogrid-ui/dist/main.d.ts`를 모두 조회했다.

- MCP 문서에는 `Layout` 컴포넌트군(`MainContainer`/`MainHeader`/`MainNav`/`MainContent`)과 `Tree`가 존재하나, **설치본 0.0.26에는 export되지 않는다**(각각 0건). 문서 사이트가 설치본보다 최신 버전 기준이다. 상세는 R-010.
- `SearchInput`은 `size={{ width, height }}` 객체를 받으므로 Figma의 220×32를 정확히 지정할 수 있다. 최초 조사에서 "직접 마크업보다 복잡하다"고 기각한 근거는 Principle I("직접 구현은 적절한 컴포넌트가 없음을 확인한 경우에만 허용")에 위배되므로 **철회한다**.
- `Badge`는 `variant='outline'`, `color='neutral'`을 제공한다. MCP 명세는 "짧은 텍스트로 상태·분류·속성을 전달하는 보조 라벨"을 권장 용도로 규정하며, 버전 표기는 여기에 해당한다.
- `MultiAccordion` MCP 명세는 **"전체 화면 탐색·긴 폼 입력 등 지속 스크롤이 주된 목적일 때"를 명시적 비권장**으로 규정한다. LNB는 정확히 그 용도이므로 사용하지 않는다. 이는 최초 조사의 기각 결론과 같지만, 근거가 추측에서 컴포넌트 명세로 바뀌었다.
- `IconButton`은 사용할 수 없다. 상세는 R-009.

**Alternatives considered**:
- `Flex`로 Header 내부 배치 — 상세는 R-011.
- `DropdownMenu`/`Tooltip`/`Select`로 Header 액션·플랫폼 선택 구현 — 컴포넌트는 실재하나 Figma 참조 노드에 해당 인터랙션 정의가 없다. 사용하면 FR-011·FR-012·FR-017 위반이 된다. 후속 기능에서 Figma 정의 확보 후 재검토.

## R-003: Figma 디자인 값

**Decision**: 아래 값을 구현 기준으로 확정한다. 출처는 Header `4766-58566`, Navigation `4784-59106`.

**Header (GNB)**
| 항목 | 값 |
|---|---|
| 높이 / 배경 | `60px` / `#1F242E` (`light mode/neutral/800`) |
| 좌우 패딩 | `padding-left: 14px`, `padding-right: 16px` |
| 레이아웃 | 3분할 `justify-between` |
| 좌측 그룹 | gap `12px` — 아이콘 묶음(`fold`, `app`, 각 `32px`, gap 0) + 로고 묶음(gap `12px`) |
| 로고 | `157×22` SVG |
| 버전 뱃지 | 높이 `22px`, `px-8`, `rounded-20`, 보더 `#424957`, 텍스트 `12px` `#A5ABB6` |
| 검색창 | `220×32`, `rounded-100`, 배경 `#1F242E`, 보더 `#424957`, `pl-12 pr-7`, 아이콘 `16px`, gap `8px`, 플레이스홀더 `13px` `#89919F` |
| 우측 그룹 | 폭 `288px`, gap `12px` — 액션 아이콘 4개(`32px`, gap `2px`) + 프로필 |
| 액션 아이콘 순서 | `setting`, `alarm`, `logout`, `more` |
| 프로필 | `36×36`, `rounded-14`, 배경 `#555E6D` (`light mode/neutral/500`) |

**Navigation (LNB)**
| 항목 | 값 |
|---|---|
| 폭 | `248px` |
| 플랫폼 선택 영역 | 높이 `58px` (`LNB_연동 클라우드`) |
| 메뉴 영역 패딩 | 좌우 `8px` → 항목 폭 `232px` |
| 1depth | 높이 `44px`, `px-10`, `rounded-4`, gap `16px`, 아이콘 `24px`, 아이콘-텍스트 gap `6px` |
| 2depth | 높이 `40px`, `pl-40 pr-10`, `rounded-4`, gap `16px` |
| 3depth | 높이 `38px`, `pl-40 pr-10`, `rounded-4`, 대시 인디케이터 `8×1.5px` `#B8B8B8`, 대시-텍스트 gap `10px` |
| 펼침 chevron | `16px`, 하위가 있는 항목에만 표시 |
| 타이포 (전 depth 공통) | Pretendard Medium `13px`, line-height `1.4` |
| 텍스트 색(normal) | `#525252` (`light mode/gray/600`) |

**컴포넌트 변형 속성**
- `GNB_아이콘`: `type` = `logout | alarm | setting | more | app | fold`, `state` = `normal`
- `LNB_1depth 메뉴_44`: `dropdown` = `on`, `state` = `normal`, `type` = `common`
- Header 루트: `Property 1` = `tabcloudit`, `theme` = `off`

**Figma 변수 토큰**: `light mode/neutral/{100..800}`, `light mode/gray/{75,200,300,500,600}`. 확인된 값 — `neutral/100 #C1C6CD`, `neutral/200 #A5ABB6`, `neutral/300 #89919F`, `neutral/500 #555E6D`, `neutral/600 #424957`, `neutral/800 #1F242E`, `gray/75 #DEDEDE`, `gray/200 #B8B8B8`, `gray/300 #999999`, `gray/500 #666666`, `gray/600 #525252`.

**Rationale**: 모든 값은 `get_design_context`가 반환한 실제 노드 속성이며 추정이 없다. Figma 변수 이름을 Tailwind `@theme` 토큰명으로 그대로 옮기면(`--color-neutral-800` 등) 디자인-코드 추적성이 유지된다(CLAUDE.md 7장).

**Alternatives considered**: hex를 클래스에 직접 쓰는 방식 — 동일 색이 반복되고 다크 테마 확장 시 전면 수정이 필요해 기각.

## R-004: 상태별 색상 (해결됨)

**Decision**: Figma 컴포넌트 세트를 조회해 아래 값을 확정했다. 상태 이름은 Figma 변형명을 정본으로 삼아 `normal / hover / click`을 사용한다(`selected`가 아니다).

**상태 변형 속성**
- `LNB_1depth 메뉴_44`, `LNB_2depth 메뉴_40`: `type`, `state`(`normal|hover|click`), `dropdown`(`on|off`)
- `LNB_3depth 메뉴_38`: `type`, `state`(`normal|hover|click`)
- `dropdown=on`은 하위가 있는 항목(그룹), `dropdown=off`는 리프를 뜻한다
- `type`은 제품 구분이며 이 프로젝트는 `tabcloudit`(리프)과 `common`(그룹)을 사용한다

**상태별 값**

| 상태 | 배경 | 텍스트 | 3depth 대시 |
|---|---|---|---|
| normal | 없음 | `#525252` Medium | `#B8B8B8` |
| hover | `#E8E8E8` | `#525252` Medium | `#B8B8B8` |
| click — 리프(`dropdown=off`) | `#E8E8E8` | `#A53FF4` Bold | `#A53FF4` |
| click — 그룹(`dropdown=on`) | 없음 | `#1A1A1A` Bold | 해당 없음 |

공통: `border-radius: 4px`.

**신규 토큰**: `light mode/gray/50` = `#E8E8E8`, `light mode/gray/900` = `#1A1A1A`, `brand/tabCloudit/normal` = `#A53FF4`.

**리프와 그룹의 click 상태가 다르다는 점이 중요하다.** 리프는 브랜드 보라색 + 배경으로 "선택"을 표현하고, 그룹은 굵은 검정 텍스트만으로 "현재 경로의 조상"임을 표현한다. 이는 FR-008과 충돌하지 않는다 — FR-008이 금지하는 것은 조상을 **선택 상태(보라색)로 중복 표시**하는 것이고, 그룹의 `click` 변형은 Figma가 별도로 정의한 조상 표현이다.

**chevron**: `LNB_메뉴_드롭다운 아이콘` 컴포넌트 세트는 `Property 1 = normal | open` 두 변형을 가지며 **둘 다 rotation이 0이다**. 즉 펼침 표현은 CSS 회전이 아니라 **아이콘 자산 교체**다. 그룹의 `state=click` 변형에서 chevron이 `open`으로 바뀐다.

**GNB 아이콘**: `GNB_아이콘` 세트는 `type`(`alarm|alarm_badge|logout|setting|more|app|fold|spread`)과 `state`(`normal|hover`)를 가진다. **hover 변형이 실재하므로 FR-011의 상태 변화 요구는 충족 가능하다.** 또한 `fold`와 `spread`가 별도 타입으로 존재해 접기 토글이 두 아이콘으로 설계되었음을 보여준다 — 다만 접힌 Navigation 레이아웃은 여전히 정의되지 않았으므로 FR-015는 유효하다.

**미확정 잔여**: GNB 아이콘의 `normal`과 `hover` 간 시각적 차이를 벡터 stroke 색만으로는 구분하지 못했다(양쪽 모두 `#000000`/`#555555`). 배경 원이나 opacity 차이일 가능성이 있어, Header 아이콘 hover 스타일은 이번 구현에서 적용하지 않는다(FR-012).

## R-005: 부모 메뉴 항목의 클릭 동작

**Decision**: 하위 항목을 가진 메뉴는 **경로를 갖지 않고 펼침/접힘 토글만 수행**한다. 리프 항목만 라우트를 가진다. 부모의 경로 문자열은 자식 경로의 접두어로만 쓰인다.

**Rationale**: Figma는 부모 항목에 chevron을 붙일 뿐 별도 페이지를 정의하지 않았고, 부모용 화면 디자인도 존재하지 않는다. 부모에 라우트를 부여하면 Figma에 없는 화면을 만드는 셈이라 FR-012에 어긋난다. 반대로 부모를 링크로 두고 첫 자식으로 리다이렉트하는 것도 명세에 없는 동작이다.

경로 계층이 메뉴 계층과 일치하므로(R-006) FR-008의 접두어 매칭은 부모가 라우트를 갖지 않아도 정상 동작한다. 예를 들어 `/dashboard/compute/node`에 있을 때 `대시보드`와 `컴퓨트`는 조상으로 식별되어 자동 펼침되고(FR-014), 선택 상태는 `노드` 하나만 갖는다(FR-008).

**Alternatives considered**:
- 부모 클릭 시 첫 자식으로 이동 — 명세·Figma 어디에도 근거가 없다.
- 부모에도 빈 페이지 부여 — 리프가 아닌 19개 경로에 빈 화면이 생기며 FR-013의 의도를 넘어선다.

예외: `통합 보고서`는 chevron이 없는 1depth 리프이므로 라우트를 가진다.

## R-006: 메뉴-경로 매핑 규칙

**Decision**: 영문 kebab-case 계층 경로. 메뉴 계층이 곧 URL 계층이다. 전체 매핑은 [contracts/routes.md](./contracts/routes.md)에 정의한다.

**Rationale**: 사용자가 이 규칙을 선택했다. FR-008의 "가장 깊은 접두어 매칭"이 URL 세그먼트 계층과 1:1로 대응해 활성 판정이 별도 매핑 테이블 없이 성립한다. 한글 메뉴명을 URL에 넣으면 인코딩된 경로가 노출되고 공유·로깅이 불편하다.

**Caveat**: Figma는 메뉴 **텍스트만** 정의하며 URL을 정의하지 않는다. `contracts/routes.md`의 영문 슬러그는 제안이며, 확정된 URL 체계나 백엔드 라우팅 규약이 있다면 그 값이 우선한다.

**Alternatives considered**: 평면 경로 — FR-008의 깊이 기반 접두어 매칭이 성립하지 않아 별도 활성 매핑 테이블이 필요해진다.

## R-007: 스크롤 소유 구조

**Decision**: 루트를 `h-screen overflow-hidden` 세로 플렉스로 두고, Header를 고정 높이 `60px` 비축소 영역으로, 하단을 `flex-1 min-h-0` 가로 플렉스로 구성한다. Navigation과 콘텐츠 영역이 각각 `overflow-y-auto`를 갖는다.

**Rationale**: FR-018과 SC-007을 직접 구현한다. `position: fixed` 대신 플렉스 + `overflow-hidden`을 쓰면 문서 스크롤이 애초에 생기지 않아 "body 세로 스크롤 없음" 요구가 구조적으로 보장되고, 콘텐츠 영역에 별도 상단 오프셋 보정이 필요 없다. `min-h-0`은 플렉스 자식이 콘텐츠 높이만큼 늘어나 스크롤이 부모로 새는 것을 막는 데 필수다.

**Alternatives considered**: `position: fixed` Header + `padding-top: 60px` — 오프셋이 두 곳에 중복 정의되고 Navigation 자체 스크롤 높이 계산이 `calc(100vh - 60px)`로 흩어진다.

## R-008: 아이콘 자산 처리

**Decision**: Figma에서 내보낸 SVG를 `src/shared/assets/icons/`에 내려받아 커밋하고 `?react` 없이 정적 `import`로 참조한다.

**Rationale**: `get_design_context`가 반환한 자산 URL은 약 7일 후 만료되므로 커밋 대상 코드에 넣을 수 없다. Figma가 내보낸 실제 벡터를 그대로 써야 하며, 아이콘을 직접 그리거나 유사 이름의 기존 아이콘으로 대체하면 디자인이 어긋난다(FR-002, SC-006).

필요 자산: 로고 1개, GNB 아이콘 6종(`fold`, `app`, `setting`, `alarm`, `logout`, `more`), 프로필 실루엣 1개, LNB chevron 1개, LNB 1depth 메뉴 아이콘 14종.

**Alternatives considered**: `innogrid-ui`의 `Icon` 컴포넌트 사용 — 글리프가 Figma 아이콘과 일치한다는 보장이 없다. 이름 일치만으로 대체하지 않는다는 원칙에 따라 기각.

## R-009: Header 아이콘에 IconButton을 쓸 수 없는 이유

**Decision**: Header의 접기 토글·앱 그리드·설정·알림·로그아웃·더보기 아이콘은 `<button>` + Figma SVG로 직접 구현한다.

**Rationale**: `IconButtonProps.icon`은 **고정 문자열 union**이다(`'check' | 'check2' | 'close_bk' | 'close_w' | 'del' | 'exit' | 'expand' | 'minus' | 'next' | 'next2' | 'next_bk' | 'next_wg' | 'pause' | 'play' | 'plus' | 'plus_mini' | 'prev' | 'prev2' | 'prev_bk' | 'prev_wg' | 'refresh' | 'restart' | 'search' | 'search2' | 'stop' | 'edit' | 'widget_fav_s' | 'widget_menu' | 'tooltip' | 'error' | 'fail'`). Figma가 요구하는 6종 아이콘이 이 union에 없고, 커스텀 SVG를 주입할 Prop도 없다. 이름이 비슷한 `exit`를 로그아웃으로 대체하는 것은 글리프 일치가 검증되지 않았으므로 R-008 원칙에 따라 기각한다.

같은 이유로 `Icon` 컴포넌트도 사용할 수 없다 — `IconProps.icon`은 `'tooltip' | 'error' | 'fail' | 'check' | 'prev' | 'next' | 'prevWhite' | 'nextWhite'` 8종뿐이다. R-008의 결론이 실측으로 확정되었다.

**Alternatives considered**: `IconButton`에 `asChild`를 넘겨 자체 SVG를 렌더링 — `asChild` 동작 시 내부 아이콘이 어떻게 처리되는지 MCP 문서에 정의되어 있지 않다. 추측 사용 금지 원칙에 따라 기각.

## R-010: 문서와 설치본의 버전 불일치

**Decision**: 설치본 `0.0.26`을 기준으로 구현한다. 레이아웃 셸 도입은 후속 과제로 남긴다.

**Rationale**: MCP 문서의 `LAY-LAYOUT-MAIN-SHELL` / `LAY-LAYOUT-MAIN-HEADER` / `LAY-LAYOUT-MAIN-NAV` / `LAY-LAYOUT-MAIN-CONTENT` 명세는 FR-001·FR-005·FR-018을 그대로 충족한다(셸이 뷰포트 높이를 채우고 스크롤을 본문에 위임, 내비 영역 내부 스크롤, 헤더 고정). 그러나 `MainContainer` 등은 설치본 export에 0건이며, 사내 npm 레지스트리는 인증 실패(401)로 버전 목록 확인이 불가능했다.

사용자 결정(2026-08-27): 검증 가능한 설치본 기준으로 진행.

**후속 과제**: 레지스트리 인증 해결 → `MainContainer` 포함 버전 확인 → 업그레이드 후 `AppLayout`의 Tailwind 셸을 `MainContainer`/`MainHeader`/`MainNav`/`MainContent`로 교체. 이때 `MainContent`의 `breadcrumb`/`title` 슬롯도 함께 활용할 수 있다.

**Alternatives considered**: 업그레이드를 전제로 계획 작성 — 설치되지 않은 API로 작성한 코드는 컴파일되지 않으므로 기각.

## R-011: Flex 컴포넌트를 Header 배치에 쓸지 여부

**Decision**: 사용하지 않는다. Header 내부 배치는 `div` + Tailwind flex로 구성한다.

**Rationale**: `FlexProps`는 `flexDirection`·`justifyContent`·`alignItems`·`gap` 등 CSS flex 속성을 그대로 노출하는 순수 레이아웃 프리미티브이며, 고유한 시각 디자인을 제공하지 않는다. Constitution Principle I이 금지하는 것은 "innogrid-ui가 제공하는 컴포넌트의 **디자인**을 Tailwind로 복제하는 것"이고, 구조적 레이아웃에 Tailwind를 쓰는 것은 명시적으로 허용된다. `Flex`는 `className`과 `gap` 문자열만 받아 Tailwind 대비 표현력이 낮고 중첩만 늘린다.

**Alternatives considered**: 모든 배치를 `Flex`로 통일 — 디자인 복제가 아니므로 원칙 위반이 아니고, 이득도 없다.

## R-012: Navigation 메뉴 아이콘 주입 방식

**Decision**: `menuTree.ts`의 raw SVG 문자열 + `dangerouslySetInnerHTML`을 정적 `import`한 SVG URL + `<img>`로 교체한다.

**Rationale**: 현재 `NavigationItem.tsx`는 `dangerouslySetInnerHTML`로 SVG를 주입한다. 아이콘이 저장소 내 정적 자산이므로 실제 XSS 경로는 아니지만, Constitution Principle IV(타입 안정성·불필요한 우회 금지)의 취지에 어긋나고 Header가 이미 `<img>` + 정적 import 방식을 쓰고 있어 일관성도 없다. `src/shared/assets/icons/menu/`에 14종 SVG가 이미 커밋되어 있으므로 전환 비용이 낮다.

**Alternatives considered**: 현행 유지 — 동작에는 문제가 없으나 같은 프로젝트 안에 아이콘 렌더링 방식이 두 가지 존재하게 된다.

## R-013: innogrid-ui 스타일 로드 방식

**Decision**: 별도의 CSS import는 추가하지 않는다.

**Rationale**: 설치본의 각 컴포넌트 모듈이 자신의 CSS를 직접 import한다(예: `dist/components/searchInput/index.js` 첫 줄에 `import '../../assets/index15.css'`). Vite가 이를 번들에 포함하므로 `src/index.css`나 `main.tsx`에서 수동으로 로드할 필요가 없다. 컴포넌트를 실제로 사용하는 시점에만 스타일이 따라온다.

**검증**: `npm run build` 후 산출물에 해당 CSS가 포함되는지, 개발 서버에서 `SearchInput`이 스타일 없이 렌더링되지 않는지 확인한다.

## R-014: 다크 GNB와 innogrid-ui 라이트 테마 컴포넌트의 충돌

**Decision**: `SearchInput`과 `Badge`를 스타일 덮어쓰기 없이 컴포넌트 기본 표현 그대로 사용한다. Figma와의 시각 차이는 수용하고 후속 과제로 남긴다.

**Rationale**: 두 컴포넌트의 실제 CSS를 확인한 결과, Figma의 다크 GNB 디자인과 다음과 같이 다르다.

| 요소 | Figma (다크 GNB) | innogrid-ui 0.0.26 실측 |
|---|---|---|
| 검색창 | 배경 `#1F242E`, 보더 `#424957`, radius `100px`, 220×32 | `SearchInput`: 보더 `#DEDEDE`, 텍스트 `#525252`, radius `4px` (`assets/index15.css`) |
| 버전 뱃지 | 보더 `#424957`, 텍스트 `#A5ABB6`, radius `20px`, 43×22 | `Badge` `outline`+`neutral`: 보더·텍스트 `#89919F`, radius `6px` (`assets/index29.css`) |

`SearchInputProps`와 `BadgeProps` 어디에도 색상·radius를 바꾸는 Prop이나 Variant가 없다. `Badge`의 `variant`는 `solid | soft | outline | dash` 4종뿐이며 pill 형태가 없고, `color`는 의미론적 6종뿐이다. 즉 **innogrid-ui 0.0.26의 컴포넌트는 라이트 콘텐츠 영역 기준으로 설계되어 있고, Figma의 GNB는 다크 바다.**

`.claude/rules/design-system.md`는 "Color·Typography·Border·Radius·Component Height·Component State를 임의로 덮어쓰지 않는다"고 규정한다. Tailwind로 보정하는 것은 이 규칙과 Constitution Principle I("innogrid-ui가 제공하는 컴포넌트의 디자인을 복제하는 용도로 Tailwind를 사용해서는 안 된다")에 모두 어긋난다.

**사용자 결정(2026-08-27)**: 디자인 시스템 우선. 스타일을 덮어쓰지 않고 컴포넌트 기본 표현을 사용한다.

**Size 선택 근거**: `Badge`의 `size`별 실측값은 `x-small` 16px/10px, `small` 20px/11px, `medium` 24px/12px, `large` 32px/14px, `x-large` 40px/16px이다. Figma 버전 뱃지는 높이 22px, 폰트 12px이므로 폰트가 정확히 일치하는 `medium`을 선택했다(높이 +2px).

**영향**: SC-006("Figma 대비 크기·간격·색상·타이포그래피 불일치 지적 사항 0건")은 Header의 이 두 요소에서 충족되지 않는다. 이는 구현 실수가 아니라 디자인 시스템과 디자인 원본 사이의 미해결 간극이다.

**후속 과제**: innogrid-ui에 다크 변형(예: GNB 컨텍스트용 `SearchInput`/`Badge` variant) 지원을 요청한다. 지원되면 Header를 해당 variant로 전환한다.

**Alternatives considered**:
- Figma 우선으로 두 요소만 직접 구현 유지 — Principle I의 예외 조항("적절한 컴포넌트가 없음을 확인한 경우")에 해당한다고 볼 여지가 있으나, 컴포넌트가 기능적으로는 존재하므로 사용자가 디자인 시스템 우선을 선택했다.
- `className`으로 radius·색만 보정 — `rules/design-system.md`의 명시적 금지 사항이라 기각.

## R-015: innogrid-ui 도입에 따른 번들 크기 증가

**관찰**: `InnogridUIProvider` + `SearchInput` + `Badge` 3개를 도입한 결과 프로덕션 번들이 다음과 같이 증가했다.

| 산출물 | 도입 전 | 도입 후 | 배수 |
|---|---|---|---|
| JS | 342.41 kB (gzip 108.88 kB) | 1,882.70 kB (gzip 549.46 kB) | 5.5× |
| CSS | 10.98 kB (gzip 3.20 kB) | 209.52 kB (gzip 35.61 kB) | 19× |

**원인**: `innogrid-ui`의 `package.json` `exports`는 `"."` 하나뿐이라 서브패스 import가 불가능하다. 진입점 `dist/main.js`가 46개 컴포넌트 전체(차트·테이블 포함)를 재export하고, 각 컴포넌트 모듈이 자신의 CSS를 부수효과로 import하기 때문에 트리셰이킹이 걷히지 않는다. 빌드 로그에도 `Some chunks are larger than 500 kB` 경고와 `dist/components/table/loading/index.js`의 direct `eval` 경고가 함께 나온다.

**이번 범위에서의 판단**: 기능 요구사항이 아니므로 조치하지 않는다. 임의로 코드 스플리팅이나 별칭 설정을 추가하는 것은 FR-012(요구사항에 없는 변경)와 최소 변경 범위 원칙에 어긋난다.

**후속 과제**: innogrid-ui에 서브패스 export 또는 `sideEffects` 필드 지정을 요청한다. 그 전까지 완화가 필요하면 라우트 단위 동적 import를 검토한다.

## 잔여 과제 정리 (tasks.md T031)

1. **레지스트리 인증** — 사내 npm 레지스트리 401로 `innogrid-ui` 버전 목록을 확인할 수 없다. 해결 후 `MainContainer`/`MainHeader`/`MainNav`/`MainContent` 포함 버전을 확인하고 `AppLayout` 셸을 교체한다 (R-010).
2. **Pretendard 폰트** — `src/index.css`의 `--font-sans`가 Pretendard를 참조하지만 폰트 자산이 프로젝트에 없어 시스템 폰트로 대체된다. 로컬 웹폰트 커밋 vs `pretendard` 패키지 설치 중 선택이 필요하며, 패키지 설치는 CLAUDE.md 2장에 따라 사용자 승인 대상이다.
3. **다크 GNB 변형** — `SearchInput`/`Badge`가 라이트 테마 기준이라 Figma와 시각 차이가 있다. innogrid-ui에 다크 변형 지원을 요청한다 (R-014).
4. **번들 크기** — 서브패스 export 또는 `sideEffects` 지정 요청 (R-015).

## R-016: MCP 문서와 설치본의 API 불일치 범위 (R-010 확대)

**개정 사유**: R-010은 불일치를 "Layout 컴포넌트군과 Tree가 설치본에 없다"로만 기술했다. 이후 `SearchInput`과 `Badge`를 MCP로 재조회한 결과 **불일치가 개별 컴포넌트의 Props 수준까지 퍼져 있음**이 확인되었다.

| 컴포넌트 | MCP 문서 | 설치본 0.0.26 (`dist/main.d.ts`) |
|---|---|---|
| `SearchInput` | `size: 'small' | 'medium' | 'large'` (28/32/36px) + 별도 `customSize.width/height`. `value`·`onChange` **required** | `size`가 9종 프리셋 union(`'s-small'`…`'l-large'`) **또는** `{ width, height }` 객체. `customSize` **없음**. `value`·`onChange` optional |
| `Badge` | `color: 'important' | 'normal' | 'warning'`(기본 `warning`), `className`·`style` **타입에서 제외**. `variant`·`size` **없음** | `size` 5종, `variant` 4종, `color` 6종(`success`…`stopped`), `highContrast`, `className` 허용 |

**결론**: **MCP 문서는 설치본의 API 근거로 사용할 수 없다.** 컴포넌트의 존재 여부·용도·권장/비권장 기준을 판단하는 데는 유효하지만, Props 이름과 값은 반드시 `node_modules/innogrid-ui/dist`의 타입 정의와 구현으로 확인해야 한다.

**실제로 발생한 오류**: 이 불일치 때문에 최초 구현에서 `size={{ width: 220, height: 32 }}`를 사용했다. 설치본 구현(`dist/components/searchInput/index.js`)은 다음과 같이 동작한다.

```js
<div className={...} data-size={h}>            // h가 객체면 data-size="[object Object]"
  <input style={typeof h == "object" ? { width: h.width, height: h.height } : undefined} />
```

즉 커스텀 크기는 **내부 `<input>`에만** 적용되고 바깥 wrapper는 어떤 `[data-size=...]` 규칙에도 매칭되지 않아 크기가 지정되지 않는다. wrapper의 `padding: 10px 4px 10px 12px`만 남아 Figma의 220×32와 전혀 다른 박스가 그려진다.

**수정**: 프리셋 문자열 `size="m-medium"`(240×32)을 사용한다. 프리셋 실측값은 `assets/index15.css`의 `[data-size=...]` 규칙에서 확인했다.

| 프리셋 | 크기 | | 프리셋 | 크기 |
|---|---|---|---|---|
| `s-small` | 120×28 | | `m-large` | 400×32 |
| `s-medium` | 200×28 | | `l-small` | 160×36 |
| `s-large` | 320×28 | | `l-medium` | 280×36 |
| `m-small` | 140×32 | | `l-large` | 480×36 |
| `m-medium` | **240×32** | | | |

Figma 220×32에 대해 높이가 일치하는 프리셋은 `m-*` 3종이고 그중 폭이 가장 가까운 것이 `m-medium`이다(+20px).

**`value`/`onChange`**: MCP 문서가 controlled 패턴을 권장하고 두 Prop을 required로 표기하므로 Header에 지역 상태를 두어 controlled로 사용한다. `onSearch`는 연결하지 않으므로 Enter·검색 버튼은 no-op이다(FR-011).

**Badge 재확인**: 설치본 구현(`dist/components/badge/index.js`)은 `size`·`variant`·`color`를 클래스명으로 정상 적용한다. 기본값은 `size="medium" variant="soft" color="neutral"`이므로 현재 코드의 `variant="outline"`은 의도적 선택이다. 렌더링 결함 없음.
