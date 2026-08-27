# Implementation Plan: 공통 레이아웃 (Header + Navigation)

**Branch**: `001-common-layout` | **Date**: 2026-08-27 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-common-layout/spec.md`

**개정 사유**: Constitution v1.0.0의 **Principle I. Design System First**가 제정되어, 기존 계획(2026-08-26)의 전면 직접 구현 방식이 더 이상 유효하지 않다. 이 계획은 innogrid-ui MCP 조사 결과를 근거로 Header/Navigation을 디자인 시스템 기반으로 재구성한다.

## Summary

애플리케이션 전 화면이 공유하는 셸(Header + Navigation + 콘텐츠 영역)을 구현한다. 기존 구현은 전부 Tailwind 직접 구현이며 `innogrid-ui`를 단 한 줄도 사용하지 않는다. 이번 계획은 innogrid-ui MCP와 설치본 타입 정의로 **실재가 확인된** 컴포넌트로 교체하고, 대응 컴포넌트가 없는 영역만 근거를 명시해 직접 구현한다.

라우팅 동작(`createBrowserRouter` 중첩 라우트, 리프 파생 라우트, `<Outlet />`)과 메뉴 활성 판정 로직(`useMenuActivation`)은 정상 동작하며 디자인 시스템과 무관하므로 유지한다.

## MCP 조사 결과 (구현 전 필수 단계)

### Figma MCP

| 대상 | node-id | 확인 결과 |
|---|---|---|
| Header | `4766:58566` | `Property 1=tabcloudit, theme=off`, 1000×60. 좌측 프레임(접기 토글 + 앱 그리드 아이콘 32×32 2개, 솔루션 로고 157×22, 버전 뱃지 43×22), 중앙 `GNB_메뉴 검색창` 220×32, 우측 액션 아이콘 32×32 4개 + `GNB_프로필` 36×36 |
| Navigation | `4784:59106` | `Property 1=cmp`, 248×3374. 최상단 `LNB_연동 클라우드` 248×58, 이하 `LNB_Tabcloudit` 3316px. 1depth 44px ×14, 2depth 40px, 3depth 38px |
| Navigation 계층 | 동일 | 최대 3depth. `4784:58811`은 하위 프레임이 없는 leaf 1depth |
| 숨김 노드 | `4803:46465` | `LNB_배포영역` `hidden=true` — 렌더링 대상 아님 |
| 활성/Hover 상태 | — | LNB 항목의 normal/hover/click 상태는 [research.md](./research.md) R-004에 기록된 값 사용 |
| Dropdown / Tooltip / Divider / Button | — | **참조 노드에 정의 없음.** Header 아이콘의 클릭 후 패널, 툴팁, 구분선, 버튼 컴포넌트는 `4766:58566`·`4784:59106` 어디에도 나타나지 않는다. FR-011·FR-017에 따라 범위 외 |
| Badge | `4817:62011` | `GNB_솔루션 버전` 43×22 — 유일한 뱃지형 요소 |
| Content 영역 | — | 참조 노드는 Header/Navigation만 정의한다. 콘텐츠 영역 디자인은 범위 외(FR-013) |

### innogrid-ui MCP

문서 사이트: `사내 문서 서버` — 46개 컴포넌트, 7개 카테고리(Actions / Data Display / Navigation / Feedback / Data Input / Layout / Chart).

**핵심 충돌 (해소됨)**: MCP 문서에는 `Layout` 컴포넌트군(`MainContainer`, `MainHeader`, `MainNav`, `MainContent`)이 존재하며, 그 명세 `LAY-LAYOUT-MAIN-SHELL` / `LAY-LAYOUT-MAIN-NAV` / `LAY-LAYOUT-MAIN-CONTENT`는 FR-001·FR-005·FR-018을 그대로 충족한다. 그러나 **설치된 `innogrid-ui@0.0.26`의 `dist/main.d.ts`에는 이 컴포넌트들이 export되어 있지 않다**(`Tree`도 없음). 문서 사이트가 설치본보다 최신 버전을 기준으로 작성되어 있다. 사내 npm 레지스트리는 인증 실패(401)로 버전 목록을 확인할 수 없었다.

**사용자 결정(2026-08-27)**: 검증 가능한 설치본 `0.0.26`을 기준으로 계획한다. 레이아웃 셸 도입은 후속 과제로 남긴다([research.md](./research.md) R-010).

따라서 이 계획의 컴포넌트 매핑은 **`node_modules/innogrid-ui/dist/main.d.ts`에 실제로 export된 항목만** 사용한다. MCP 문서만 있고 설치본에 없는 컴포넌트는 "없음"으로 처리한다.

설치본 0.0.26의 관련 export (실측):

- 레이아웃: `Flex`
- Actions: `Button`, `IconButton`, `DropdownMenu`, `Modal`, `SelectButton`
- Data Display: `Accordion`, `MultiAccordion`, `Badge`, `Icon`, `Tooltip`, `Skeleton`, `Table`, `Toast`
- Data Input: `Input`, `SearchInput`, `Select`, `Checkbox`, `Switch` 외
- Navigation: `BreadCrumb`, `Pagination`, `Stepper`, `Tabs`
- Provider: `InnogridUIProvider` (`theme: 'cloudit' | 'tabcloudit' | 'secloudit' | 'openstackit' | 'devopsit'`)
- 부재 확인: `MainContainer`, `MainHeader`, `MainNav`, `MainContent`, `LoginContainer`, `ErrorContainer`, `Tree`, `SideMenu` — 전부 0건

## Figma → innogrid-ui Component Mapping

컴포넌트 이름·Props·Variant는 모두 `dist/main.d.ts` 타입 정의와 innogrid-ui MCP 문서에서 확인한 값이다. 추측한 항목은 없다.

| Figma 요소 | innogrid-ui | 사용 방식 | 비고 |
|---|---|---|---|
| 앱 셸 (Header + Nav + Content 그리드) | **없음** (0.0.26) | `div` + Tailwind flex | 문서에는 `MainContainer/MainHeader/MainNav/MainContent`가 있으나 설치본에 미포함. Constitution Principle I가 허용하는 "구조적 레이아웃" 범위 |
| Header 좌우 배치 컨테이너 | `Flex` | `FlexProps`: `flexDirection`, `alignItems`, `justifyContent`, `gap` | 순수 레이아웃 컨테이너. Tailwind flex로도 동일하므로 **중첩 최소화를 위해 `div`+Tailwind 사용**하고 `Flex`는 채택하지 않는다 (R-011) |
| 접기 토글 아이콘 (`GNB_아이콘`) | **없음** | `<button>` + Figma SVG | `IconButtonProps.icon`은 31개 고정 union(`check`/`close_bk`/`search`/`edit` 등)이며 접기·앱그리드·설정·알림·로그아웃·더보기 아이콘이 **없다**. 커스텀 SVG를 넘길 Prop도 없다 |
| 앱 그리드 아이콘 | **없음** | 〃 | 〃 |
| 솔루션 로고 | **없음** | `<img>` + Figma SVG | 로고 컴포넌트 미제공 |
| 버전 뱃지 (`GNB_솔루션 버전`) | `Badge` | `BadgeProps`: `variant='outline'`, `color='neutral'`, `size` | MCP 명세: "짧은 텍스트로 상태·분류·속성을 전달하는 보조 라벨" — 버전 표기는 속성 라벨에 해당. **다크 헤더 배경에서의 대비는 구현 중 Figma와 시각 대조 필요**(T-검증 항목) |
| 메뉴 검색창 (`GNB_메뉴 검색창`) | `SearchInput` | `SearchInputProps`: `size="m-medium"`(240×32 프리셋), `placeholder`, `value`, `onChange` | 높이는 Figma 32px와 일치, 폭은 +20px. **`size`에 객체를 넘기면 안 된다** — 설치본이 그 값을 내부 `<input>`에만 적용하고 wrapper는 `data-size="[object Object]"`가 되어 크기 CSS가 매칭되지 않는다(R-016). `onSearch`는 **연결하지 않는다**(FR-011) |
| 액션 아이콘 4개 (설정·알림·로그아웃·더보기) | **없음** | `<button>` + Figma SVG | `IconButton.icon` union에 해당 아이콘 없음 (위와 동일 근거) |
| 프로필 (`GNB_프로필`) | **없음** | `<span>` + Figma SVG | 아바타·프로필 컴포넌트 미제공 |
| Header 아이콘 툴팁 | `Tooltip` | `TooltipProps`: `content`, `trigger`, `side` | **Figma 참조 노드에 툴팁 정의가 없다.** 컴포넌트는 존재하나 이번 범위에서 사용하지 않는다(FR-012) |
| Header 액션 드롭다운 | `DropdownMenu` | `DropdownMenuProps`: `menus`, `open`, `side`, `align` | **Figma에 드롭다운 정의 없음.** 컴포넌트는 존재하나 이번 범위 제외(FR-011) |
| 플랫폼 선택 영역 (`LNB_연동 클라우드`) | **없음** | `div` + Figma SVG/텍스트 | 전환 동작 미정의(FR-017). `Select`/`DropdownMenu`를 쓰면 Figma에 없는 인터랙션을 추가하게 된다 |
| Navigation 메뉴 항목 (1/2/3depth) | **없음** | `<button>`(그룹) / `<Link>`(leaf) + Tailwind | `MultiAccordion` 명세가 **"전체 화면 탐색·긴 폼 입력 등 지속 스크롤이 주된 목적일 때"를 명시적 비권장**으로 규정한다. `Tree`는 설치본에 없다. 근거 있는 직접 구현 |
| Navigation 펼침/접힘 | **없음** | 지역 `useState` + Tailwind | 위와 동일 근거 |
| Navigation 활성 상태 | **없음** | Tailwind 상태 클래스 | 위와 동일 근거 |
| 구분선 (Divider) | **없음** | Tailwind `border-b` | Figma에 Divider 컴포넌트 요소 자체가 없다. LNB 플랫폼 영역 하단 보더뿐 |
| Button | — | — | **Figma 참조 노드에 버튼 요소가 없다.** `Button`은 존재하나 이번 범위에서 배치할 곳이 없다 |
| Content 영역 | **없음** (0.0.26) | `<main>` + `<Outlet />` | `MainContent`가 설치본에 없다 |
| 전역 테마 | `InnogridUIProvider` | `theme='tabcloudit'`, `language='ko'` | Figma의 `Property 1=tabcloudit`와 정확히 대응. **현재 주석 처리되어 있어 innogrid-ui 컴포넌트가 테마 없이 렌더링된다 — 반드시 활성화** |

**직접 구현 정당화 요약**: 직접 구현 대상은 (a) 설치본 0.0.26에 컴포넌트가 부재하거나, (b) 컴포넌트는 있으나 Figma가 요구하는 아이콘을 렌더링할 API가 없거나(`IconButton`), (c) 해당 컴포넌트 명세가 이 용도를 비권장으로 규정한(`MultiAccordion`) 경우로 한정된다. 셋 다 Constitution Principle I의 "innogrid-ui에 적절한 컴포넌트가 없음을 확인한 경우"에 해당한다.

## Technical Context

**Language/Version**: TypeScript ~6.0.2, React 19.2

**Primary Dependencies**: Vite 8, Tailwind CSS 4(`@tailwindcss/vite`), React Router 7, TanStack Query 5, Zustand 5, `innogrid-ui@0.0.26`

**Storage**: N/A — 서버 데이터 없음(FR-013, FR-017)

**Testing**: 테스트 러너 없음. `package.json` 실제 스크립트는 `dev`, `build`, `lint`, `preview`. 검증은 `npm run build`(tsc -b 포함) + `npm run lint` + [quickstart.md](./quickstart.md) 수동 시나리오

**Target Platform**: 데스크톱 브라우저. 반응형 정의 없음(spec Edge Cases)

**Project Type**: 단일 프론트엔드 SPA

**Performance Goals**: 라우트 전환 시 Header/Navigation 리렌더 없음(SC-005)

**Constraints**: body 세로 스크롤 없음. Navigation 자체 스크롤로 마지막 메뉴 도달(SC-007). Figma 미정의 요소·인터랙션 추가 금지(FR-012)

**Scale/Scope**: 1depth 14개, 2depth 49개, 3depth 16개(총 79개, 리프 60개)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

기준: `.specify/memory/constitution.md` v1.0.0 (2026-08-27 제정).

| 원칙 | 평가 | 결과 |
|---|---|---|
| **I. Design System First** | innogrid-ui MCP와 설치본 타입 정의를 모두 조회했다. 매핑표에 확인된 컴포넌트만 기재했고 추측한 이름·Prop은 0건. 대응 컴포넌트가 없는 항목은 "없음"으로 명시하고 근거를 달았다. 기존 위반 코드(전면 Tailwind 직접 구현)는 유지가 아니라 교체 대상으로 분류했다 | **통과** |
| I - Tailwind 사용 범위 | Tailwind는 셸 그리드·flex·스크롤 영역·간격에만 사용한다. `SearchInput`/`Badge`가 제공하는 디자인을 Tailwind로 복제하지 않는다 | **통과** |
| **II. Spec-Driven Development** | 모든 구현 항목이 FR에 대응한다. 문서·설치본 버전 충돌은 임의 판단하지 않고 사용자 결정을 받았다 | **통과** |
| **III. Reuse Before Creation** | 기존 `useMenuActivation`·`menuTree`·`router.tsx`를 재사용한다. 신규 패키지 설치 0건 | **통과** |
| **IV. Type Safety / Error Handling** | `MenuItem` 타입 유지. `any`·`@ts-ignore` 0건. `dangerouslySetInnerHTML` 사용처는 R-012에서 재검토 | **조건부 통과** |
| **V. Minimal Change Scope** | 변경 범위는 `Header.tsx`, `PlatformSelector.tsx`, `providers.tsx`, `NavigationItem.tsx`(부분), `AppLayout.tsx`(부분). 라우터·메뉴 트리·활성 판정 로직은 건드리지 않는다 | **통과** |

**Post-Phase 1 재평가**: 매핑표와 기존 구현 분류 확정 후 재확인. 신규 위반 없음. Principle IV 조건부 항목은 R-012에서 해소.

## 기존 구현 처리

| 파일 | 분류 | 조치 |
|---|---|---|
| `src/app/router.tsx` | **재사용 가능** | 변경 없음. 리프 파생 라우트·중첩 구조 모두 정상 |
| `src/features/navigation/model/menuTree.ts` | **재사용 가능** | 변경 없음. Figma 메뉴 트리 상수 |
| `src/features/navigation/types/menu.ts` | **재사용 가능** | 변경 없음 |
| `src/features/navigation/hooks/useMenuActivation.ts` | **재사용 가능** | 변경 없음. FR-008·FR-010·FR-014 판정 로직, 디자인 시스템 무관 |
| `src/pages/PlaceholderPage.tsx` | **재사용 가능** | 변경 없음 |
| `src/app/providers.tsx` | **innogrid-ui로 교체 필요** | `InnogridUIProvider` 주석 해제. `theme='tabcloudit'`, `language='ko'`는 타입 정의로 검증됨 |
| `src/shared/components/layout/Header.tsx` | **innogrid-ui로 교체 필요** | 검색창 → `SearchInput`, 버전 뱃지 → `Badge`. 아이콘·로고·프로필은 대응 컴포넌트 부재로 유지하되 `<img>` 나열을 접근 가능한 `<button>`으로 정리 |
| `src/features/navigation/components/Navigation.tsx` | **재사용 가능(부분 수정)** | 구조 유지. 초기 펼침 상태를 spec 2026-08-27 clarification(전부 접힘 + 조상만 펼침)에 맞춰 확인 |
| `src/features/navigation/components/NavigationItem.tsx` | **재사용 가능(부분 수정)** | 대응 컴포넌트 부재가 확인되어 직접 구현 유지. `dangerouslySetInnerHTML` 아이콘 주입만 정적 import 방식으로 교체(R-012) |
| `src/features/navigation/components/PlatformSelector.tsx` | **재사용 가능** | 대응 컴포넌트 부재. 변경 없음 |
| `src/shared/components/layout/AppLayout.tsx` | **재사용 가능(부분 수정)** | 셸 컴포넌트 부재로 Tailwind 셸 유지. `MainContainer` 도입 시 교체 지점임을 주석으로 표기 |
| `src/index.css` | **재사용 가능(부분 수정)** | innogrid-ui 스타일 로드 여부 확인 후 필요 시 import 추가 |

**삭제 필요**: 없음. 기존 파일 중 불필요해지는 것은 없다.

**억지 Wrapper 금지**: `SearchInput`·`Badge` 교체 시 기존 Tailwind 마크업을 감싸는 래퍼를 만들지 않고 마크업 자체를 제거한다.

## Project Structure

### Documentation (this feature)

```text
specs/001-common-layout/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   ├── layout-components.md
│   └── routes.md
├── checklists/
│   └── requirements.md
└── spec.md
```

### Source Code (repository root)

구조는 변경하지 않는다. CLAUDE.md 4장의 기능 중심 구조를 이미 따르고 있으며, 디자인 시스템 교체는 파일 배치와 무관하다.

```text
src/
├── app/
│   ├── router.tsx                  # 유지
│   └── providers.tsx               # InnogridUIProvider 활성화
├── features/navigation/
│   ├── components/
│   │   ├── Navigation.tsx          # 부분 수정
│   │   ├── NavigationItem.tsx      # 아이콘 주입 방식만 수정
│   │   └── PlatformSelector.tsx    # 유지
│   ├── hooks/useMenuActivation.ts  # 유지
│   ├── model/menuTree.ts           # 유지
│   └── types/menu.ts               # 유지
├── shared/
│   ├── components/layout/
│   │   ├── AppLayout.tsx           # 부분 수정
│   │   └── Header.tsx              # SearchInput + Badge로 교체
│   └── assets/icons/               # 유지 (Figma SVG)
├── pages/PlaceholderPage.tsx       # 유지
├── index.css
└── main.tsx
```

**Structure Decision**: 기존 구조를 유지한다. Constitution Principle V(최소 변경 범위)에 따라 디자인 시스템 교체가 요구하지 않는 파일 이동·분리는 하지 않는다.

## 검증 계획

| 항목 | 방법 | 통과 기준 |
|---|---|---|
| innogrid-ui 실제 사용 | `grep -rn "from 'innogrid-ui'" src/` | `providers.tsx`, `Header.tsx`에서 최소 3개 심볼(`InnogridUIProvider`, `SearchInput`, `Badge`) 사용 |
| 직접 구현 중복 UI 부재 | `Header.tsx`에 검색창·뱃지 Tailwind 마크업이 남아 있지 않은지 코드 검토 | 매핑표에서 "없음"이 아닌 항목의 수작업 재구현 0건 |
| Figma Layout 일치 | 개발 서버 실행 후 Header 60px / Nav 248px / 1·2·3depth 44·40·38px 실측 | Figma 값과 일치 |
| Navigation 활성 상태 | 리프 경로 직접 진입 → 해당 항목만 선택 상태, 조상 그룹만 펼침 | 동시 선택 0건 (SC-003) |
| 메뉴 이동 | leaf 클릭 → 경로 변경 + 콘텐츠 교체 / 그룹 클릭 → 펼침만, 경로 불변 | FR-007, FR-009 |
| Header 인터랙션 | 검색창 입력 가능, hover 상태 변화. 클릭 후 패널·이동 미발생 | FR-011 |
| TypeScript | `npx tsc -b` (또는 `npm run build`에 포함) | 오류 0건 |
| ESLint | `npm run lint` | 오류 0건 |
| Build | `npm run build` | 성공 |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 앱 셸·Navigation 항목을 디자인 시스템 없이 직접 구현 | 설치본 0.0.26에 셸 컴포넌트가 없고, `MultiAccordion` 명세가 전체 화면 탐색 용도를 비권장으로 규정한다 | 문서에만 존재하는 `MainContainer`를 쓰는 대안은 설치본에 없어 컴파일되지 않는다. `MultiAccordion` 전용 대안은 컴포넌트 명세를 위반한다 |
| TanStack Query·Zustand가 이번 기능에서 미사용 상태로 배선 | 사용자가 스택 전체 설치를 명시적으로 선택했다 | 이번 기능에 서버 호출이 0건이라 Query 캐시는 비어 있다. Zustand 스토어는 생성하지 않고 `QueryClientProvider`만 배선해 빈 추상화를 최소화한다 |
