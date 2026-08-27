# Tasks: 공통 레이아웃 (Header + Navigation)

**Input**: Design documents from `/specs/001-common-layout/`

**Prerequisites**: [plan.md](./plan.md) (2026-08-27 개정), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/)

**Tests**: 이 프로젝트에는 테스트 러너가 없다. spec에 테스트 요구가 없으므로 테스트 태스크를 생성하지 않는다. 검증은 `npm run build`, `npm run lint`, [quickstart.md](./quickstart.md)의 수동 시나리오로 수행한다.

**Organization**: 태스크는 spec.md의 User Story별로 묶여 있다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 병렬 실행 가능 (다른 파일, 미완료 태스크에 의존하지 않음)
- **[Story]**: 대응하는 User Story (US1~US4)
- 모든 태스크에 정확한 파일 경로를 포함한다

## Path Conventions

단일 프론트엔드 SPA. 소스 루트는 저장소 루트의 `src/`다.

## 이번 태스크 목록의 성격

애플리케이션 골격(라우터, 메뉴 트리, 활성 판정, Header/Navigation 마크업)은 **이미 구현되어 있다**. 이번 작업은 Constitution v1.0.0 Principle I(Design System First)에 맞춰 직접 구현된 UI를 `innogrid-ui` 컴포넌트로 교체하는 **리트로핏**이다. plan.md의 "기존 구현 처리" 표가 파일별 분류의 기준이다.

따라서 태스크는 두 종류로 나뉜다.

- **교체(replace)**: 직접 구현을 innogrid-ui 컴포넌트로 바꾼다
- **검증(verify)**: 2026-08-27 clarification이 현재 코드에 이미 반영되어 있는지 확인한다. 불일치가 나오면 그때 수정한다

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 리트로핏 시작 전 기준선 확보

- [X] T001 기준선 기록 — `npm run lint`와 `npm run build`를 실행해 현재 코드가 오류 없이 통과함을 확인한다. 이후 태스크에서 발생하는 오류가 리트로핏 때문인지 기존 문제인지 구분하기 위한 기준선이다
- [X] T002 현재 innogrid-ui 사용 현황 확인 — `grep -rn "from 'innogrid-ui'" src/`를 실행한다. 현재 결과는 `src/app/providers.tsx`의 **주석 처리된 import 1건**뿐이어야 한다. 이 값이 리트로핏 전 출발점이다

**Checkpoint**: 기준선 확보 완료

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: innogrid-ui 컴포넌트가 테마와 스타일을 갖고 렌더링되기 위한 전제. **이 단계가 끝나기 전에는 어떤 innogrid-ui 컴포넌트도 도입하지 않는다** — Provider 없이 도입하면 테마가 적용되지 않은 상태를 정상으로 오인하게 된다

- [X] T003 `src/app/providers.tsx`에서 `InnogridUIProvider` 활성화 — 파일 상단의 주석 처리된 `import { InnogridUIProvider } from 'innogrid-ui'`와 JSX 주석(`{/* <InnogridUIProvider theme="tabcloudit" language="ko"> */}`)을 실제 코드로 되살린다. `QueryClientProvider` 안쪽에 배치해 children을 감싼다. `theme`과 `language` 값은 `node_modules/innogrid-ui/dist/providers/ThemeProvider/index.d.ts`의 `ThemeProviderProps`(`'cloudit' | 'tabcloudit' | 'secloudit' | 'openstackit' | 'devopsit'`)로 검증된 값이며, Figma 참조 노드의 `Property 1=tabcloudit`과 대응한다 (plan.md 매핑표)
- [X] T004 T003 적용 후 `npm run build`로 타입 검사 — `InnogridUIProviderProps`가 `UseTranslationProviderProps & ThemeProviderProps`이므로 `language` prop의 타입이 맞는지 컴파일러로 확인한다. 오류 발생 시 `node_modules/innogrid-ui/dist/providers/TranslationProvider`의 타입 정의를 읽고 맞춘다. **추측으로 값을 바꾸지 않는다**
- [X] T005 innogrid-ui 스타일 로드 방식 확인 (research.md R-013) — `src/index.css`나 `src/main.tsx`에 innogrid-ui CSS import를 **추가하지 않는다**. 각 컴포넌트 모듈이 자신의 CSS를 직접 import하므로(예: `dist/components/searchInput/index.js` 첫 줄의 `import '../../assets/index15.css'`) Vite가 자동으로 번들에 포함한다. 이 태스크는 별도 import가 불필요함을 확인하고 넘어가는 것이 목적이다

**Checkpoint**: 테마 Provider 배선 완료 — innogrid-ui 컴포넌트 도입 가능

---

## Phase 3: User Story 4 - Header의 구성 요소를 사용한다 (Priority: P2) 🎯 리트로핏 MVP

**Goal**: Header의 검색창과 버전 뱃지를 innogrid-ui 컴포넌트로 교체한다. 이번 리트로핏에서 디자인 시스템 사용이 실제로 발생하는 **유일한 화면 영역**이므로 먼저 처리한다.

**Independent Test**: 개발 서버에서 Header의 검색창과 버전 뱃지가 innogrid-ui 스타일로 렌더링되고, `grep`으로 해당 Tailwind 재구현 마크업이 사라졌음을 확인한다.

**우선순위 조정 근거**: spec.md에서 US4는 P2지만, 이번 작업의 목적이 디자인 시스템 교체이고 교체 대상이 US4 영역에 집중되어 있다. US1~US3는 대부분 검증 태스크다.

- [X] T006 [US4] `src/shared/components/layout/Header.tsx`의 검색창을 `SearchInput`으로 교체 — 현재의 `<div className="flex h-[32px] w-[220px] ... rounded-[100px] border border-neutral-600 ...">` 블록(내부의 `<img src={searchIcon}>`와 `<span>Search</span>` 포함)을 **통째로 제거**하고 `import { SearchInput } from 'innogrid-ui'`로 대체한다. `size={{ width: 220, height: 32 }}`로 Figma의 220×32와 일치시킨다(`SearchInputProps.size`가 `{ width: number | string; height: number | string }` 객체를 허용함을 타입 정의로 확인). `placeholder="Search"`를 지정한다. **기존 마크업을 감싸는 래퍼를 만들지 않는다** (plan.md "억지 Wrapper 금지")
- [X] T007 [US4] `SearchInput`의 범위 외 동작 차단 확인 — `onSearch` prop을 **연결하지 않는다**. 입력은 가능하되 필터링·결과 목록·결과 선택 이동은 이번 범위 밖이다(FR-011, spec.md Session 2026-08-27 clarification). `value`/`onChange`로 지역 상태를 두어 입력만 가능하게 할지, 비제어로 둘지는 구현 시 판단하되 어느 쪽이든 검색 로직은 작성하지 않는다. `src/shared/assets/icons/gnb-search.svg`가 더 이상 참조되지 않으면 import를 제거한다
- [X] T008 [US4] `src/shared/components/layout/Header.tsx`의 버전 뱃지를 `Badge`로 교체 — 현재의 `<span className="flex h-[22px] ... rounded-[20px] border border-neutral-600 ...">2.3.7</span>`를 제거하고 `import { Badge } from 'innogrid-ui'`로 대체한다. `variant="outline"`, `color="neutral"`을 지정한다(`BadgeProps`의 `variant: 'solid' | 'soft' | 'outline' | 'dash'`, `color: 'success' | 'error' | 'warning' | 'info' | 'neutral' | 'stopped'`로 확인됨). `size`는 Figma의 43×22에 가장 가까운 값을 실제 렌더링과 대조해 선택한다
- [ ] T009 [US4] `Badge` 시각 대조 (plan.md 매핑표 비고, quickstart.md 미확정 항목) — 다크 헤더 배경 `#1F242E` 위에서 `Badge`가 Figma 버전 뱃지(보더 `#424957`, 텍스트 `#A5ABB6`)와 일치하는지 개발 서버에서 확인한다. 불일치 시 ① `Badge`의 다른 `variant`/`color` 조합으로 해결 가능한지 먼저 시도하고 ② 그래도 불가능하면 **그 사실과 시도한 조합을 research.md에 기록한 뒤** 직접 구현으로 되돌린다. 근거 기록 없이 직접 구현으로 되돌리지 않는다 (Constitution Principle I)
- [X] T010 [P] [US4] Header 아이콘의 접근성 정리 — 접기 토글·앱 그리드·액션 아이콘 4개는 `IconButton`으로 교체할 수 없다(research.md R-009: `IconButtonProps.icon`이 31개 고정 union이며 해당 글리프가 없고 커스텀 SVG 주입 Prop도 없음). 현재 `<img>`/`<span>` 나열로 되어 있는 것을 `<button type="button">` + `<img>`로 감싸 키보드 접근이 가능하게 한다. **`onClick`은 붙이지 않는다** — 클릭 후 동작은 범위 외다(FR-011, FR-015). 아이콘 SVG 자산은 `src/shared/assets/icons/`의 기존 파일을 그대로 쓴다(R-008)
- [X] T011 [US4] Header hover 상태 확인 — 아이콘과 프로필의 hover 상태 변화가 Figma 정의와 일치하는지 확인한다(FR-011). Figma에 정의가 없는 상태 변화를 임의로 추가하지 않는다

**Checkpoint**: Header가 innogrid-ui 기반으로 동작 — `grep -rn "from 'innogrid-ui'" src/`에 `InnogridUIProvider`, `SearchInput`, `Badge` 3종이 나타난다

---

## Phase 4: User Story 2 - Navigation으로 페이지를 이동한다 (Priority: P1)

**Goal**: Navigation 메뉴 항목의 직접 구현 근거를 확정하고, 아이콘 주입 방식을 정리한다. 이동 동작 자체는 이미 구현되어 있으므로 clarification 반영 여부를 검증한다.

**Independent Test**: leaf 메뉴 클릭 시 경로가 바뀌고 콘텐츠가 교체되며, 그룹 메뉴 클릭 시 펼침만 일어나고 경로가 변하지 않는다.

- [X] T012 [US2] `src/features/navigation/components/NavigationItem.tsx`의 아이콘 주입 방식 교체 (research.md R-012) — 현재의 `dangerouslySetInnerHTML={{ __html: item.icon }}` 방식을 제거하고, `src/shared/assets/icons/menu/`에 이미 커밋된 14종 SVG를 정적 `import`해 `<img>`로 렌더링한다. Header가 이미 같은 방식을 쓰고 있어 프로젝트 내 아이콘 렌더링 방식이 하나로 통일된다
- [X] T013 [US2] T012에 맞춰 `src/features/navigation/types/menu.ts`와 `src/features/navigation/model/menuTree.ts` 수정 — `MenuItem.icon`의 타입을 raw SVG 문자열에서 import된 자산 URL(`string`)로 바꾸고, `menuTree.ts`가 `import dashboardIcon from '../../../shared/assets/icons/menu/dashboard.svg'` 형태로 자산을 참조하게 한다. `depth`가 `1`인 항목에만 아이콘이 존재하는 현재 규칙은 유지한다. T012에 의존
- [X] T014 [US2] 상위 메뉴 클릭 동작 검증 (FR-007, FR-009, spec.md Session 2026-08-27 clarification) — `NavigationItem.tsx`에서 `item.children`이 있는 항목이 `<button>`으로 렌더링되어 `onToggle`만 호출하고 `<Link>`로 이동하지 않는지 확인한다. leaf 항목만 `<Link to={item.path}>`로 렌더링되는지 확인한다. **현재 코드는 이미 이 규칙을 따르고 있으므로 변경이 아니라 확인이 목적이다.** 불일치 발견 시 수정한다
- [X] T015 [US2] leaf 1depth 항목 동작 확인 — Figma `4784:58811`에 대응하는 하위 메뉴 없는 1depth 항목이 `menuTree.ts`에서 `children` 없이 정의되어 클릭 시 바로 이동하는지 확인한다(FR-007). `contracts/routes.md`의 트리와 대조한다
- [X] T016 [US2] 그룹 항목의 라우트 미등록 확인 — `src/app/router.tsx`가 `flattenLeafItems()`로 leaf만 라우트로 등록하는지 확인한다. 그룹에 경로가 부여되면 FR-007 위반이다. **현재 코드는 이미 leaf만 파생하고 있다**

**Checkpoint**: 메뉴 이동 규칙이 clarification과 일치하고 아이콘 렌더링 방식이 통일됨

---

## Phase 5: User Story 3 - 현재 위치를 Navigation에서 확인한다 (Priority: P2)

**Goal**: 활성 상태와 초기 펼침 상태가 2026-08-27 clarification과 일치함을 확인한다.

**Independent Test**: 3depth 경로로 직접 진입했을 때 해당 항목만 선택 상태이고 그 조상 그룹만 펼쳐져 있으며 나머지 13개 그룹은 접혀 있다.

- [X] T017 [US3] 초기 펼침 상태 검증 (FR-009, FR-014, spec.md Session 2026-08-27 clarification) — `src/features/navigation/components/Navigation.tsx`의 `useState<Set<string>>(() => new Set(ancestorPaths))`가 "모든 그룹 접힘 + 현재 위치의 조상만 펼침"을 만족하는지 확인한다. **현재 코드는 이미 이 규칙을 따른다.** Figma가 모든 그룹이 펼쳐진 형태(3374px)로 그려진 것은 초기 상태 지정이 아님을 코드 주석에 명시한다
- [X] T018 [US3] 활성 판정 검증 (FR-008, SC-003) — `src/features/navigation/hooks/useMenuActivation.ts`가 leaf 후보 중 경로가 가장 긴 하나만 반환하고, 세그먼트 경계 검사(`pathname === itemPath || pathname.startsWith(itemPath + '/')`)를 포함하는지 확인한다. 그룹은 활성 대상이 아니다(R-005). **현재 구현은 이미 두 조건을 만족한다**
- [X] T019 [US3] 다중 펼침 유지 검증 (FR-009) — `Navigation.tsx`의 경로 변경 시 조정 로직이 `setExpandedGroups(new Set([...expandedGroups, ...ancestorPaths]))`처럼 **합집합**으로 동작해 사용자가 직접 펼친 그룹이 접히지 않는지 확인한다
- [X] T020 [US3] 활성/hover 색상이 research.md R-004 확정값과 일치하는지 확인 — `NavigationItem.tsx`의 `stateClass` 분기(leaf 활성 `bg-gray-50 text-brand font-bold`, 조상 그룹 `text-gray-900 font-bold`, 기본 `text-gray-600`)와 `src/index.css` `@theme` 토큰을 Figma와 대조한다. R-004에 미확정 값이 남아 있으면 임의 색을 지정하지 않는다(FR-012)

**Checkpoint**: 현재 위치 표시가 clarification과 일치

---

## Phase 6: User Story 1 - 모든 화면에서 동일한 레이아웃 골격을 본다 (Priority: P1)

**Goal**: 앱 셸이 유지되고 스크롤 소유 구조가 정상 동작함을 확인하며, 향후 디자인 시스템 셸 도입 지점을 명시한다.

**Independent Test**: 서로 다른 두 경로에서 Header/Navigation이 동일하게 렌더링되고 콘텐츠 영역만 바뀌며, body 세로 스크롤이 발생하지 않는다.

- [X] T021 [US1] `src/shared/components/layout/AppLayout.tsx`에 디자인 시스템 셸 교체 지점 주석 추가 (research.md R-010) — 현재의 Tailwind 셸이 `innogrid-ui`에 대응 컴포넌트가 없어서 직접 구현된 것임을 명시하고, 설치본이 `MainContainer` / `MainHeader` / `MainNav` / `MainContent`를 export하는 버전으로 올라가면 이 파일이 교체 대상임을 기록한다. **지금 해당 컴포넌트를 import하지 않는다** — 0.0.26에 존재하지 않아 컴파일되지 않는다
- [X] T022 [US1] 스크롤 소유 구조 검증 (FR-018, SC-007) — `AppLayout.tsx`의 루트 `h-screen overflow-hidden flex flex-col`, 하단 행 `flex-1 min-h-0 flex`, `<main>`의 `min-h-0 flex-1 overflow-y-auto`, `Navigation`의 `overflow-y-auto`가 모두 유지되고 있는지 확인한다. `min-h-0`이 빠지면 스크롤이 부모로 샌다
- [X] T023 [US1] 레이아웃 유지 검증 (FR-006, SC-005) — 라우트 전환 시 `AppLayout`이 언마운트되지 않아 Navigation의 스크롤 위치와 펼침 상태가 보존되는지 개발 서버에서 확인한다
- [X] T024 [US1] 숨김 노드 미렌더링 확인 (SC-001) — Figma에서 `hidden=true`인 `LNB_배포영역`(`4803:46465`)에 대응하는 UI가 화면에 존재하지 않는지 확인한다

**Checkpoint**: 셸 구조와 스크롤 동작이 spec을 만족

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: plan.md "검증 계획" 전 항목 수행 및 잔여 과제 기록

- [X] T025 디자인 시스템 사용 검증 — `grep -rn "from 'innogrid-ui'" src/`를 실행해 `src/app/providers.tsx`(`InnogridUIProvider`)와 `src/shared/components/layout/Header.tsx`(`SearchInput`, `Badge`)가 나타나는지 확인한다 (quickstart.md "디자인 시스템 사용 검증")
- [X] T026 중복 직접 구현 부재 검증 — 다음 세 명령의 결과가 모두 비어 있어야 한다: `grep -n "rounded-\[100px\]" src/shared/components/layout/Header.tsx`, `grep -n "rounded-\[20px\]" src/shared/components/layout/Header.tsx`, `grep -rn "dangerouslySetInnerHTML" src/`. 각각 검색창 pill 재구현, 버전 뱃지 재구현, 아이콘 raw SVG 주입이 제거되었음을 뜻한다
- [ ] T027 [P] Figma 레이아웃 대조 (FR-002, FR-003, SC-006) — 개발 서버에서 Header 높이 60px, Navigation 폭 248px, 1·2·3depth 높이 44·40·38px, 2·3depth 좌측 패딩 40px, 3depth 대시 8×1.5px를 실측해 research.md R-003 표와 대조한다
- [ ] T028 [P] 범위 외 동작 미발생 확인 (FR-011, FR-012, FR-015, FR-017) — 접기 토글 클릭 시 레이아웃 불변, Header 아이콘 클릭 시 패널·이동 없음, 검색창 입력 시 메뉴 필터링·결과 목록 없음, 플랫폼 영역 클릭 시 아무 일도 일어나지 않음을 확인한다
- [X] T029 정적 검증 — `npm run lint`와 `npm run build`를 실행해 오류 0건을 확인한다. T001의 기준선과 비교한다
- [ ] T030 [P] quickstart.md 수동 시나리오 1~12 전체 수행 — 시나리오 11(innogrid-ui 스타일 로드)과 12(테마 적용)는 이번 리트로핏에서 신설된 항목이다
- [X] T031 잔여 과제 기록 — 다음 세 항목을 research.md 또는 후속 이슈로 남긴다: ① 사내 npm 레지스트리 인증(401) 해결 후 `MainContainer` 포함 버전 확인 및 셸 교체(R-010), ② Pretendard 폰트 적용 방식 확정(로컬 웹폰트 커밋 vs 패키지 설치 — 패키지 설치는 CLAUDE.md 2장에 따라 사용자 승인 필요), ③ T009에서 `Badge` 시각 불일치가 확인된 경우 그 내용

---

## Dependencies

### Phase 의존성

```text
Phase 1 (Setup)
    ↓
Phase 2 (Foundational — InnogridUIProvider)   ← 모든 innogrid-ui 도입의 전제
    ↓
Phase 3 (US4 — Header 교체)   ← 실제 디자인 시스템 교체가 일어나는 유일한 단계
    ↓
Phase 4 (US2) ─┐
Phase 5 (US3) ─┼→ 서로 독립. 순서 무관
Phase 6 (US1) ─┘
    ↓
Phase 7 (Polish)
```

Phase 4·5·6은 서로 독립적이다. Phase 3만 Phase 2에 강하게 의존한다 — Provider 없이 `SearchInput`/`Badge`를 넣으면 테마가 빠진 렌더링을 정상으로 오인한다.

### 태스크 의존성

- T004 → T003
- T007 → T006 (같은 파일의 같은 블록)
- T009 → T008
- T013 → T012 (아이콘 타입 변경이 주입 방식 변경에 종속)
- T026 → T006, T008, T012 (제거 대상이 실제로 사라져야 검증이 통과)
- T029 → 모든 코드 변경 태스크
- T031 → T009

### 같은 파일을 만지는 태스크 (병렬 금지)

- `src/shared/components/layout/Header.tsx`: T006, T007, T008, T010, T011 — 순차 실행
- `src/features/navigation/components/NavigationItem.tsx`: T012, T014, T020 — 순차 실행
- `src/features/navigation/components/Navigation.tsx`: T017, T019, T022 — 순차 실행

## Parallel Execution Examples

**Phase 3 내부**: T010(아이콘 접근성)은 T006~T009와 같은 파일이므로 `[P]`가 붙어 있어도 **파일 단위로는 순차 실행**해야 한다. `[P]`는 논리적 독립성을 뜻하며, 같은 파일 동시 편집을 허용하지 않는다.

**Phase 4·5·6 병렬**: Phase 3 완료 후 세 Phase를 동시에 진행할 수 있다. 다만 Phase 4의 T012·T013과 Phase 5의 T020이 모두 `NavigationItem.tsx`를 만지므로 이 세 태스크는 순차로 묶는다.

**Phase 7 병렬**: T027(Figma 대조), T028(범위 외 동작), T030(quickstart)은 서로 다른 검증 활동이므로 동시에 수행할 수 있다.

## Implementation Strategy

### 리트로핏 MVP

**Phase 1 → Phase 2 → Phase 3**까지가 최소 산출물이다. 이 시점에 Constitution Principle I의 핵심 요구(innogrid-ui 우선 사용, MCP 확인 컴포넌트만 사용, 중복 직접 구현 제거)가 화면에서 실제로 충족된다.

Phase 4~6은 대부분 검증 태스크이며 clarification 반영 여부를 확인하는 성격이다. Phase 4의 T012·T013(아이콘 주입 방식)만이 실제 코드 변경을 수반한다.

### 증분 전달

1. **1차**: Phase 1~3 — Header가 디자인 시스템 기반으로 동작. `grep`으로 검증 가능
2. **2차**: Phase 4 — 아이콘 렌더링 방식 통일, 메뉴 이동 규칙 확정
3. **3차**: Phase 5~6 — 활성 상태·셸 구조 검증
4. **4차**: Phase 7 — 전체 검증 및 잔여 과제 기록

### 중단 지점

Phase 3의 T009에서 `Badge` 시각 불일치가 확인되면 임의로 직접 구현으로 되돌리지 말고 **시도한 조합과 함께 기록한 뒤 판단을 요청한다**. Constitution Principle I은 직접 구현을 "적절한 컴포넌트가 없음을 확인한 경우"로만 허용하며, 색이 안 맞는다는 이유만으로는 그 조건을 충족하지 않을 수 있다.
