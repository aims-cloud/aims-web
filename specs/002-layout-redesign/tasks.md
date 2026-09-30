---

description: "Task list for 002-layout-redesign"
---

# Tasks: 공통 레이아웃 재구현 (Figma 최신본 + 디자인 시스템 기준)

**Input**: Design documents from `/specs/002-layout-redesign/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/)

**Tests**: 자동화 테스트 하네스가 프로젝트에 없다(`package.json` scripts: `dev`/`build`/`lint`/`preview`). 명세에서도 테스트를 요구하지 않았다. 따라서 테스트 작성 작업을 만들지 않고, 검증은 정적 게이트(Phase 8)와 시각 대조(Phase 9)로 한다. 존재하지 않는 npm script를 만들지 않는다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일을 건드리고 선행 의존이 없어 병렬 실행 가능
- **[Story]**: 대응 User Story (US1~US4)
- 모든 작업에 파일 경로와 대응 FR / Acceptance Scenario를 표기한다
- **직접 구현 작업에는 innogrid-ui 대응 컴포넌트 부재 근거(research R-0xx)를 필수로 붙였다**

## Gate 매핑

사용자가 지정한 10개 게이트와 Phase 대응:

| Gate | 내용 | Phase |
|---|---|---|
| 1 | Figma / innogrid-ui MCP 조사 결과 확정 | Phase 1 |
| 2 | Figma → innogrid-ui 매핑표 확정 | Phase 2 (**이 게이트 통과 전 구현 작업 금지**) |
| 3 | 기존 코드 재사용/교체 분류 | Phase 3 |
| 4 | `MainContainer`/`MainHeader`/`MainNav`/`MainContent` 셸 전환 | Phase 5 (US1) |
| 5 | Header 디자인 시스템 컴포넌트 전환 | Phase 6 (US2) |
| 6 | Navigation 후보(Tree / Accordion 계열) 검증 및 전환 | Phase 7 (US2·US3) |
| 7 | 라우팅·선택·펼침 상태 연결 | Phase 8 (US3·US4) |
| 8 | 접근성 및 키보드 동작 확인 | Phase 9 |
| 9 | TypeScript / lint / build 검증 | Phase 10 |
| 10 | Figma screenshot ↔ 실행 화면 시각 비교 | Phase 11 |

---

## Phase 1: 조사 결과 확정 (Gate 1)

**Purpose**: 구현의 모든 근거를 두 출처(Figma MCP, innogrid-ui MCP + 설치본)로 고정한다. 이 Phase의 산출물은 `/speckit-plan`에서 이미 작성되었으므로, 여기서는 재확인과 서명이다.

- [X] T001 `specs/002-layout-redesign/research.md`의 R-001·R-002가 Figma `9:11828`·`14:179909`의 현재 내용과 일치하는지 `get_design_context` 재호출로 확인한다 (FR-006, FR-007)
- [X] T002 [P] `specs/002-layout-redesign/research.md` R-013의 MCP↔설치본 충돌 6건이 `node_modules/@innogrid/ui/dist/**/*.d.ts`에서 여전히 유효한지 확인한다 (FR-018)
- [X] T003 [P] `specs/002-layout-redesign/research.md` R-012의 미해결 6건(Openstack 하위 메뉴, theme 값, MainContent 여백, Header hover 부재, 접힘 디자인 부재, LNB hover 부재)을 그대로 유지하고 추측으로 메우지 않았음을 확인한다 (FR-020, Constitution II)
- [X] T004 `specs/002-layout-redesign/research.md` R-003의 메뉴 차이 목록이 `src/features/navigation/model/menuTree.ts` 현재 내용과 대조해 정확한지 확인한다 (FR-020, US1-AS1)

**Checkpoint**: 조사 근거 고정. 이 시점 이후 새 근거 없이 컴포넌트 선택을 바꾸지 않는다.

---

## Phase 2: 매핑표 확정 (Gate 2) ⛔ 구현 차단 게이트

**Purpose**: Figma 요소마다 사용할 innogrid-ui 컴포넌트와 Props/Variant/Size를 확정한다. **이 Phase가 끝나기 전에는 Phase 4 이후의 어떤 구현 작업도 시작하지 않는다.**

- [X] T005 `specs/002-layout-redesign/plan.md`의 「Figma → innogrid-ui 매핑표」 13행 전체를 검토하고, 각 행의 MCP 근거·설치본 export 확인 열이 실제 `.d.ts` 경로와 일치하는지 검증한다 (FR-016, FR-018, US2-AS1)
- [X] T006 [P] 매핑표에서 「대응 컴포넌트 있음」으로 분류된 4건(`MainContainer`/`MainHeader`/`MainNav`/`MainContent`, `SearchInput`, `Badge`)의 Props·Variant·Size가 설치본 타입에 존재하는지 확인한다 — `dist/components/layout/*/*.d.ts`, `dist/components/searchInput/SearchInput.d.ts`, `dist/components/badge/Badge.d.ts` (FR-018, US2-AS1)
- [X] T007 [P] 매핑표에서 「직접 구현」으로 분류된 6건(GNB 아이콘 6종, 로고, 플랫폼 영역, 1depth 행, 2depth 행, 선택 상태, chevron)에 대해 부재 근거가 research R-008(IconButton icon union 54종에 필요 글리프 없음 + 커스텀 SVG prop 없음), R-009(Tree: 자동 접기 기본값·내장 검색/제목·가상 스크롤 충돌), R-010(MultiAccordion: 테두리 패널 시각 규격 + className 타입 제외)에 각각 연결되어 있는지 확인한다 (FR-017, US2-AS2)
- [X] T008 매핑표 확정 서명 — `specs/002-layout-redesign/plan.md`에 확정 일자를 기록하고, 이후 변경 시 근거 재조사를 요구한다 (FR-016)

**Checkpoint**: ⛔ **매핑표 확정 완료. 여기서부터 구현 작업이 허용된다.** T005~T008 미완 상태에서 T013 이후 작업을 시작하지 않는다.

---

## Phase 3: 기존 코드 재사용/교체 분류 (Gate 3)

**Purpose**: 삭제·재작성 대상과 알고리즘 승계 대상을 파일 단위로 확정한다.

- [X] T009 `specs/002-layout-redesign/research.md` R-011의 재사용 분류표를 확정한다 — 승계: 경로 판정 알고리즘, 펼침 합집합 갱신 패턴, leaf→라우트 파생 구조 / 교체: 셸·아이콘 자산·brand 토큰 (FR-019)
- [X] T010 [P] 삭제 대상 8개 파일을 목록으로 고정한다 — `src/shared/components/layout/AppLayout.tsx`, `src/shared/components/layout/Header.tsx`, `src/features/navigation/components/Navigation.tsx`, `src/features/navigation/components/NavigationItem.tsx`, `src/features/navigation/components/PlatformSelector.tsx`, `src/features/navigation/hooks/useMenuActivation.ts`, `src/features/navigation/model/menuTree.ts`, `src/features/navigation/types/menu.ts` (FR-019)
- [X] T011 [P] 유지 대상을 확정한다 — `src/app/providers.tsx`(theme 값은 R-012-2로 보류), `src/pages/PlaceholderPage.tsx` (FR-019)
- [X] T012 [P] 수정 대상을 확정한다 — `src/app/router.tsx`(라우트 파생 구조 유지, 메뉴만 교체), `src/index.css`(토큰 갱신) (FR-019, FR-022)

**Checkpoint**: 변경 범위 확정. plan.md의 「변경 범위와 시각 검증 방법」 표와 일치해야 한다.

---

## Phase 4: Foundational — 자산·토큰·데이터 (Blocking Prerequisites)

**Purpose**: 모든 User Story가 의존하는 기반. 이 Phase 완료 전에는 UI 구현을 시작할 수 없다.

**⚠️ 선행 조건**: Phase 2 (매핑표 확정) 완료

- [X] T013 [P] Figma `9:11828`에서 GNB 아이콘 자산 8종(fold, app, setting, alarm, logout, more, profile, 로고)을 내려받아 `src/shared/assets/icons/`에 저장한다. SVG를 손으로 작성하지 않는다 (research R-014, FR-006)
- [X] T014 [P] Figma `14:179909`에서 LNB 자산 10종(chevron normal/open, 1depth 메뉴 아이콘 8종)을 내려받아 `src/shared/assets/icons/menu/`에 저장한다 (research R-014, FR-007)
- [X] T015 [P] `src/shared/assets/icons/`에서 이전 Figma(TabCloudit) 잔여 자산을 제거한다 — 새 Figma에 대응이 없는 파일 (FR-019)
- [X] T016 `src/index.css`의 `@theme` 토큰을 갱신한다 — `--color-brand`를 `#268eff`로 교체(이전 `#a53ff4`는 TabCloudit 값), `--color-gray-10: #f9f9f9` 추가, 플랫폼 상태 점 `#2ae3d4`로 갱신 (research R-002, R-011, FR-007)
- [X] T017 `src/features/navigation/types/menu.ts`를 재작성한다 — `MenuDepth = 1 | 2`(3depth 제거), `MenuItem { path, label, depth, icon?, children? }` (data-model 1, research R-002)
- [X] T018 `src/features/navigation/model/menuTree.ts`를 재작성한다 — `contracts/routes.md`의 1depth 8개 / 2depth 22개를 그대로 옮기고 `flattenLeafItems()`를 제공한다 (FR-020, FR-022, data-model 2)
- [X] T019 `src/features/navigation/model/menuTree.ts`의 항목 수·라벨·경로를 `contracts/routes.md` 표와 1:1 대조한다 — 어긋나면 선택 표시가 조용히 실패한다 (FR-020, US3-AS1)

**Checkpoint**: 자산·토큰·메뉴 데이터 준비 완료. User Story 구현 시작 가능.

---

## Phase 5: User Story 1 — 모든 화면에서 동일한 레이아웃 골격 (P1) 🎯 MVP (Gate 4)

**Goal**: 상단 Header 영역 + 좌측 Navigation 영역 + 우측 콘텐츠 슬롯을 디자인 시스템 셸로 구성하고, Header 고정 + 영역별 독립 스크롤을 성립시킨다.

**Independent Test**: 서로 다른 두 경로에 접근해 Header/Navigation이 동일하게 렌더링되고 콘텐츠 영역만 달라지는지, 콘텐츠를 스크롤해도 Header가 고정되는지 확인한다.

- [X] T020 [US1] `src/shared/components/layout/AppLayout.tsx`를 삭제하고 `MainContainer > MainHeader + MainNav + MainContent(<Outlet />)` 구조로 재작성한다. 중간 래퍼를 두지 않는다 (`LAY-SYS-MAIN-COMPOSITION`) — 셸의 `100vh` 그리드가 Header 고정과 영역별 독립 스크롤을 성립시킨다 (FR-001, FR-002, FR-004, FR-005, US1-AS1, US1-AS2)
- [X] T021 [US1] `src/shared/components/layout/AppLayout.tsx`의 `MainHeader className`에 GNB 다크 배경(`bg-neutral-800`), `MainNav className`에 LNB 배경(`bg-gray-10`)을 지정한다 — 셸이 배경을 지정하지 않기 때문이며, 이는 컴포넌트 재구현이 아니라 슬롯 채색이다 (research R-005, FR-016)
- [X] T022 [US1] `MainContent`에 `breadcrumb`·`title`을 전달하지 않는다. 58+28px 여백은 컴포넌트 기본 동작이며 Figma에 콘텐츠 영역 정의가 없어 덮어쓰지 않는다 (research R-012-3, FR-002)
- [X] T023 [US1] `src/app/router.tsx`에서 `AppLayout`을 부모 라우트 element로 유지해 자식 라우트 전환 시 언마운트되지 않게 한다 (FR-003, US1-AS2, SC-007)

**Checkpoint**: 셸이 렌더되고 Header 고정 + 내비·본문 독립 스크롤이 성립한다(FR-004, FR-005, US1-AS3, US1-AS4). 이 시점에서 빈 Header/Navigation이라도 MVP로 확인 가능하다.

---

## Phase 6: User Story 2(a) — Header 디자인 시스템 전환 (P1) (Gate 5)

**Goal**: Figma `9:11828`의 Header 구성 요소를 디자인 시스템 컴포넌트와 직접 구현으로 나누어 배치한다.

**Independent Test**: Figma Header 스크린샷과 나란히 놓고 구성·순서·크기를 대조하고, 대응 컴포넌트가 있는 요소가 직접 구현으로 남지 않았는지 확인한다.

**⚠️ 선행 조건**: Phase 2 매핑표 확정(T005~T008), Phase 4 자산(T013)

- [X] T024 [US2] `src/shared/components/layout/Header.tsx`를 삭제하고 좌·중·우 3블록 구조로 재작성한다. 3분할 배치는 `MainHeader`의 `space-between`에 위임한다 (FR-006, US2-AS1)
- [X] T025 [US2] `src/shared/components/layout/Header.tsx`의 검색창을 `SearchInput`으로 구현한다 — `size="medium"`(32px), `customSize={{ width: 220 }}`, controlled `value`/`onChange`, `onSearch` 미연결(검색 동작 범위 외) (FR-006, FR-016, FR-018, US2-AS1, research R-006)
- [X] T026 [US2] `src/shared/components/layout/Header.tsx`의 버전 뱃지를 `Badge color="neutral"`로 구현한다. MCP 문서의 `color` 타입이 파손되어 있으므로 설치본 union을 기준으로 하고 기본값에 의존하지 않는다 (FR-016, FR-018, US2-AS1, research R-007, R-013-2)
- [X] T027 [US2] `src/shared/components/layout/Header.tsx`의 GNB 아이콘 6종(fold, app, setting, alarm, logout, more)과 프로필을 Figma 자산 `<img>` 기반 32px/36px 버튼으로 **직접 구현**한다. 근거: `IconButtonProps.icon`은 54개 고정 union이며 app/alarm/logout/more/프로필 글리프가 없고, 커스텀 SVG를 넘길 prop이 없으며 `className`이 타입에서 제외된다. `Icon`도 prev/next 4종뿐이다 (**research R-008**, FR-017, US2-AS2)
- [X] T028 [US2] `src/shared/components/layout/Header.tsx`의 아이콘·검색창에 hover/active 표현을 만들지 않는다. Figma `Gnb1`의 `state` variant가 `normal` 하나뿐이다 (research R-012-4, FR-015, US2-AS3)
- [X] T029 [US2] `src/shared/components/layout/Header.tsx`의 접기 토글은 표시만 하고 `onClick`을 붙이지 않는다. 두 Figma 노드 어디에도 접힌 LNB 디자인이 없으므로 FR-021의 「정의 없음」 분기가 적용되고, **SC-008은 조건 미충족으로 N/A**다. 이 판정을 소스 주석에 근거와 함께 남긴다 (FR-021, SC-008, research R-012-5)

**Checkpoint**: Header가 Figma 구성과 일치하고, 대응 컴포넌트가 있는 3요소는 모두 디자인 시스템으로 구현되었다.

---

## Phase 7: User Story 2(b) — Navigation 후보 검증 및 전환 (P1) (Gate 6)

**Goal**: `Tree` / `Accordion` 계열을 실제 후보로 검증한 뒤 채택 여부를 결론짓고, 결론에 따라 Navigation을 구현한다.

**Independent Test**: 후보 검증 근거가 문서에 남아 있고, Figma LNB 스크린샷과 행 높이·들여쓰기·상태 표현이 일치하는지 확인한다.

**⚠️ 선행 조건**: Phase 2 매핑표 확정, Phase 4 자산(T014)·데이터(T018)

- [X] T030 [US2] `Tree` 채택 불가 결론을 재확인한다 — `TRE-INTERACTION-EXPAND.02`/`config.autoCollapseOthers` 기본 `true`가 FR-010과 반대, 내장 검색·제목 영역이 Figma에 없음, `TRE-OPT-VIRTUAL` 가상 스크롤이 `<Link>` 기반 라우팅과 충돌, 행 내부 스타일 제어 불가 (**research R-009**, FR-017, US2-AS2)
- [X] T031 [US2] [P] `MultiAccordion`/`Accordion` 채택 불가 결론을 재확인한다 — `MACC-LAYOUT-PANEL`의 테두리 패널 규격이 Figma 44px 무테두리 행과 충돌, `MultiAccordionProps`가 `className`·`style`을 타입에서 제외, `Accordion`(single)은 FR-010 위반, 하위 파트는 `dist/exports/*` 미공개로 import 불가 (**research R-010**, FR-017, US2-AS2)
- [X] T032 [US2] `src/features/navigation/components/PlatformSelector.tsx`를 삭제하고 재작성한다 — 58px, `px 25`, 하단 보더, `플랫폼` 라벨 + 상태 점 10px `#2ae3d4` + `CMP`. **직접 구현** 근거: 좌측 상태 점 + 14px SemiBold 조합에 대응하는 컴포넌트가 없다(`Badge`는 텍스트 라벨 전용, `BDG-LAYOUT-LABEL`) (**plan 매핑표 「LNB 플랫폼 영역」 행**, FR-007, FR-017, US2-AS2)
- [X] T033 [US2] `src/features/navigation/components/NavigationItem.tsx`를 삭제하고 재작성한다 — depth 1은 44px `px 10` + 24px 아이콘 + 우측 chevron, depth 2는 40px `pl 40 / pr 10`, 공통 `radius 4`. **직접 구현** 근거는 T030·T031 (**research R-009, R-010**, FR-007, FR-017, US3-AS1)
- [X] T034 [US2] `src/features/navigation/components/NavigationItem.tsx`에 Figma에 정의된 상태 표현만 구현한다 — normal(`gray/600` Medium), 선택 leaf(`gray/50` 배경 + Bold + `#268eff` + ellipsis), 펼침 그룹(Bold + `gray/900` + chevron open). **hover 표현을 만들지 않는다** — `14:179909`에 hover variant가 없다 (FR-015, US2-AS3, US4-AS1, research R-012-6, data-model 5)
- [X] T035 [US2] `src/features/navigation/components/Navigation.tsx`를 삭제하고 재작성한다 — `PlatformSelector` + 메뉴 목록(`padding 8px 8px 20px`, 항목 간 `gap 4px`) (FR-007, US1-AS1)

**Checkpoint**: Navigation이 Figma 규격대로 렌더된다. 후보 검증 근거가 research에 연결되어 있다.

---

## Phase 8: User Story 3 & 4 — 라우팅·선택·펼침 연결 (P1/P2) (Gate 7)

**Goal**: 메뉴 클릭으로 페이지가 바뀌고, 현재 경로가 Navigation에 반영되며, 펼침 상태가 유지된다.

**Independent Test (US3)**: leaf 클릭 시 주소·콘텐츠가 바뀌고 그룹 클릭 시 펼침/접힘만 일어나는지 확인한다.
**Independent Test (US4)**: 특정 경로로 직접 진입해 대응 메뉴가 선택 상태가 되고 상위 그룹이 펼쳐지는지 확인한다.

- [X] T036 [US3] `src/app/router.tsx`를 수정해 `flattenLeafItems()`가 만든 22개 leaf에서 라우트를 파생시킨다. 라우트 목록을 손으로 따로 관리하지 않는다 (FR-008, FR-022, contracts/routes.md, US3-AS1)
- [X] T037 [US3] `src/app/router.tsx`에 `index` 라우트와 `*` 폴백을 `AppLayout` 자식으로 유지하고 둘 다 `PlaceholderPage`를 렌더한다. 루트는 리다이렉트하지 않는다 — Figma에 기본 진입 화면 정의가 없다 (FR-014, US4-AS3)
- [X] T038 [US3] `src/features/navigation/components/NavigationItem.tsx`에서 leaf는 `<Link to={item.path}>`, 그룹은 `<button aria-expanded>`로 렌더한다. 그룹 클릭은 `onToggle`만 호출하고 이동하지 않는다 (FR-008, FR-009, US3-AS1, US3-AS2)
- [X] T039 [US4] `src/features/navigation/hooks/useMenuActivation.ts`를 삭제하고 재작성한다 — leaf만 후보로 수집, 세그먼트 경계 접두어 일치(`pathname === path || pathname.startsWith(path + '/')`), 최장 경로 1개 선택, 조상 경로 집합 반환 (FR-011, FR-012, data-model 3, US4-AS1, US4-AS2)
- [X] T040 [US4] `src/features/navigation/hooks/useMenuActivation.ts`에서 후보가 없을 때 `activePath = null`, 빈 조상 집합을 반환해 미정의 경로에서도 레이아웃이 정상 동작하게 한다 (FR-014, spec Edge Cases)
- [X] T041 [US3] `src/features/navigation/components/Navigation.tsx`에 `expandedGroups: Set<string>` 지역 상태를 둔다. 여러 페이지가 공유하지 않으므로 Zustand에 두지 않는다 (FR-010, data-model 4, Constitution IV)
- [X] T042 [US3] `src/features/navigation/components/Navigation.tsx`의 그룹 토글이 다른 그룹을 접지 않게 한다 — 다중 펼침 허용 (FR-010, US3-AS3)
- [X] T043 [US4] `src/features/navigation/components/Navigation.tsx`에서 초기 펼침을 현재 경로의 조상으로만 설정하고, 나머지 그룹은 접힌 상태로 시작한다 (FR-013, US4-AS2)
- [X] T044 [US4] `src/features/navigation/components/Navigation.tsx`에서 경로 변경 시 새 조상을 **합집합으로** 더한다(대입 아님). 이펙트가 아니라 렌더 중에 조정해 조상 그룹이 한 프레임 접힌 채 그려지지 않게 한다 (FR-010 + FR-012 동시 충족, data-model 4)

**Checkpoint**: US1~US4 전부 동작한다. 22개 leaf 이동, 다중 펼침 유지, 직접 진입 시 선택·자동 펼침이 성립한다.

---

## Phase 9: 접근성 및 키보드 동작 확인 (Gate 8)

**Purpose**: 이번 범위의 접근성은 "디자인 시스템 컴포넌트가 기본 제공하는 수준 유지"로 한정된다(spec Assumptions, Session 2026-08-31 Q4). 별도 키보드 요구사항을 새로 만들지 않는다.

- [X] T045 `src/features/navigation/components/NavigationItem.tsx`의 시맨틱을 확인한다 — leaf는 `<Link>`(Tab 이동·Enter 활성·새 탭 열기가 브라우저 기본으로 동작), 그룹은 `<button aria-expanded>`(Enter/Space 기본 동작) (FR-008, FR-009)
- [X] T046 [P] `src/features/navigation/components/NavigationItem.tsx`에서 선택된 leaf에 `aria-current="page"`가 붙는지 확인한다 (FR-011, US4-AS1)
- [X] T047 [P] `src/shared/components/layout/Header.tsx`의 아이콘 버튼 7개에 `aria-label`이 있고 장식용 `<img>`에 `alt=""` + `aria-hidden`이 적용됐는지 확인한다 (FR-006)
- [X] T048 [P] `src/features/navigation/components/Navigation.tsx`의 `<nav>`에 접근 가능한 이름이 있는지 확인한다 (FR-007)
- [X] T049 커스텀 키보드 핸들러(화살표 이동, 포커스 트랩 등)를 추가하지 않았음을 확인한다 — 범위 외로 확정된 항목이다 (spec Assumptions)

**Checkpoint**: 기본 시맨틱만으로 Tab·Enter 조작이 성립하며 범위를 넘는 접근성 기능이 추가되지 않았다.

---

## Phase 10: 정적 검증 (Gate 9)

**Purpose**: `package.json`에 실제로 정의된 script만 사용한다.

- [X] T050 `npm run lint`를 실행하고 오류 0으로 만든다 (Constitution 품질 게이트)
- [X] T051 `npm run build`(=`tsc -b && vite build`)를 실행해 타입 오류 0 + 빌드 성공을 확인한다. `any`·`@ts-ignore`·불필요한 non-null assertion으로 오류를 덮지 않는다 (Constitution IV)
- [X] T052 [P] 삭제 대상 8개 파일(T010 목록)이 실제로 제거됐고 어디서도 import되지 않는지 확인한다 (FR-019)
- [X] T053 [P] 이전 Figma 근거(TabCloudit 노드 ID, 0.0.26 버전 언급)가 새 소스 주석에 남아 있지 않은지 확인한다 (plan Complexity Tracking)

**Checkpoint**: 정적 게이트 통과.

---

## Phase 11: 시각 비교 및 마무리 (Gate 10)

**Purpose**: `quickstart.md`의 시나리오 8개를 실행하고 Figma 스크린샷과 대조한다.

- [X] T054 `npm run dev` 실행 후 브라우저 폭 1920px에서 Figma `9:11828` 스크린샷과 Header를 대조한다 — 아이콘 순서(setting→alarm→logout→more), `2.3.7` 뱃지, 검색창 220×32, 배경 `#1f242e` (quickstart S2, SC-002)
- [X] T055 Figma `14:179909`(CMP variant) 스크린샷과 Navigation을 대조한다 — 플랫폼 영역 58px, 1depth 8행 44px, 2depth 40px + `pl 40`, 배경 `#f9f9f9`, 우측 보더 `#e8e8e8` (quickstart S3, SC-002)
- [X] T056 [P] quickstart S1 실행 — 서로 다른 5개 경로에서 Header/Navigation 위치·구성이 동일한지 (SC-001, US1-AS1)
- [X] T057 [P] quickstart S4 실행 — 22개 leaf를 `contracts/routes.md`로 대조하며 이동·선택 표시 확인 (SC-004, US3-AS1)
- [X] T058 [P] quickstart S5 실행 — 두 그룹 동시 펼침 유지, 10회 이동 후에도 펼침·스크롤 위치 보존 (SC-007, US3-AS3)
- [X] T059 [P] quickstart S6 실행 — `/observability/log` 직접 진입·새로고침·뒤로/앞으로에서 선택 + 자동 펼침 (SC-005, US4-AS3)
- [X] T060 [P] quickstart S7 실행 — `/no-such-page`에서 선택 없이 레이아웃 정상, 콘솔 오류 없음 (FR-014)
- [X] T061 [P] quickstart S8 실행 — 모든 그룹을 펼친 상태에서 Navigation만 스크롤, Header 고정, 문서 스크롤바 없음 (FR-004, FR-005, SC-006, US1-AS3, US1-AS4)
- [X] T062 직접 구현으로 남은 요소 100%에 대응 컴포넌트 부재 근거 주석이 소스에 달려 있는지 확인한다 — Header 아이콘(R-008), Navigation 항목(R-009/R-010), 플랫폼 영역(plan 매핑표) (FR-017, SC-003, US2-AS2)
- [X] T063 검증 중 관찰된 R-012 미해결 항목 상태를 `specs/002-layout-redesign/research.md`에 기록한다 — 선택 색이 `#268eff`와 다르면 theme 값 재검토 대상으로 보고(R-012-2), `MainContent` 상단 여백 문제 시 Figma에 콘텐츠 영역 정의 요청(R-012-3), LNB 항목 hover 정의 유무를 디자이너에게 질의(R-012-6). 임의로 결정하지 않는다 (Constitution II)

**Checkpoint**: 명세의 SC-001~SC-008 전부 확인 완료.

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Phase 1 (조사 확정)
   ↓
Phase 2 (매핑표 확정) ⛔ 구현 차단 게이트
   ↓
Phase 3 (재사용/교체 분류)
   ↓
Phase 4 (자산·토큰·데이터)  ← 모든 User Story의 선행 조건
   ↓
Phase 5 (US1 셸)
   ↓
Phase 6 (US2a Header) ──┐
Phase 7 (US2b Navigation)┤→ Phase 8 (US3/US4 라우팅·상태)
   ↓
Phase 9 (접근성) → Phase 10 (정적 검증) → Phase 11 (시각 비교)
```

### 구현 차단 규칙 (사용자 요구)

- **T013 이후의 모든 작업은 T005~T008(매핑표 확정) 완료를 전제로 한다.** 매핑표가 확정되지 않은 상태에서 컴포넌트를 고르면 Constitution I 위반이 조용히 코드에 들어간다.
- 직접 구현 작업(T027, T032, T033, T034)은 각각 T007(부재 근거 확인)에 의존한다. 근거 없이 직접 구현을 시작하지 않는다.

### 세부 의존

- T017 → T018 → T019 (타입 → 데이터 → 대조)
- T018 → T036 (메뉴 데이터 없이는 라우트 파생 불가)
- T020 → T021, T022, T023
- T024 → T025, T026, T027, T028, T029
- T030, T031 → T033 (후보 검증 결론 없이 직접 구현 시작 금지)
- T032, T033 → T035
- T033 → T034, T038
- T039 → T040, T043, T044
- T041 → T042, T043, T044
- Phase 5~8 완료 → Phase 9~11

### User Story Dependencies

- **US1 (P1)**: Phase 4 완료 후 시작. 다른 스토리에 의존하지 않는다. **MVP 경계**
- **US2 (P1)**: Phase 4 완료 후 시작. Header(Phase 6)와 Navigation(Phase 7)로 나뉘며 서로 독립이다
- **US3 (P1)**: US2b(Navigation 컴포넌트) 완료 후 라우팅 연결
- **US4 (P2)**: US3의 메뉴 데이터·컴포넌트에 의존. 선택 표시는 마지막에 붙는다

### Parallel Opportunities

- Phase 1: T002, T003 병렬
- Phase 2: T006, T007 병렬
- Phase 3: T010, T011, T012 병렬
- Phase 4: T013, T014, T015 병렬 (서로 다른 자산 디렉터리)
- Phase 6과 Phase 7은 서로 다른 파일을 건드리므로 인원이 있으면 병렬 가능 (`Header.tsx` vs `features/navigation/**`)
- Phase 9: T046, T047, T048 병렬
- Phase 11: T056~T061 병렬 (읽기 전용 검증)

---

## Parallel Example: Phase 4 (자산 준비)

```bash
Task: "Figma 9:11828에서 GNB 아이콘 8종 다운로드 → src/shared/assets/icons/"
Task: "Figma 14:179909에서 LNB chevron 2종 + 메뉴 아이콘 8종 다운로드 → src/shared/assets/icons/menu/"
Task: "이전 Figma 잔여 자산 제거 → src/shared/assets/icons/"
```

## Parallel Example: Phase 6 + Phase 7 (인원 2명)

```bash
개발자 A: T024~T029  (src/shared/components/layout/Header.tsx)
개발자 B: T030~T035  (src/features/navigation/components/**)
```

---

## Implementation Strategy

### MVP First (Phase 1~5)

1. Phase 1~3: 근거·매핑표·범위 확정 (코드 변경 없음)
2. Phase 4: 자산·토큰·메뉴 데이터
3. Phase 5: 셸 전환 → **여기서 멈추고 검증**. 빈 Header/Navigation이어도 "공통 골격 + 콘텐츠 슬롯 + 독립 스크롤"이라는 사용 가능한 산출물이 나온다
4. quickstart S1, S8로 확인

### Incremental Delivery

1. Phase 5 (US1) → 골격 데모
2. Phase 6 (US2a) → Header 완성, quickstart S2
3. Phase 7 (US2b) → Navigation 표시, quickstart S3
4. Phase 8 (US3/US4) → 이동·선택·펼침, quickstart S4~S7
5. Phase 9~11 → 접근성·정적 게이트·시각 대조

---

## Notes

- 자동화 테스트 작업이 없는 것은 의도적이다. 프로젝트에 테스트 하네스가 없고 명세도 요구하지 않는다. 존재하지 않는 npm script를 만들지 않는다(Constitution 품질 게이트).
- **직접 구현 작업 4건과 부재 근거**: T027 → research R-008 / T032 → plan 매핑표 「LNB 플랫폼 영역」 행 / T033·T034 → research R-009 + R-010. 이 연결이 끊기면 Constitution I 위반이다.
- research R-012의 미해결 6건은 구현 중 임의로 결정하지 않는다. T063에서 관찰 결과만 기록한다.
- ~~Openstack variant 메뉴는 이번 범위에 없다~~ → 2026-09-30 증분(Phase 18~23)에서 보이는 항목만 포함한다(R-015-3). 접힌 그룹 하위는 여전히 만들지 않는다.
- 커밋은 작업 단위 또는 Phase 단위로 한다. Phase 체크포인트마다 멈춰 검증할 수 있다.

---
---

# 증분: Navigation 인터랙션 애니메이션 (2026-09-21)

**Input**: [plan.md](./plan.md) 「증분 계획」, [research.md](./research.md) R-014, [contracts/navigation-motion.md](./contracts/navigation-motion.md), [data-model.md](./data-model.md) 6, [quickstart.md](./quickstart.md) 「증분 검증」

**Tests**: 위와 동일 — 테스트 하네스 없음. 검증은 정적 게이트 + quickstart M-1~M-12 육안 대조.

**Story 매핑**: 이 증분은 spec.md에 새 User Story를 추가하지 않는다. **US2**(레이아웃이 디자인 시스템과 일치한다 / Acceptance Scenario 3 "hover·선택 등 상태가 정의되어 있을 때 상태 표현이 나타난다", FR-015)의 미완 부분을 채운다. 따라서 모든 구현 작업에 `[US2]`를 붙인다.

**독립 테스트 기준**: 002 본구현이 동작하는 상태에서 이 증분만 적용해도, LNB 행의 hover·press·chevron 회전·그룹 펼침 전환이 quickstart M-1~M-12로 단독 검증된다. 라우팅·선택·메뉴 데이터는 건드리지 않으므로 회귀 여부(M-9·M-10·M-12)로 독립성이 확인된다.

**선행 조건**: Phase 5~8(T035~T052) 완료 — LNB 행과 펼침 동작이 이미 동작해야 한다.

---

## Phase 12: 증분 근거 확정 (코드 변경 없음)

**Purpose**: 값을 발명하지 않았음을 작업 착수 전에 고정한다. **이 Phase 통과 전 Phase 13 이후 착수 금지**(Constitution II).

- [X] T064 `specs/002-layout-redesign/research.md` R-014-1의 Figma 재조회 결과(14:179909에 hover/press variant 부재)를 확인하고, 구현 중 Figma를 근거로 인용하지 않을 것을 확정한다
- [X] T065 [P] `specs/002-layout-redesign/research.md` R-014-2 실측표의 6개 수치를 `node_modules/@innogrid/ui/dist/assets/*.css`에서 각각 재확인한다 — hover 배경 `#f2f2f2`/`.2s ease-in-out`, 글자색 `.15s`, chevron `transform .15s ease-in-out`, 펼침 `.25s`, 접힘 `.2s`, `:active`=primary. 어긋나는 값이 있으면 구현하지 말고 research를 먼저 정정한다
- [X] T066 [P] `src/index.css`에 `--color-gray-25`(#f2f2f2), `--color-gray-500`(#666666), `--color-gray-900`(#1a1a1a), `--color-brand`(#268eff)가 이미 존재함을 확인한다. **신규 토큰을 추가하지 않는다**(R-014-2)
- [X] T067 [P] `src/shared/assets/icons/chevron-normal.svg`와 `src/shared/assets/icons/chevron-open.svg`의 fill 값이 각각 `#666666` / `#1A1A1A`로 다름을 확인하고, 단순 회전으로 대체 불가하다는 R-014-4 판단을 확정한다

**Checkpoint**: 모든 전환 수치의 출처가 설치본 CSS로 고정됐다. 발명한 값이 0개다.

---

## Phase 13: chevron 아이콘 기법 전환 (US2)

**Purpose**: `<img>` 2장 교체 → 단일 글리프 mask + `background-color`. 회전과 색을 동시에 transition할 수 있게 만든다(R-014-4, contracts/navigation-motion.md 4).

- [X] T068 [US2] `src/index.css`에 chevron mask 유틸리티 클래스를 추가한다 — `mask`/`-webkit-mask`로 `chevron-normal.svg`를 깔고 `background-color`를 색으로 쓴다. Tailwind 유틸로 `mask-image: url(…)`를 표현할 수 없어 CSS로 둔다(예외 사유를 주석으로 남긴다). **직접 구현 근거: 설치본 `Icon`은 prev/next 4종뿐이라 LNB chevron 글리프가 없다(plan 매핑표 「LNB chevron」 행)**
- [X] T069 [US2] `src/features/navigation/components/NavigationItem.tsx`에서 chevron `<img src={isExpanded ? chevronOpen : chevronNormal}>`를 T068 클래스를 쓰는 `<span aria-hidden>`으로 교체한다. 접힘 `rotate(0)` + `--color-gray-500`, 펼침 `rotate(180deg)` + `--color-gray-900`, `transition: transform 150ms ease-in-out, background-color 150ms ease-in-out`
- [X] T070 [US2] `src/features/navigation/components/NavigationItem.tsx`에서 `chevron-open.svg` import 문을 제거한다
- [X] T071 [US2] `src/shared/assets/icons/chevron-open.svg`를 삭제한다. 다른 참조가 없는지 `chevron-open`으로 전체 검색해 확인한다

**Checkpoint**: 그룹을 펼치고 접을 때 chevron이 **회전하며** 색이 바뀐다. quickstart M-5 전반부, M-6 후반부.

---

## Phase 14: 행 hover / press 전환 (US2)

**Purpose**: LNB 행에 hover·press 시각 피드백을 얹는다. React state를 만들지 않고 CSS 의사 클래스만 쓴다(data-model.md 6).

- [X] T072 [US2] `src/features/navigation/components/NavigationItem.tsx`의 `stateClass` 분기를 contracts/navigation-motion.md 1의 상태 우선순위(active > pressed > hover > ancestor > normal)에 맞춰 재구성한다. **선택된 리프에는 hover 배경을 덧입히지 않는다**(R-014-8-2)
- [X] T073 [US2] `src/features/navigation/components/NavigationItem.tsx`의 공통 `className`에 hover 표현을 추가한다 — 비선택 행 `hover:bg-gray-25`, `normal` 행 글자색 `hover:text-gray-900`, `ancestor` 그룹은 글자색 변화 없음(이미 gray-900)
- [X] T074 [US2] `src/features/navigation/components/NavigationItem.tsx`에 press 표현을 추가한다 — `active:text-brand`. 배경은 hover 배경을 유지하고 scale·리플·그림자는 만들지 않는다(설치본에 규약 없음, contracts 3)
- [X] T075 [US2] `src/features/navigation/components/NavigationItem.tsx`에 전환 선언을 추가한다 — 배경 200ms / 글자색 150ms, 둘 다 `ease-in-out`. duration이 달라 `transition: all`을 쓰지 않는다
- [X] T076 [US2] `src/features/navigation/components/NavigationItem.tsx`의 1depth 메뉴 아이콘 `<img>`에 색 변화를 **주지 않았는지** 확인한다. 다색 글리프라 mask 기법 대상이 아니다(R-014-5)
- [X] T077 [US2] `src/features/navigation/components/NavigationItem.tsx` 상단 JSDoc에서 "hover 표현은 만들지 않는다 — 14:179909에 hover variant가 없다(research R-012-6)" 문단을 R-014 근거 문단으로 교체한다. Figma가 아니라 설치본 실측 규약이 출처임을 명시한다

**Checkpoint**: quickstart M-1~M-4, M-7. 비선택 행 hover 시 배경·글자색이 서서히 바뀌고, 선택 행은 hover에도 선택 표현을 유지하며, 누르면 글자가 `#268EFF`가 된다.

---

## Phase 15: 그룹 펼침 / 접힘 애니메이션 (US2)

**Purpose**: 조건부 언마운트를 grid 전환으로 바꿔 접힘에도 애니메이션이 걸리게 한다(R-014-6, contracts 5, data-model.md 6).

- [X] T078 [US2] `src/features/navigation/components/Navigation.tsx`의 `renderItems`에서 자식 `<ul>`을 **항상 렌더**하도록 바꾸고 `display:grid; overflow:hidden` 래퍼로 감싼다. 자식 `<ul>`에 `min-height:0`을 준다(grid 아이템 기본 `min-height:auto`가 `0fr` 축소를 막는다)
- [X] T079 [US2] `src/features/navigation/components/Navigation.tsx`의 래퍼에 `grid-template-rows`를 펼침 상태와 연결한다 — 펼침 `1fr` / 접힘 `0fr`, 펼침 전환 250ms · 접힘 전환 200ms, 둘 다 `ease-in-out`. duration이 다르므로 상태에 따라 duration을 바꾼다
- [X] T080 [US2] `src/features/navigation/components/Navigation.tsx`의 접힘 상태 래퍼에 `inert`를 부여한다. 접힌 그룹의 링크가 탭 포커스·접근성 트리에 노출되지 않아야 한다(언마운트 시절과 동작 등가)
- [X] T081 [US2] `src/features/navigation/components/NavigationItem.tsx`의 그룹 `<button aria-expanded>`가 그대로 유지되는지 확인한다. `inert`는 `aria-expanded`를 대체하지 않는다
- [X] T082 [US2] `src/features/navigation/components/Navigation.tsx`에서 최초 마운트 시 이미 펼쳐진 조상 그룹이 **애니메이션 없이** 렌더되는지 확인한다. 진입 때 펼쳐지는 연출이 생기면 FR-012의 "자동으로 펼쳐진 상태로 표시"와 어긋난다(quickstart M-10)

**Checkpoint**: quickstart M-5, M-6, M-8, M-9, M-10. 그룹이 부드럽게 펼쳐지고 접히며, 접힌 그룹의 링크에 탭 포커스가 들어가지 않고, 다중 펼침이 유지된다.

---

## Phase 16: prefers-reduced-motion (US2)

**Purpose**: 이번 증분이 도입한 전환만 모션 축소 환경에서 끈다(R-014-7, contracts 6).

- [X] T083 [US2] `src/index.css`에 `@media (prefers-reduced-motion: reduce)` 블록을 추가해 Phase 13~15가 도입한 `transition`/`animation`을 무력화한다. 설치본 컴포넌트의 모션에는 손대지 않는다
- [X] T084 [US2] 모션 축소 환경에서도 색·배경·chevron 회전 각도·펼침 여부의 **결과가 동일**한지 확인한다. 전환 시간만 사라져야 한다(quickstart M-11)

**Checkpoint**: quickstart M-11.

---

## Phase 17: 증분 검증 및 회귀

- [X] T085 저장소 루트에서 `npm run lint`를 실행해 통과시킨다
- [X] T086 저장소 루트에서 `npm run build`(= `tsc -b && vite build`)를 실행해 통과시킨다. 삭제한 `src/shared/assets/icons/chevron-open.svg` 참조가 남아 있으면 여기서 걸린다
- [X] T087 `npm run dev` 실행 후 `specs/002-layout-redesign/quickstart.md` 「증분 검증」 M-1~M-12를 순서대로 수행하고 결과를 같은 파일에 기록한다
- [X] T088 [P] 회귀 확인 — 문서 전체 스크롤바 없음, 1depth 44px / 2depth 40px 행 높이 유지, 리프 링크 22개 · 그룹 8개, 콘솔 오류 0건(mask 미지원 경고 포함)
- [X] T089 [P] DevTools Computed에서 전환 수치를 실측해 `specs/002-layout-redesign/contracts/navigation-motion.md` 표와 대조한다 — 배경 0.2s, 글자색 0.15s, chevron 0.15s, 펼침 0.25s, 접힘 0.2s
- [X] T090 `specs/002-layout-redesign/research.md` R-014-8의 디자이너 확인 3건을 실행 화면 스크린샷과 함께 정리한다. R-012-6이 이 증분으로 해소됐음을 같은 파일에 명시한다

**Checkpoint**: 증분 완료. 게이트 9(lint/build)와 게이트 10(시각 대조)의 증분판이 통과됐다.

---

## 증분 Dependencies

```text
Phase 12 (근거 확정)
   ↓  ← 이 게이트 통과 전 구현 금지
Phase 13 (chevron 기법)   ─┐
Phase 14 (hover/press)    ─┤  13 → 14 는 같은 파일이라 순차
Phase 15 (펼침 애니메이션) ─┤  15 는 다른 파일이라 병렬 가능
                           ↓
Phase 16 (reduced-motion)  ← 13~15가 도입한 전환을 대상으로 하므로 뒤에 온다
   ↓
Phase 17 (검증)
```

**파일 단위 충돌**: Phase 13·14는 둘 다 `NavigationItem.tsx`를 고친다 → **순차**. Phase 15는 주로 `Navigation.tsx`를 고친다 → Phase 13·14와 **병렬 가능**(단 T081은 `NavigationItem.tsx` 확인 작업이라 Phase 14 뒤에 둔다).

## 증분 Parallel Execution

```text
# Phase 12 — 근거 확정
T064 → 이후 T065, T066, T067 동시 실행

# Phase 13~15 — 파일이 갈리는 지점
흐름 A: T068 → T069 → T070 → T071 → T072 → T073 → T074 → T075 → T076 → T077
흐름 B: T078 → T079 → T080 → T082        (흐름 A와 병렬)
합류 후: T081

# Phase 17 — 검증
T087 → 이후 T088, T089 동시 실행
```

## 증분 Implementation Strategy

### MVP (Phase 12~14)

Phase 12~14까지만 해도 사용자가 체감하는 핵심(마우스를 올렸을 때·눌렀을 때의 피드백)이 완성된다. quickstart M-1~M-4, M-7로 단독 검증 가능하다.

### Incremental Delivery

1. Phase 12 → 근거 고정 (코드 0줄)
2. Phase 13 → chevron 회전. 여기서 멈춰도 "클릭 시 화살표가 돈다"는 산출물이 나온다
3. Phase 14 → hover·press. **요청의 핵심이 여기서 충족된다**
4. Phase 15 → 펼침·접힘 전환. 가장 침습적(마운트 규칙 변경)이라 마지막에 둔다
5. Phase 16~17 → 접근성 보정과 검증

### 증분 Notes

- **신규 패키지 0개**. framer-motion 등 애니메이션 라이브러리는 R-014-6에서 기각됐다(Constitution III).
- **신규 디자인 토큰 0개**. 모든 색이 `src/index.css`에 이미 있다(T066에서 확인).
- **hover/press를 React state로 올리지 않는다.** CSS 의사 클래스로 충분하며, state로 만들면 행 30개가 포인터 이동마다 리렌더된다(data-model.md 6).
- **T077은 선택 작업이 아니다.** 기존 주석이 "hover를 만들지 않는다"고 명시하고 있어 고치지 않으면 코드와 구현이 모순된다.
- Phase 15는 접힌 자식을 DOM에 남긴다. `inert`(T080)를 빠뜨리면 접힌 메뉴가 탭 포커스에 노출되는 접근성 회귀가 된다 — 이 증분에서 가장 놓치기 쉬운 지점이다.
- R-014-8의 3건(hover 배경 위계, 선택+hover 표현, press 존재 여부)은 구현 중 임의로 바꾸지 않는다. T090에서 질의 자료만 정리한다.


---
---

# 증분: 플랫폼 전환 CMP ↔ Openstack (2026-09-30)

**Input**: [plan.md](./plan.md) 「증분 계획: 플랫폼 전환」, [research.md](./research.md) R-015, [contracts/platform-switch.md](./contracts/platform-switch.md), [contracts/routes.md](./contracts/routes.md) 「Openstack 플랫폼」, [data-model.md](./data-model.md) 7~10, [quickstart.md](./quickstart.md) 「증분 검증: 플랫폼 전환」

**Tests**: `package.json`에 `test`(`node --test "tests/**/*.test.ts"`)가 존재한다(002 작성 이후 추가). 순수 함수 `resolvePlatform`에만 단위 테스트를 둔다. UI는 quickstart P-1~P-14 육안.

**Story 매핑**: spec.md **US5**(플랫폼을 전환해 해당 플랫폼의 메뉴를 본다, FR-023~FR-035). 구현 작업에 `[US5]`를 붙인다. CMP 회귀 방지 작업은 `[US1]`·`[US3]`(기존 스토리 보존).

**독립 테스트 기준**: 002 본구현 + R-014 증분이 동작하는 상태에서 이 증분만 적용해도 P-1~P-14로 단독 검증되며, CMP 회귀는 P-13으로 확인된다.

**선행 조건**: Phase 5~8 완료(LNB·라우팅 동작). D-1~D-3은 2026-09-30 clarify로 확정 — Phase 19 착수 가능.

**이번 단계 범위**: Phase 18(근거 확정)까지가 문서 단계 산출물이다. Phase 19 이후는 구현 단계에서 실행한다. **이번 요청에서는 소스 코드를 구현하지 않는다.**

---

## Phase 18: 증분 근거 확정 (코드 변경 없음) ⛔ 구현 차단 게이트

**Purpose**: Figma·설치본 근거와 사용자 결정을 고정한다. 통과 전 Phase 19 착수 금지.

- [X] T091 Figma `593:79754`의 열림·닫힘 상태와 패널이 래스터 이미지(`591:78971`)임을 `get_metadata`/`get_design_context`로 확인하고 research R-015-1에 기록한다 (FR-023)
- [X] T092 [P] Figma `591:78943`(Openstack variant)의 **보이는** 항목 인벤토리(1depth 4 / 2depth 6)와 hidden 프레임 목록을 research R-015-3·contracts/routes.md 「Openstack 플랫폼」에 기록한다. 접힌 그룹 하위는 만들지 않는다 (FR-029)
- [X] T093 [P] Figma `591:78892`(CMP variant)가 R-003 표와 동일함을 재확인하고, 현재 `menuTree.ts`와의 차이(003~027 결정)를 R-015-2에 기록한다 (FR-020, FR-026)
- [X] T094 [P] innogrid-ui MCP `DropdownMenu`(`DDM-*`)와 설치본 `exports/overlay.d.ts`·`DropdownMenuContent.css`를 대조해 트리거 위임·그룹 제목·checked·닫힘 규칙·실측 CSS를 R-015-5에 기록한다. `Popover` 기각 사유 포함 (FR-016, FR-018)
- [X] T095 [P] 앱 아이콘 SVG(열림/닫힘 인스턴스)와 `src/shared/assets/icons/gnb-app.svg`의 바이트 동일, Openstack `네트워크` 아이콘과 `menu/network.svg`의 path 동일을 확인해 기록한다 (R-015-1, R-015-3)
- [X] T096 [P] `features/auth/*`(`useLogout`, `RequireAuth`, `returnTo`)를 읽어 플랫폼 전환이 인증 흐름에 영향이 없음을 R-015-8에 기록한다 (FR-035)
- [X] T097 **사용자 결정 D-1**(배포영역 드롭다운: 표시 전용 vs 생략)을 받아 plan 「착수 전 사용자 결정」 표와 contracts/platform-switch.md §4에 결과를 기록한다. → 2026-09-30 clarify: 표시 전용(A). D-2·D-3도 권고안으로 확정
- [X] T098 [P] `tests/` 디렉터리의 기존 테스트 파일 형식(import 방식·`node:test` 사용법)을 확인해 T101의 파일 형태를 정한다

**Checkpoint**: 값·구조를 발명한 항목 0개. 결정 대기 항목은 R-015-9와 plan D-1~D-3에 있다.

---

## Phase 19: Foundational — 플랫폼 모델·메뉴 데이터·토큰·자산 (Blocking Prerequisites)

**Purpose**: 이후 모든 컴포넌트가 의존하는 정적 데이터를 먼저 만든다.

- [X] T099 [P] [US5] `src/features/navigation/model/platform.ts`를 신규 작성한다 — `PlatformId`, `Platform`, `PLATFORMS`(CMP → Openstack 순), `DEFAULT_PLATFORM = cmp`. 값은 data-model 7 표 그대로. `cmp.menuTree`는 기존 `menuTree` import (FR-025, FR-026)
- [X] T100 [P] [US5] `src/features/navigation/model/openstackMenuTree.ts`를 신규 작성한다 — contracts/routes.md 「Openstack 플랫폼」 1:1(그룹 4, 리프 6, 접힌 그룹 3개는 `children: []`). 파일 주석에 Figma 노드·hidden 제외 근거를 남긴다 (FR-029)
- [X] T101 [P] [US5] `src/features/navigation/hooks/usePlatform.ts`를 신규 작성한다 — 순수 함수 `resolvePlatform(pathname)`(세그먼트 경계 접두어 일치, 기본 cmp) + `usePlatform()`(`useLocation` 기반). `tests/navigation/resolvePlatform.test.ts`에 contracts §2 표의 4케이스를 둔다 (FR-027)
- [X] T102 [P] [US5] Figma에서 Openstack 1depth 아이콘 3종(`I591:78949;4772:54290` 컴퓨트, `I591:78962;4772:54282` 스토리지, `I591:78964;4772:54282` 시스템 / 인프라)을 내려받아 `src/shared/assets/icons/menu/compute.svg`·`storage.svg`·`system-infra.svg`로 저장한다. 손으로 그리지 않는다(R-014 자산 규칙). `네트워크`는 기존 `network.svg` 재사용
- [X] T103 [P] [US5] `src/index.css` `@theme`에 `--color-platform-openstack: #ff7500`을 추가한다(출처 주석: Figma `I591:78944;4861:17711;4861:17680`, raw hex). 다른 토큰은 추가하지 않는다
- [X] T104 [P] [US5] `src/pages/NotImplementedPage.tsx`를 신규 작성한다 — 안내 문구 1줄(D-3 권고 `준비 중인 화면입니다.`), handle 없음. 기존 `PlaceholderPage`는 변경하지 않는다 (FR-032)

**Checkpoint**: `npm run build`·`npm run test` 통과. 아직 화면 변화 없음.

---

## Phase 20: User Story 5(a) — Navigation 플랫폼 분기 (P1)

**Purpose**: 경로에 따라 LNB가 플랫폼 트리를 그린다. 전환 UI 없이도 `/openstack` 직접 진입으로 검증 가능.

- [X] T105 [US5] `src/features/navigation/hooks/useMenuActivation.ts`가 대상 트리를 인자로 받도록 바꾼다(`useMenuActivation(items: MenuItem[])`). 알고리즘·주석의 규칙 설명은 그대로 (FR-031)
- [X] T106 [US5] `src/features/navigation/components/PlatformSelector.tsx`에 `platform: Platform` prop을 추가하고 `navLabel`·점 색 클래스(`bg-platform-active` / `bg-platform-openstack`)를 렌더한다. 주석의 "플랫폼 전환 동작·목록은 범위 외 / Openstack 제외" 문구를 R-015 근거로 교체한다 (FR-030)
- [X] T107 [US5] `src/features/navigation/components/Navigation.tsx`에서 `usePlatform()`으로 `platform`을 얻어 `PlatformSelector platform`·`renderItems(platform.menuTree)`·`useMenuActivation(platform.menuTree)`를 연결한다. `expandedGroups`는 초기화하지 않는다(data-model 9). 빈 그룹(`children: []`)이 그룹으로 렌더되는지 확인한다 (FR-029)
- [X] T108 [US5] `src/app/router.tsx`에 Openstack 라우트를 추가한다 — `{ path: 'openstack', element: <NotImplementedPage/> }`, `...flattenLeafItems(openstackMenuTree).map(→ NotImplementedPage, handle 없음)`, `{ path: 'openstack/*', element: <NotImplementedPage/> }`. **`pageElements`·`pageHandles`를 조회하지 않는다.** CMP 라우트 블록은 diff 0 (FR-032, FR-033)

**Checkpoint**: `/openstack/compute/keypair` 직접 진입 → Openstack 메뉴, `키페어` 선택, `컴퓨트` 펼침, `OPENSTACK` + 주황 점, 미구현 안내, breadcrumb 없음. quickstart P-5·P-7·P-8·P-14.

---

## Phase 21: User Story 5(b) — 전환 UI (P1)

**Purpose**: 앱 버튼으로 플랫폼을 바꾼다.

- [X] T109 [US5] `src/features/navigation/components/PlatformSwitcher.tsx`를 신규 작성한다 — contracts/platform-switch.md §1 그대로(`DropdownMenu side="bottom" align="start"`, 그룹 제목 `플랫폼`, `checked`, `onCheckedChange`→`navigate(entryPath)`, 현재 플랫폼 재선택 시 이동 없음). 트리거는 기존 앱 버튼 마크업 + `aria-label="플랫폼 전환"` (FR-023, FR-024, FR-025, FR-028)
- [X] T110 [US5] `src/shared/components/layout/Header.tsx`에 `platformSwitcher?: ReactNode` prop을 추가한다. 있으면 좌측 첫 자리에 렌더, 없으면 기존 앱 버튼(동작 없음)을 그대로 렌더한다. 주석의 "표시 전용 / 클릭 이후 동작 범위 외"에 앱 버튼 예외를 적는다
- [X] T111 [US5] `src/shared/components/layout/AppLayout.tsx`가 `platformSwitcher`를 받아 `Header`에 전달하도록 바꾼다(`onLogout`과 동일 방식)
- [X] T112 [US5] `src/app/AuthenticatedShell.tsx`에서 `<AppLayout onLogout={…} platformSwitcher={<PlatformSwitcher />} />`로 주입한다(shared → features import 금지 규칙 유지)
- [X] T113 [US5] 구현 중 실측 (결과: research R-015-10) — `checked` 항목 클릭 시 `onSelect`도 호출되는지, 패널이 헤더 위에 뜨는지(`zIndex` 필요 여부), 패널 위치(트리거 대비 offset)를 research R-015-10에 기록한다. 필요 시 `zIndex`만 추가한다

**Checkpoint**: 앱 버튼 → 패널(`플랫폼`, CMP 선택, Openstack) → Openstack 선택 → `/openstack` + Openstack 메뉴 → CMP 선택 → `/dashboard/gpu` + CMP 메뉴. quickstart P-2·P-3·P-4·P-10.

---

## Phase 22: 배포영역 드롭다운 (D-1 결정에 따름)

**Purpose**: Openstack LNB의 `LNB_배포영역`(591:78946). **D-1 확정: 표시 전용 → T114 실행, T115 스킵.**

- [X] T114 [US5] (D-1 확정: 표시 전용) `Navigation.tsx`에서 `platform.id === 'openstack'`일 때 `PlatformSelector` 아래에 48px 영역(`p 8px`, 하단 보더 `gray/50`)과 `Select size="medium" placeholder="배포영역을 선택해주세요." options={[]} isDisabled`를 렌더한다. `SelectProps`는 설치본 `.d.ts`에서 `isDisabled`·`placeholder`·`options` 존재를 재확인한다. API 호출 없음 (FR-034)
- [ ] ~~T115~~ [US5] (스킵 — D-1이 생략이 아님) contracts/platform-switch.md §4와 spec FR-034에 "생략, 데이터 출처 확정 후 추가"를 기록한다. 코드 변경 없음

---

## Phase 23: 정적 검증·회귀·시각 대조

- [X] T116 `npm run lint`를 통과시킨다
- [X] T117 `npm run build`(= `tsc -b && vite build`)를 통과시킨다
- [X] T118 `npm run test`를 통과시킨다(T101 테스트 포함)
- [X] T119 (P-7 전체 리로드·P-12 재로그인은 자격 증명 부재로 부분 확인 — quickstart 기록 참조) `npm run dev` 후 quickstart 「증분 검증: 플랫폼 전환」 P-1~P-14를 순서대로 수행하고 결과를 같은 파일에 기록한다
- [X] T120 [P] **CMP 회귀 확인(SC-011)** — 증분 전후 `menuTree.ts` diff 0, CMP 라우트 목록·element·handle 동일, `/dashboard/gpu`·`/network/zone`·`/access/users` 라벨·선택 상태 동일, 문서 전체 스크롤 없음, 콘솔 오류 0
- [X] T121 [P] **SC-012 확인** — Openstack 리프 6개 + `/openstack` + `/openstack/unknown` 모두 `NotImplementedPage`만 렌더(React DevTools 또는 DOM 텍스트로 확인). CMP 페이지 컴포넌트 마운트 0건
- [X] T122 [P] Figma `591:78943` 스크린샷 ↔ `/openstack/compute/keypair` 실행 화면 대조 — 플랫폼 영역 `OPENSTACK`·`#FF7500`, 4 그룹 라벨·아이콘, 6 리프 라벨, 선택 표현. 배포영역은 D-1 결정대로
- [X] T123 [P] Figma `593:79754` 스크린샷 ↔ 열림 상태 대조 — 패널 위치(앱 버튼 아래 좌측), 제목·항목 순서·선택 강조. 래스터 기인 차이는 R-015-9-3에 추가 기록
- [X] T124 R-015-9의 확인 항목 6건과 R-015-10 실측 결과를 디자이너·사용자 질의 자료로 정리한다

**Checkpoint**: 증분 완료. 게이트 9(lint/build/test)·게이트 10(시각 대조) 통과.

---

## 증분 Dependencies

```text
Phase 18 (근거 확정 + D-1 결정)
   ↓  ← 통과 전 구현 금지
Phase 19 (모델·데이터·토큰·자산·안내 페이지)  — 전부 병렬
   ↓
Phase 20 (Navigation 분기 + 라우터)          — T105 → T107, T106 → T107, T108 은 T100·T104 뒤
   ↓
Phase 21 (전환 UI)                          — T109 는 T101·T099 뒤, T110 → T111 → T112
   ↓
Phase 22 (배포영역, D-1 조건부)
   ↓
Phase 23 (검증)
```

**파일 단위 충돌**: T106·T107·T114가 `Navigation.tsx`/`PlatformSelector.tsx`를 만진다 → 순차. T110·T111·T112는 서로 다른 파일이지만 prop 체인이라 순차. T108(router)은 Phase 20 안에서 T105~T107과 병렬 가능.

## 증분 Parallel Execution

```text
# Phase 18
T091 → T092, T093, T094, T095, T096, T098 동시 → T097 (사용자 대기)

# Phase 19 — 전부 병렬
T099 | T100 | T101 | T102 | T103 | T104

# Phase 20
흐름 A: T105 → T106 → T107
흐름 B: T108              (A와 병렬)

# Phase 21
T109 → T110 → T111 → T112 → T113

# Phase 23
T116 → T117 → T118 → T119 → T120 | T121 | T122 | T123 동시 → T124
```

## 증분 Implementation Strategy

### MVP (Phase 18~20)

전환 UI 없이도 `/openstack` 직접 진입으로 "플랫폼별 메뉴"가 동작한다. P-5·P-7·P-8·P-14로 검증 가능하며, 경로 파생 설계(FR-027)가 올바른지 여기서 확인된다.

### Incremental Delivery

1. Phase 18 → 근거·결정 고정 (코드 0줄) — **이번 요청의 산출물은 여기까지**
2. Phase 19 → 데이터·토큰·자산. 화면 변화 없음, 테스트 통과
3. Phase 20 → URL로 Openstack 메뉴 도달
4. Phase 21 → 앱 버튼 전환. **요청의 핵심이 여기서 충족된다**
5. Phase 22 → D-1 결정 반영
6. Phase 23 → 회귀·시각 대조

### 증분 Notes

- **신규 패키지 0개, 신규 store 0개.** 플랫폼은 경로에서 파생한다(R-015-6). Zustand에 플랫폼을 넣으면 뒤로/앞으로와 어긋난다.
- **CMP 트리·`pageElements`·`pageHandles`·상세 라우트·auth 모듈은 diff 0이어야 한다.** T120이 이를 확인한다.
- **Openstack 라우트에 `pageElements`를 절대 조회하지 않는다.** 경로가 다르므로 우연히 매칭될 일은 없지만, 코드 구조로도 막는다(FR-032, SC-012).
- **hidden 레이어·접힌 그룹 하위는 만들지 않는다.** 디자이너가 공개하면 routes.md에 행 추가 + FR-020 차이 기록.
- **플랫폼 컬러 아이콘·패널 세부 규격은 래스터라 검증 불가** → 컴포넌트 기본 표현. SVG를 손으로 그리지 않는다.
- D-1~D-3은 clarify 2026-09-30으로 확정됐다(spec Clarifications 참조). 진입 경로 `/openstack`, CMP 복귀 `/`(복원 없음)도 같은 세션에서 확정.
