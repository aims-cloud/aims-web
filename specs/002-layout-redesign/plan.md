# Implementation Plan: 공통 레이아웃 재구현

**Branch**: `002-layout-redesign` | **Date**: 2026-08-31 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-layout-redesign/spec.md`

## Summary

AIMS Cloud 공통 레이아웃(상단 Header, 좌측 Navigation, 우측 콘텐츠 슬롯)을 최신 Figma(`PuiZBVgfA7nUCKunjFessY` 9:11828 / 14:179909)와 설치본 `@innogrid/ui@0.0.54` 기준으로 재작성한다.

핵심 판단은 세 가지다.

1. **레이아웃 셸은 디자인 시스템 컴포넌트로 교체한다.** 0.0.54는 `MainContainer`/`MainHeader`/`MainNav`/`MainContent`를 실제로 export하며, 내부 그리드가 `248px × 60px`, 내비·본문 각각 `overflow-y:auto`, 루트 `100vh`로 Figma·명세(FR-004/005)와 정확히 일치한다. 기존 `AppLayout`의 Tailwind 셸은 삭제한다.
2. **메뉴 데이터는 새 Figma 기준으로 전면 교체한다.** 새 LNB는 최대 2depth, 1depth 8개 / 2depth 22개이며 기존 60 leaf·3depth 트리와 구조가 다르다(research R-003).
3. **Navigation 항목·그룹과 Header 아이콘은 직접 구현한다.** `Tree`·`MultiAccordion`·`IconButton`은 각각 검증된 이유로 Figma 규격을 만족시킬 수 없다(research R-008/R-009/R-010).

## Technical Context

**Language/Version**: TypeScript 6.0 (`tsconfig` strict), React 19.2

**Primary Dependencies**: `@innogrid/ui@0.0.54`(file:./innogrid-ui-0.0.54.tgz), `react-router-dom@7`, Tailwind CSS 4(`@tailwindcss/vite`), `@tanstack/react-query@5`, `zustand@5`

**용어**: 문서·MCP 서버는 `innogrid-ui`, 설치 패키지는 `@innogrid/ui`다. 두 이름은 같은 디자인 시스템을 가리키며 값이 어긋나면 설치 패키지가 기준이다(research R-013-1).

**Storage**: N/A — 이번 범위에 영속 데이터 없음

**Testing**: 자동화 테스트 하네스가 프로젝트에 없다. 검증은 `npm run lint`, `npm run build`(=`tsc -b && vite build`)와 `npm run dev` 육안 확인으로 한다. 존재하지 않는 script를 만들지 않는다.

**Target Platform**: 데스크톱 브라우저 (Figma 기준 폭 1920px)

**Project Type**: 단일 프런트엔드 SPA (feature 중심 구조)

**Performance Goals**: 페이지 전환 시 Header/Navigation 재마운트 없음, Navigation 스크롤·펼침 상태 보존(SC-007)

**Constraints**: 디자인 시스템 컴포넌트 우선(Constitution I), 미검증 API 사용 금지, 자동화 테스트 부재로 시각 검증이 주 수단

**Scale/Scope**: 1depth 8 / 2depth 22 = 라우트 22개, 소스 파일 약 10개

## Constitution Check

*GATE: Phase 0 이전 통과, Phase 1 이후 재확인 — 두 시점 모두 PASS*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 셸·검색창·뱃지는 MCP + 설치본 `.d.ts`로 검증 후 디자인 시스템 컴포넌트 사용. 직접 구현 3건(Header 아이콘, Navigation 항목, 플랫폼 영역)은 각각 부재/충돌 근거를 research R-008/009/010에 기록. Tailwind는 구조 배치와 셸이 제공하지 않는 배경색에만 사용. |
| II. Spec-Driven Development | PASS | 두 Figma 노드를 `get_design_context`로 직접 읽고, 확인 불가한 항목(Openstack 하위 메뉴, theme 값, 접힘 디자인, LNB hover 정의)은 추측하지 않고 R-012에 미해결로 남김. MCP 문서와 설치본 충돌 6건은 R-013에 기록. |
| III. Reuse Before Creation | PASS | 경로 판정 알고리즘·펼침 상태 갱신 패턴·라우트 파생 구조를 재사용(R-011). 신규 패키지 설치 없음. |
| IV. Type Safety / Error Handling | PASS | `any`·`@ts-ignore` 없음. 메뉴 타입은 depth 2 기준으로 재정의. 이번 범위에 예외 경로 없음(네트워크 호출 없음). |
| V. Minimal Change Scope | 조건부 PASS | 레이아웃·Navigation 파일 전면 재작성은 명세 FR-019(사용자 확정)에 근거한다. 범위를 레이아웃/Navigation/메뉴 데이터/라우터·토큰의 연동부로 한정한다. Complexity Tracking 참조. |

## Figma → innogrid-ui 매핑표

MCP 근거는 `component/FEATURE-ID` 형식이며, 설치본 확인은 `@innogrid/ui@0.0.54`의 타입 경로다.

| Figma 요소 / 노드 | 시각·행동 요구사항 | innogrid-ui 컴포넌트 | Props / Variant / Size | MCP 근거 | 설치본 export 확인 | 기존 코드 재사용 | 직접 구현 필요 및 사유 |
|---|---|---|---|---|---|---|---|
| 레이아웃 셸 (9:11828 + 14:179909 조합) | 상단 60px 헤더 + 좌측 248px 내비 + 우측 본문, 헤더 고정, 내비·본문 독립 스크롤 | `MainContainer` | `children`, `className?` | Layout / `LAY-LAYOUT-MAIN-SHELL`, `LAY-SYS-MAIN-COMPOSITION` | `dist/components/layout/mainContainer/MainContainer.d.ts` → `exports/layout.d.ts` → `main.d.ts`. CSS `grid-template-columns:248px minmax(0,1fr)`, `rows:60px 1fr`, `height:100vh` | 불가 — 기존 `AppLayout`은 Tailwind 자체 셸 | 아니오 |
| GNB 바 (9:11828) | 높이 60px, `pl 14 / pr 16`, 배경 `#1F242E`, 3분할 space-between | `MainHeader` | `children`, `className="bg-neutral-800"` | Layout / `LAY-LAYOUT-MAIN-HEADER` | `mainHeader/MainHeader.d.ts`. CSS `height:60px;padding-left:14px;padding-right:16px;justify-content:space-between` | 배치 로직만 참고 | 배경색만 Tailwind — 셸이 배경을 지정하지 않음 |
| LNB 컨테이너 (14:179909) | 폭 248px, 배경 `#F9F9F9`, 우측 보더 `#E8E8E8`, 내부 스크롤 | `MainNav` | `children`, `className="bg-gray-10"` | Layout / `LAY-LAYOUT-MAIN-NAV` | `mainNav/MainNav.d.ts`. CSS `border-right:1px solid #e8e8e8;overflow-y:auto` | 아니오 | 배경색만 Tailwind |
| 페이지 콘텐츠 슬롯 | 라우트별 화면이 그려지는 영역, 자체 스크롤 | `MainContent` | `children`(=`<Outlet />`), `breadcrumb`·`title` 미전달 | Layout / `LAY-LAYOUT-MAIN-CONTENT` | `mainContent/MainContent.d.ts`. CSS `overflow-y:auto` | `AppLayout`의 Outlet 배선 개념만 | 아니오. 단 breadcrumb/title 미전달 시 58+28px 여백 고정(R-012-3) |
| GNB 검색창 (1:436) | 220×32, radius 100, placeholder `Search`, 입력만 가능 | `SearchInput` | `size="medium"`(32px), `customSize={{ width: 220 }}`, `value`/`onChange` controlled, `onSearch` 미연결 | SearchInput / `SRH-LAYOUT-WRAPPER`, `SRH-LAYOUT-SIZE`, `SRH-LAYOUT-CUSTOM-SIZE` | `searchInput/SearchInput.d.ts`의 `SearchInputProps` | 기존 Header의 controlled 패턴 재사용 | 아니오. 다크 배경·radius는 `className` 제외 타입이라 덮어쓰지 않음 |
| GNB 버전 뱃지 (1:8944) | 22px, 테두리 pill, `2.3.7` | `Badge` | `color="neutral"`, `children="2.3.7"` | Badge / `BDG-LAYOUT-LABEL`, `BDG-LAYOUT-COLOR` | `Badge.d.ts` `color?: 'important'\|'error'\|'warning'\|'normal'\|'neutral'\|'purple'\|'pink'` | 기존 Header와 동일 선택 | 아니오. MCP 표의 color 타입 파손 → 설치본 union 기준(R-013-2) |
| GNB 아이콘 6종 (1:11812~1:11826, 1:12140) | fold·app·setting·alarm·logout·more 각 32px, 프로필 36px `radius 14` | 없음 | — | IconButton / `ICB-LAYOUT-ICON`, Icon 컴포넌트 문서 | `IconButtonProps.icon`은 54개 고정 union, `Icon`은 4종 | 기존 버튼 마크업 구조 참고 | **예** — 필요한 글리프가 union에 없고(app/alarm/logout/more/프로필), 커스텀 SVG prop이 없으며 `className`이 타입에서 제외됨(R-008) |
| GNB 로고 (8:11953) | 123×22 솔루션 로고 | 없음 | — | — | — | 아니오(기존은 TabCLOUDit 로고) | **예** — 이미지 자산. 대응 컴포넌트 개념 없음 |
| LNB 플랫폼 영역 (1:11803 / I14:179396) | 58px, `px 25`, 하단 보더, 라벨 + 상태 점 10px + 플랫폼명 | 없음 | — | Badge 검토했으나 `BDG-LAYOUT-LABEL`은 텍스트 라벨 전용, 좌측 상태 점 + 14px SemiBold 조합 불가 | — | 기존 `PlatformSelector` 구조 참고 | **예** — 대응 컴포넌트 없음. 표시 전용(선택 동작 범위 외) |
| LNB 1depth 행 (I1:6572 등) | 44px, `px 10`, radius 4, 24px 아이콘 + 13px 라벨 + 16px chevron, 클릭 시 펼침/접힘만 | 없음 | — | Tree / `TRE-LAYOUT-HIERARCHY`, `TRE-INTERACTION-EXPAND.02`; MultiAccordion / `MACC-LAYOUT-PANEL` | `TreeProps`, `MultiAccordionProps` 모두 존재하나 행 스타일 제어 불가 | 기존 `NavigationItem`의 depth 규격 테이블 개념 | **예** — Tree는 검색·제목 영역과 형제 자동 접기 기본값·가상 스크롤이 규격과 충돌, MultiAccordion은 테두리 패널 시각 규격과 `className` 제외로 충돌(R-009/R-010) |
| LNB 2depth 행 (I1:6561 등) | 40px, `pl 40 / pr 10`, radius 4, 아이콘 없음, leaf 클릭 시 이동 | 없음 | — | 위와 동일 | 위와 동일 | 위와 동일 | **예** — 위와 동일 사유 |
| LNB 선택 상태 (14:180148) | 배경 `gray/50`, 라벨 Bold + `#268EFF`, ellipsis | 없음 | — | Tree / `TRE-FEEDBACK-SELECTED` | `TreeProps.selectedId` 존재하나 표현 커스터마이즈 불가 | 기존 상태 클래스 매핑 개념 | **예** — Tree 미채택에 종속 |
| LNB chevron (1:12177/1:12178) | 16px, `normal`/`open` 2 variant | 없음 | — | — | `Icon`은 prev/next 4종뿐 | 기존 chevron 자산 교체 | **예** — 이미지 자산 |

## Project Structure

### Documentation (this feature)

```text
specs/002-layout-redesign/
├── plan.md              # 이 파일
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── layout-components.md
│   ├── navigation-motion.md      # 증분 R-014
│   ├── platform-switch.md        # 증분 R-015 (2026-09-30)
│   └── routes.md                 # CMP + Openstack 플랫폼 절
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks 산출물 (여기서 만들지 않음)
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── providers.tsx                     # 유지 (theme 값은 R-012-2로 보류)
│   └── router.tsx                        # 수정 — 새 메뉴 leaf에서 라우트 파생
├── features/
│   └── navigation/
│       ├── components/
│       │   ├── Navigation.tsx            # 삭제 후 재작성
│       │   ├── NavigationItem.tsx        # 삭제 후 재작성 (depth 1|2)
│       │   └── PlatformSelector.tsx      # 삭제 후 재작성
│       ├── hooks/useMenuActivation.ts    # 삭제 후 재작성 (알고리즘 승계)
│       ├── model/menuTree.ts             # 삭제 후 재작성 (새 Figma 기준)
│       └── types/menu.ts                 # 삭제 후 재작성 (MenuDepth = 1 | 2)
├── pages/PlaceholderPage.tsx             # 유지
├── shared/
│   ├── assets/icons/                     # 새 Figma 자산으로 교체
│   └── components/layout/
│       ├── AppLayout.tsx                 # 삭제 후 재작성 (Main* 셸 사용)
│       └── Header.tsx                    # 삭제 후 재작성
└── index.css                             # 수정 — 토큰 갱신(brand #268EFF, gray-10 등)
```

**Structure Decision**: 기존 feature 중심 구조를 그대로 유지한다. Navigation 도메인 코드는 `features/navigation/`, 앱 셸은 `shared/components/layout/`, 라우팅은 `app/`에 둔다. 새 디렉터리를 만들지 않는다.

## 변경 범위와 시각 검증 방법 (파일 단위)

| 파일 | 변경 | 시각 검증 방법 |
|---|---|---|
| `src/shared/components/layout/AppLayout.tsx` | 재작성. `MainContainer > MainHeader + MainNav + MainContent(<Outlet/>)` | `npm run dev`에서 임의 경로 2개 이상 진입 → 헤더 60px 고정, 내비 248px, 본문만 스크롤. 브라우저 문서 스크롤바가 생기지 않는지 확인 |
| `src/shared/components/layout/Header.tsx` | 재작성. 좌(fold/app/로고/Badge) · 중(SearchInput) · 우(액션 4 + 프로필) | 1920px 폭에서 Figma 9:11828 스크린샷과 나란히 대조 — 아이콘 순서(setting→alarm→logout→more), 뱃지 문구, 검색창 220×32 |
| `src/features/navigation/components/Navigation.tsx` | 재작성. 플랫폼 영역 + 메뉴 목록, 펼침 상태 보유 | 그룹 2개를 연속으로 펼쳐 둘 다 열린 채 유지되는지, 내비만 스크롤되는지 |
| `src/features/navigation/components/NavigationItem.tsx` | 재작성. depth 1(44px)·2(40px) 규격, normal/선택/펼침 표현(hover는 Figma 미정의 — R-012-6) | Figma 14:179909 스크린샷과 행 높이·들여쓰기·chevron 방향 대조. 선택 행의 `#268EFF` Bold + `gray/50` 배경 확인 |
| `src/features/navigation/components/PlatformSelector.tsx` | 재작성. 58px, 상태 점 `#2AE3D4` + `CMP` | 스크린샷 대조 |
| `src/features/navigation/model/menuTree.ts` | 재작성. 1depth 8 / 2depth 22 | `contracts/routes.md` 표와 1:1 대조. 화면에 뜬 라벨 개수 세기 |
| `src/features/navigation/types/menu.ts` | 재작성. `MenuDepth = 1 \| 2` | `npm run build` 타입 통과 |
| `src/features/navigation/hooks/useMenuActivation.ts` | 재작성(알고리즘 동일) | `/network/ip-address` 직접 진입 → `IP주소` 선택 + `네트워크` 자동 펼침. 존재하지 않는 경로 진입 → 선택 없음, 레이아웃 정상 |
| `src/app/router.tsx` | 수정. 새 leaf 22개에서 라우트 파생 | 각 leaf 클릭 시 주소 변경 + 콘텐츠 교체 |
| `src/index.css` | 수정. `--color-brand: #268eff`, `--color-gray-10: #f9f9f9`, 플랫폼 점 색 갱신 | 선택 행·내비 배경 색상 확인 |
| `src/shared/assets/icons/**` | 교체. GNB 8종 + chevron 2종 + 메뉴 아이콘 8종 | 아이콘이 빈 사각형으로 뜨지 않는지, 크기(24/32/16px)가 맞는지 |
| `src/app/providers.tsx` | 변경 없음(R-012-2 보류) | 렌더 색상이 Figma와 어긋나면 그때 재검토 |

전 항목 공통 게이트: `npm run lint` → `npm run build`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| 레이아웃·Navigation 파일 전면 재작성 (원칙 V보다 넓은 범위) | 명세 FR-019에서 사용자가 전면 재작성으로 확정. 기존 구현은 다른 Figma 파일(TabCloudit)과 0.0.26 설치본을 전제로 하며, 셸·메뉴 구조·선택 색이 모두 바뀌어 부분 수정이 오히려 근거가 섞인 코드를 남긴다 | 부분 수정: 3depth 제거·메뉴 60→22 교체·셸 교체가 모든 파일에 걸쳐 남는 diff가 재작성과 사실상 같고, 이전 Figma 근거 주석이 잔존해 추적이 어려움 |
| 메뉴 데이터 60 leaf → 22 leaf 축소 | 새 Figma에 나머지 항목의 근거가 없음(R-003) | 기존 항목 보존: Figma에 없는 메뉴를 유지하는 것은 Constitution II의 추측 금지 위반 |

---

# 증분 계획: Navigation 인터랙션 애니메이션

**Date**: 2026-09-21 | **요청**: "좌측 네비게이션 각 메뉴별로 마우스 올렸을 때, 클릭할 때의 애니메이션 추가"

**Phase 0**: [research.md](./research.md) R-014 | **Phase 1**: [contracts/navigation-motion.md](./contracts/navigation-motion.md), [data-model.md](./data-model.md) 6, [quickstart.md](./quickstart.md) 증분 검증

## Summary

002 본구현은 LNB 행에 hover·press 표현을 **의도적으로 만들지 않았다**. Figma 14:179909에 해당 variant가 없어 추측을 금지한 결과다(R-012-6, `NavigationItem.tsx` 주석). 이번 요청은 그 판단을 뒤집는 것이 아니라, 근거의 출처를 **Figma에서 설치본 디자인 시스템의 실측 모션 규약으로 옮겨** 빈칸을 채우는 것이다.

핵심 판단 네 가지.

1. **수치를 발명하지 않는다.** 지속시간·이징·hover 배경·press 표현을 전부 `@innogrid/ui@0.0.54` dist CSS에서 측정해 가져왔다(R-014-2). 신규 디자인 토큰도, 신규 패키지도 없다.
2. **hover/press는 CSS 의사 클래스로만 만든다.** React state로 올리지 않는다 — 행 30개가 포인터 이동마다 리렌더될 이유가 없다.
3. **chevron은 `<img>` 2장 교체에서 단일 글리프 mask + `background-color`로 바꾼다.** 두 SVG는 fill 색이 달라(`#666666` vs `#1A1A1A`) 회전만으로 대체할 수 없고, `<img>`는 CSS로 색을 못 바꾼다. 설치본 `Tree`가 쓰는 기법을 그대로 가져오면 회전과 색을 **둘 다** transition할 수 있다(R-014-4).
4. **그룹 펼침/접힘은 자식을 항상 마운트하고 `grid-template-rows: 0fr ↔ 1fr`로 전환한다.** 현재의 조건부 언마운트로는 접힘 애니메이션이 원리적으로 불가능하다. `max-height`는 상한값 추측을, 애니메이션 라이브러리는 신규 의존성을 요구하므로 기각했다(R-014-6).

## Technical Context

본계획의 Technical Context를 그대로 승계한다. 이 증분이 바꾸는 항목만 적는다.

**Primary Dependencies**: 변경 없음. **신규 패키지 0개** (framer-motion 등 검토 후 기각 — Constitution III)

**Storage**: N/A — 새 상태 없음

**Testing**: 변경 없음. `npm run lint` → `npm run build` → `npm run dev` 육안. 시나리오는 quickstart.md M-1~M-12

**Constraints**: 순수 CSS 전환만 사용. `prefers-reduced-motion: reduce`에서 이 증분이 도입한 전환만 비활성화(R-014-7)

**Scale/Scope**: 소스 파일 3개(`NavigationItem.tsx`, `Navigation.tsx`, `index.css`) + 자산 1개 삭제. 신규 파일 0개

## Constitution Check

*GATE: Phase 0 이전 / Phase 1 이후 — 두 시점 모두 PASS*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 새 UI 요소를 만들지 않는다. 기존 직접 구현 행(R-008~R-010에서 기각 근거 기록 완료)에 **전환만** 얹는다. 전환 값은 설치본 CSS 실측치이며 Tailwind는 규약 구현 수단으로만 쓴다. `Accordion`/`MultiAccordion` 재검토 후 기존 기각 근거가 유효함을 확인(R-014-6). |
| II. Spec-Driven Development | PASS | Figma를 재조회해 hover/press variant 부재를 **재확인**했다(R-014-1). 없는 것을 있다고 하지 않고, 값을 지어내는 대신 검증 가능한 2차 출처(설치본 CSS)를 명시했다. 확정 불가 3건은 R-014-8에 디자이너 질의 항목으로 남겼다. |
| III. Reuse Before Creation | PASS | 신규 패키지·신규 컴포넌트·신규 훅·신규 토큰 0개. 기존 `--color-gray-25`/`--color-gray-900`/`--color-brand` 재사용. 설치본 `Tree`의 mask 기법 차용. |
| IV. Type Safety / Error Handling | PASS | `NavigationItemProps` 변경 없음. `any`·단언·`@ts-ignore` 없음. 예외 경로 없음. |
| V. Minimal Change Scope | PASS | 요청 범위(LNB 행 hover·클릭)로 한정. Header·PlatformSelector·메뉴 데이터·라우터·API는 건드리지 않는다. 자식 마운트 규칙 변경은 접힘 애니메이션에 **원리적으로 필수**이며, 동작 등가성은 `inert`로 보존한다. |

**게이트 위반 없음. Complexity Tracking 신규 항목 없음.**

## 사용자 요청 ↔ 002 명세의 관계

| 항목 | 내용 |
|---|---|
| FR-015 | "Figma에 정의된 hover·선택 등 상태 표현이 구현되어야 한다" — Figma에 LNB hover 정의가 없어 002 본구현에서는 **충족할 대상이 없었다**. |
| 이번 요청 | Figma 정의 없이 애니메이션을 추가하라는 지시. 우선순위 1(현재 사용자 요청)이 우선순위 4(외부 문서)를 앞선다. |
| 처리 | 요청대로 구현하되, 근거를 Figma가 아닌 설치본 규약으로 명시하고 디자이너 확정 대상 3건을 R-014-8에 남긴다. |

명세 문서(spec.md) 자체는 수정하지 않는다. 이 증분은 FR을 바꾸지 않고 구현 표현만 더한다.

## 변경 범위와 검증 방법 (파일 단위)

| 파일 | 변경 | 검증 |
|---|---|---|
| `src/features/navigation/components/NavigationItem.tsx` | ① 행 className에 hover/press/transition 유틸 추가 ② chevron `<img>` → mask 기반 `<span>` ③ R-012-6 "hover 만들지 않는다" 주석을 R-014 근거 주석으로 교체 | quickstart M-1~M-4, M-7 |
| `src/features/navigation/components/Navigation.tsx` | 자식 `<ul>`을 항상 렌더하고 grid 래퍼로 감싼다. 접힘 시 `inert` | quickstart M-5, M-6, M-8, M-9 |
| `src/index.css` | chevron mask 유틸과 `prefers-reduced-motion` 규칙. Tailwind 유틸로 표현 불가한 부분만 — **신규 토큰 없음** | quickstart M-11 |
| `src/shared/assets/icons/chevron-open.svg` | **삭제** (참조 소멸) | `npm run build` 통과 |
| `src/shared/assets/icons/chevron-normal.svg` | 유지. mask 글리프로 재사용 | M-5에서 화살표가 보이는지 |

공통 게이트: `npm run lint` → `npm run build` → `npm run dev` 시나리오 M-1~M-12.

## 남은 결정 (디자이너 확인 필요, R-014-8)

구현을 막지는 않는다. 아래 3건은 설치본 규약으로 채운 값이며 Figma 확정 시 교체 대상이다.

1. hover 배경 `#F2F2F2`(gray-25) — LNB 선택 배경 `gray-50`보다 연한 위계가 의도인지
2. 선택된 리프 위 hover 표현 — 이번 구현은 선택 상태를 유지하고 hover를 덧입히지 않는다
3. press 표현의 존재 여부 자체 — Figma에 pressed variant가 없다

이전에 남긴 R-012-6("마우스 오버 시 시각 피드백이 없다는 점을 디자이너 질의 시 전달할 것")은 이 증분으로 **해소**되며, 질의 항목은 위 3건으로 대체된다.


---

# 증분 계획: 플랫폼 전환 (CMP ↔ Openstack)

**Date**: 2026-09-30 | **요청**: 헤더 좌측 앱 버튼 → 플랫폼 전환 UI, CMP·Openstack 2개, 기본 CMP, 선택 시 LNB 메뉴 교체, CMP 보존, Openstack 메뉴는 Figma에 보이는 것만, 플랫폼·목록 API 추가 금지. **이번 단계는 문서 갱신만이며 소스 코드는 구현하지 않는다.**

**Phase 0**: [research.md](./research.md) R-015 | **Phase 1**: [contracts/platform-switch.md](./contracts/platform-switch.md), [contracts/routes.md](./contracts/routes.md) 「Openstack 플랫폼」, [data-model.md](./data-model.md) 7~10, [quickstart.md](./quickstart.md) 「증분 검증: 플랫폼 전환」 | **Spec**: FR-023~FR-035, US5, SC-009~SC-012

## Summary

002 본구현은 플랫폼 영역을 표시 전용으로 두고 Openstack 메뉴를 제외했다(R-003, R-012-1). 이번 요청은 그 두 제한을 해제한다. 핵심 판단 다섯 가지.

1. **현재 플랫폼은 URL에서 파생한다.** `/openstack/*`이면 Openstack, 아니면 CMP. 새 Zustand store·영속 키를 만들지 않는다. 새로고침·직접 URL·뒤로/앞으로·로그인 복귀(`returnTo`)가 별도 동기화 없이 일관된다(R-015-6). CMP 경로는 접두어 없이 그대로라 회귀가 없다.
2. **전환 UI는 설치본 `DropdownMenu`다.** 트리거 위임·그룹 제목·체크형 선택 표시·바깥 클릭/Esc 닫힘이 MCP `DDM-*`로 검증됐고 `exports/overlay.d.ts`에 export된다. Figma 패널은 래스터 이미지라 픽셀 규격을 읽을 수 없으므로 컴포넌트 기본 표현을 쓰고 차이를 기록한다(R-015-5). `Popover`는 트리거를 넘길 수 없고 MCP 문서가 없어 기각.
3. **Openstack 메뉴는 보이는 것만.** 컴퓨트(6 leaf) + 네트워크·스토리지·시스템 / 인프라(하위 미확인 → `children: []` 빈 그룹, 라우트 없음). hidden 레이어는 근거로 쓰지 않는다(R-015-3).
4. **Openstack 라우트는 전용 미구현 안내 화면만 렌더한다.** `pageElements`를 조회하지 않아 CMP 페이지가 연결될 수 없다(FR-032). handle은 화면 Figma 확인 후(FR-033).
5. **CMP는 건드리지 않는다.** `menuTree.ts`·`pageElements`·`pageHandles`·상세 라우트·auth 모듈 변경 0건.

## Technical Context

본계획 승계. 이 증분이 바꾸는 항목만.

**Primary Dependencies**: 변경 없음. 신규 패키지 0개. `DropdownMenu`는 설치본에 이미 있다.

**Storage**: N/A — 플랫폼은 경로 파생. 영속 없음.

**Testing**: `package.json` scripts는 현재 `dev`/`build`/`lint`/`test`(`node --test "tests/**/*.test.ts"`)/`preview`다(002 작성 시점 이후 `test`가 추가됨). `resolvePlatform(pathname)` 순수 함수는 `tests/`의 기존 패턴으로 단위 테스트를 둘 수 있다(tasks T1xx). UI는 `npm run dev` + quickstart P-1~P-14 육안.

**Constraints**: API 추가 금지(플랫폼 목록·메뉴·배포영역). 추측 금지 — 접힌 그룹 하위·안내 문구·진입 기본 페이지는 결정 항목으로 남긴다.

**Scale/Scope**: 신규 파일 4개(`platform.ts`, `openstackMenuTree.ts`, `usePlatform.ts`, `PlatformSwitcher.tsx`) + `NotImplementedPage.tsx` + 자산 3개 + 테스트 1개. 수정 6개(`Header.tsx`, `AppLayout.tsx`, `AuthenticatedShell.tsx`, `Navigation.tsx`, `PlatformSelector.tsx`, `useMenuActivation.ts`, `router.tsx`, `index.css`).

## Constitution Check

*GATE: Phase 0 이후 재확인 — PASS (D-1~D-3은 /speckit-clarify 2026-09-30에서 확정됨)*

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 전환 UI = `DropdownMenu`(MCP 6개 기능 ID + 설치본 타입·CSS 확인). 배포영역 = `Select` 후보(결정 대기). 직접 구현 신규 0건 — LNB 행·플랫폼 영역은 기존 직접 구현(R-008~R-010 근거 유효)을 재사용 |
| II. Spec-Driven Development | PASS | Figma 두 노드를 `get_metadata`/`get_design_context`/`get_screenshot`으로 읽고 래스터·hidden·접힘 등 확인 불가 항목 6건을 R-015-9에 남김. 요청과 Figma의 차이(플랫폼 5개 vs 2개)를 Clarifications에 기록 |
| III. Reuse Before Creation | PASS | `flattenLeafItems`·`useMenuActivation` 알고리즘·`NavigationItem`·`network.svg`·`gnb-app.svg`·`returnTo` 재사용. 새 store 없음 |
| IV. Type Safety / Error Handling | PASS | `PlatformId` union, `Platform` 명시 타입. 네트워크 호출 없음 → 예외 경로 없음 |
| V. Minimal Change Scope | PASS | CMP 트리·페이지·handle·auth 무변경. `Header`는 슬롯 1개 추가만. `useMenuActivation`은 인자 추가만 |

## 사용자 요청 ↔ 명세 변경 대응

| 요청 | 명세 변경 |
|---|---|
| 1 앱 버튼 → 전환 UI | FR-023, FR-024 신설. Assumptions "Header 클릭 이후 동작 범위 외"에 앱 버튼 예외 추가 |
| 2 CMP·Openstack 2개 | FR-025 신설. Clarifications에 Figma 5개 vs 2개 차이 기록 |
| 3 기본 CMP | FR-026 신설 |
| 4 선택 시 LNB 교체 | FR-029, FR-030, FR-031 신설. Assumptions "플랫폼 선택 후 동작 범위 외" **삭제(취소선)** |
| 5 CMP 보존 | FR-026 회귀 금지, SC-011 |
| 6 Openstack 메뉴 = Figma 보이는 것만 | FR-029 + Assumptions 신설. R-003 "Openstack 미포함"·R-012-1 **대체** |
| 7 API 추가 금지 | FR-025, Assumptions "정적 데이터" |
| 미구현 페이지 처리 | FR-032, FR-033, US5 시나리오 6, SC-012 |

## Figma → innogrid-ui 매핑표 (증분 행)

| Figma 요소 / 노드 | 시각·행동 요구 | innogrid-ui | Props / Variant | MCP 근거 | 설치본 export | 기존 코드 재사용 | 직접 구현 및 사유 |
|---|---|---|---|---|---|---|---|
| 전환 패널 (593:79754 → 이미지 591:78971) | 앱 버튼 아래 패널, 제목 `플랫폼`, 항목 목록, 현재 항목 선택 강조, 바깥 클릭·Esc 닫힘 | `DropdownMenu` | `side="bottom" align="start" menus=[{label:'플랫폼', groupItems:[{label, checked, onCheckedChange}]}]` | `DDM-LAYOUT-TRIGGER/GROUP/CHECKBOX/PLACEMENT`, `DDM-INTERACTION-OPEN/CHECK`, `DDM-FEEDBACK-CHECKED` | `exports/overlay.d.ts` → `DropdownMenuProps`, `DropdownMenuWithGroupItems` | 앱 버튼 마크업 그대로 트리거 | 아니오. 래스터로 측정 불가한 세부는 기본 표현(R-015-9-3) |
| 앱 버튼 열림 상태 (591:78970 내 `GNB_아이콘`) | 아이콘 동일 | — | — | — | — | `gnb-app.svg` | 상태 표현 없음(Figma 미정의) |
| LNB 플랫폼 영역 Openstack (591:78944) | `OPENSTACK` + `#FF7500` 점 | 없음(본계획과 동일 사유) | — | — | — | `PlatformSelector` 구조 그대로, props 추가 | 기존 직접 구현 유지 |
| LNB Openstack 1depth·2depth (591:78949~78964) | CMP와 동일 컴포넌트 인스턴스 | 없음(R-009/R-010) | — | — | — | `NavigationItem` 그대로 | 기존 직접 구현 유지 |
| LNB 배포영역 드롭다운 (591:78946) | 32px Select, placeholder `배포영역을 선택해주세요.` | `Select` (후보) | `size="medium"`, `placeholder`, `options=[]`, `isDisabled` | Select `SEL-LAYOUT-SIZE`, `SEL-FEEDBACK-*` | specs/010·027에서 확인 | — | **결정 대기(R-015-9-2)** — 데이터 출처 없음 |
| 미구현 안내 화면 | Figma 정의 없음 | 없음(Empty 컴포넌트 미존재) | — | `list_components` 46종 확인 | — | `PlaceholderPage` 패턴 | 예 — 텍스트 1줄. 문구 확정 대기(R-015-9-4) |

## Project Structure (증분)

```text
src/
├── app/
│   ├── AuthenticatedShell.tsx            # 수정 — <PlatformSwitcher/> 주입 (onLogout과 동일 방식)
│   └── router.tsx                        # 수정 — openstack 루트·리프·폴백 라우트 추가 (CMP 부분 무변경)
├── features/navigation/
│   ├── components/
│   │   ├── PlatformSwitcher.tsx          # 신규 — DropdownMenu 래핑 (contracts/platform-switch.md §1)
│   │   ├── PlatformSelector.tsx          # 수정 — platform prop, OPENSTACK 표기·점 색
│   │   └── Navigation.tsx                # 수정 — usePlatform → platform.menuTree 렌더
│   ├── hooks/
│   │   ├── usePlatform.ts                # 신규 — resolvePlatform(pathname)
│   │   └── useMenuActivation.ts          # 수정 — 대상 트리 인자
│   └── model/
│       ├── platform.ts                   # 신규 — PLATFORMS 상수
│       ├── menuTree.ts                   # 무변경 (CMP)
│       └── openstackMenuTree.ts          # 신규 — contracts/routes.md §Openstack
├── pages/NotImplementedPage.tsx          # 신규
├── shared/
│   ├── assets/icons/menu/{compute,storage,system-infra}.svg   # 신규 자산
│   └── components/layout/
│       ├── Header.tsx                    # 수정 — platformSwitcher 슬롯
│       └── AppLayout.tsx                 # 수정 — 슬롯 전달
├── index.css                             # 수정 — --color-platform-openstack
tests/navigation/resolvePlatform.test.ts  # 신규 (기존 tests/ 패턴 확인 후)
```

## 변경 범위와 검증 방법 (파일 단위)

| 파일 | 변경 | 검증 |
|---|---|---|
| `model/platform.ts` | `PlatformId`, `Platform`, `PLATFORMS` | 타입 통과. 접두어 충돌 검사(CMP 트리에 `/openstack` 없음) |
| `model/openstackMenuTree.ts` | routes.md §Openstack 1:1 | 화면 라벨 4 그룹 / 6 리프 대조 |
| `hooks/usePlatform.ts` | 경로 파생 | 단위 테스트 4 케이스(contracts §2) |
| `hooks/useMenuActivation.ts` | 트리 인자 | P-5, P-13 |
| `components/PlatformSwitcher.tsx` | DropdownMenu | P-2, P-3, P-4, P-10 |
| `components/PlatformSelector.tsx` | prop | P-4 스크린샷 대조(`OPENSTACK`, `#FF7500`) |
| `components/Navigation.tsx` | 플랫폼 트리 | P-4~P-6, P-13 |
| `shared/.../Header.tsx`, `AppLayout.tsx`, `app/AuthenticatedShell.tsx` | 슬롯 주입 | P-2; 슬롯 미주입 시 기존 표시 유지 |
| `app/router.tsx` | Openstack 라우트 | P-5, P-7, P-8, P-14; CMP 라우트 diff 0 |
| `pages/NotImplementedPage.tsx` | 안내 1줄 | P-4, P-5 |
| `index.css` | 토큰 1개 | P-4 |
| 자산 3개 | Figma 내려받기 | 빈 사각형 없음, 24px |

공통 게이트: `npm run lint` → `npm run build` → `npm run test` → `npm run dev` P-1~P-14.

## 착수 전 사용자 결정 (구현 차단) — 2026-09-30 clarify로 전부 확정

| # | 항목 | 권고 | 근거 |
|---|---|---|---|
| D-1 ✅ | **배포영역 드롭다운**(Openstack LNB) | **확정: 권고안 채택** — Figma대로 배치, `Select` `options=[]` + `isDisabled` + placeholder, 표시 전용 | 데이터 출처(API) 없음, API 추가 금지. 검색창 표시 전용 선례(R-006). 대안: 생략 |
| D-2 ✅ | **접힌 그룹 3개** 처리 | **확정: 권고안 채택** — `children: []` 빈 그룹(chevron 있음, 이동 없음) | 하위 미확인. 대안: 아이콘만 있는 비활성 행 — 그러나 Figma에 disabled 표현이 없어 기각 권고 |
| D-3 ✅ | **미구현 안내 문구** | **확정: 권고안 채택** — `준비 중인 화면입니다.` 1줄, breadcrumb·title 없음 | Figma 정의 없음. 확정 시 교체 |

추가 확정(clarify): Openstack 진입 경로는 `/openstack` 루트(리프 리다이렉트 없음), CMP 복귀는 항상 `/`(이전 페이지 복원 없음). Phase 19 착수 조건이 충족됐다.

## 남은 결정 (디자이너 확인, 구현 비차단)

research R-015-9의 3(전환 패널 세부·플랫폼 아이콘 벡터), 6(열림 상태 트리거 표현). 1·2·4·5는 clarify 2026-09-30으로 확정됐다. 이전 R-012-1은 R-015-9-1로 승계된다.
