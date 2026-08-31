# Phase 0 Research: 공통 레이아웃 재구현

**Feature**: 002-layout-redesign | **Date**: 2026-08-31

조사 출처는 두 가지뿐이다.

- Figma MCP `get_design_context` — 파일 `PuiZBVgfA7nUCKunjFessY` (AIMSCloud), 노드 `9:11828`(GNB), `14:179909`(LNB_AIMS Cloud)
- innogrid-ui MCP (snapshot 2026-08-27T08:07:59Z, `사내 문서 서버`) + 설치본 `@innogrid/ui@0.0.54` (`node_modules/@innogrid/ui/dist/**/*.d.ts`, `dist/assets/*.css`)

선행 명세 `specs/001-common-layout/`의 근거(0.0.26 설치본, TabCloudit 파일 `K3qRxU9stf6u004snUry8c`)는 이 문서로 승계하지 않는다. 아래 결정은 모두 위 두 출처를 다시 읽어 세운 것이다.

---

## R-001. Figma GNB(9:11828) 구조

- 루트: 높이 60px, 배경 `neutral/800 #1F242E`, `padding-left 14px`, `padding-right 16px`, 좌우 `space-between` 3분할.
- 좌측 그룹(gap 12px): 접기 토글(`fold`, 32px) + 앱 그리드(`app`, 32px) → 로고 123×22 → 버전 뱃지.
- 버전 뱃지: 높이 22px, `border neutral/600`, `radius 20px`, `padding 0 8px`, 12px Medium, `neutral/200`, 내용 `2.3.7`.
- 중앙: 검색 박스 220×32, `radius 100px`, 배경 `neutral/800`, `border neutral/600`, 좌측 16px 검색 아이콘, placeholder `Search`(13px Medium, `neutral/300`).
- 우측(폭 288px, gap 12px): 액션 아이콘 4개(`setting` → `alarm` → `logout` → `more`, 각 32px, gap 2px) + 프로필 36px `radius 14px` 배경 `neutral/500`.
- 아이콘 컴포넌트 `Gnb1`의 variant는 `type = logout | alarm | setting | more | app | fold`, `state = normal` 하나뿐이다. **hover/active/disabled 상태 정의가 없다.**

## R-002. Figma LNB(14:179909) 구조

- 루트: 폭 248px, 배경 `gray/10 #F9F9F9`, 우측 보더 `gray/50 #E8E8E8`, 세로 스택.
- 컴포넌트 프로퍼티는 `property1 = CMP | Openstack` 두 variant다.
- 최상단 플랫폼 영역: 높이 58px, `padding 0 25px`, 하단 보더 `gray/50`. 좌측 라벨 `플랫폼`(13px Medium, `gray/300`), 우측 상태 점 10px + 플랫폼명(14px SemiBold, `gray/900`). CMP는 점 `#2AE3D4`, Openstack은 `#FF7500`.
- 메뉴 영역: `padding 8px 8px 20px`, 항목 간 `gap 4px`.
- 1depth 행: 높이 44px, `padding 0 10px`, `radius 4px`, 24px 아이콘 + 13px 라벨 + 우측 16px chevron. chevron은 `property1 = normal | open` 2 variant.
- 2depth 행: 높이 40px, `padding-left 40px`, `padding-right 10px`, `radius 4px`, 아이콘 없음.
- **선택 상태**(Openstack variant의 `키페어`, node `14:180148`): 배경 `gray/50`, 라벨 Bold + `cloudit/color/primary/normal #268EFF`, `text-ellipsis`.
- **펼침 상태**(Openstack variant의 `컴퓨트`, node `14:179400`): 라벨 Bold + `gray/900`, chevron `open`.
- 기본 상태: 라벨 Medium + `gray/600`, 배경 없음.
- 확인된 상태는 normal·선택·펼침 3종이다. hover·focus·disabled variant는 이 노드에 없다.
- **3depth는 이 노드에 존재하지 않는다.** 계층은 최대 2단계다.

## R-003. 새 Figma 메뉴 구조 vs 기존 `menuTree` (FR-020)

새 Figma의 CMP variant 메뉴 전체 (1depth 8개 / 2depth 22개):

| 1depth | 2depth |
|---|---|
| 대시보드 | 인프라 대시보드, GPU 대시보드, NPU 대시보드 |
| 토폴로지 | 통합 토폴로지, 가상서버 그룹 |
| 네트워크 | 토폴로지 관리, 네트워크 구역, 서브넷, IP주소 |
| 관측 | 자원 탐색기, 알람, 로그 관리 |
| 보고서 | 통합 보고서, 리소스 사용률 |
| 미터링/빌링 | 가격 정책, 청구 금액, 이용 금액 현황 |
| 지능형 예측 진단 | 스케줄러, 자원 최적화 진단 |
| 자산 관리 | 랙실장도, 물리 자산, 가상화 자산 |

기존 `src/features/navigation/model/menuTree.ts`(1depth 14 / 2depth 49 / 3depth 16 / leaf 60)와의 차이:

- **삭제**: 기존 트리에만 있던 1depth 6개 이상과 3depth 16개 전부. 새 Figma에 존재하지 않는다.
- **구조 변경**: 최대 깊이 3 → 2. `MenuDepth = 1 | 2 | 3`에서 3이 사라진다.
- **라벨 변경**: 기존 `대시보드 > 사용자 대시보드/컴퓨트/…` → 새 `대시보드 > 인프라/GPU/NPU 대시보드`. `관측`, `보고서`, `미터링/빌링`, `자산 관리`는 1depth 라벨은 같으나 하위 구성이 다르다.
- **판정**: FR-020 확정에 따라 **최신 Figma 기준으로 메뉴 데이터를 전면 교체**한다. 기존 트리에만 있는 항목은 새 Figma에 근거가 없으므로 이월하지 않는다.

**Openstack variant는 이번 메뉴 데이터에 포함하지 않는다.** 이유: (1) 플랫폼 전환 동작이 명세상 범위 외, (2) 해당 variant의 `네트워크`·`스토리지`·`시스템/인프라` 1depth가 접힌 상태로 그려져 하위 항목을 확인할 수 없다. 추측 금지(Constitution II)에 따라 미확인 하위 구조를 만들지 않는다(R-012).

## R-004. 라우트 경로 생성 (FR-022)

메뉴 계층을 그대로 반영한 소문자 하이픈 영문 경로를 부여한다. 1depth는 그룹이므로 라우트를 갖지 않고 접두어 역할만 한다.

예: `대시보드 > 인프라 대시보드` → `/dashboard/infrastructure`, `네트워크 > IP주소` → `/network/ip-address`.

전체 매핑은 `contracts/routes.md`에 둔다.

## R-005. 레이아웃 셸 — `MainContainer` / `MainHeader` / `MainNav` / `MainContent`

**결정: 사용한다.** 셸을 Tailwind로 직접 조립하지 않는다.

MCP 근거: `LAY-LAYOUT-MAIN-SHELL`(상단 전체 폭 헤더 + 좌측 내비 + 우측 본문 그리드, 뷰포트 높이, 스크롤은 본문에 위임), `LAY-LAYOUT-MAIN-NAV`(항목이 많으면 내비 내부에서만 스크롤), `LAY-SYS-MAIN-COMPOSITION`(슬롯은 셸의 직계 자식이어야 함).

설치본 확인: `dist/components/layout/index.d.ts`가 `MainContainer`, `MainHeader`, `MainNav`, `MainContent`, `LoginContainer`, `ErrorContainer`를 export하고 `dist/exports/layout.d.ts` → `dist/main.d.ts`로 공개된다. 각각 `children` + `className?`을 받으며 `MainContent`는 `breadcrumb?`, `title?`을 추가로 받는다.

치수 교차 검증 (`dist/assets/MainNav.css`):

```css
._container_1d99q_95{display:grid;grid-template-columns:248px minmax(0,1fr);
  grid-template-rows:60px 1fr;grid-template-areas:"header header" "nav content";height:100vh}
._header_1nelv_95{grid-area:header;display:flex;align-items:center;
  justify-content:space-between;height:60px;padding-left:14px;padding-right:16px}
._nav_19zk7_95{grid-area:nav;display:flex;flex-direction:column;height:100%;
  border-right:1px solid #e8e8e8;overflow-y:auto}
._content_9qi28_95{grid-area:content;display:flex;flex-direction:column;overflow-y:auto}
```

Figma와 정확히 일치한다 — 헤더 60px / pl 14px / pr 16px, 내비 248px + 우측 보더 `#E8E8E8`, 내비·본문 각각 `overflow-y:auto`, 루트 `100vh`. FR-004/FR-005(Header 고정, 독립 스크롤)가 셸 자체로 충족된다.

배경색은 셸이 지정하지 않으므로 `MainHeader className`에 GNB 다크 배경, `MainNav className`에 LNB 배경을 얹는다. `className`은 네 컴포넌트 모두 타입에 존재한다.

**주의**: `MainContent`는 `breadcrumb`/`title`을 생략해도 58px + 28px 높이를 유지한다(`LAY-LAYOUT-MAIN-CONTENT`, CSS `._breadcrumb_9qi28_139{height:58px}`, `._title_9qi28_144{height:28px}`). Figma 두 노드에는 콘텐츠 영역 정의가 없어 적합성을 판정할 근거가 없다. 미해결 항목(R-012)으로 남기고 컴포넌트 기본 표현을 그대로 쓴다.

## R-006. Header 검색창 — `SearchInput`

**결정: 사용한다.**

MCP 근거: `SRH-LAYOUT-WRAPPER`(테두리 박스 + 좌측 검색 아이콘 + 입력 필드), `SRH-LAYOUT-SIZE`(small 28 / medium 32 / large 36, 기본 medium), `SRH-LAYOUT-CUSTOM-SIZE`(customSize로 폭·높이 지정), `SRH-INTERACTION-SUBMIT`(Enter로 `onSearch`).

설치본 확인: `SearchInputProps` = `value?`, `onChange?`, `variant? 'default'|'err'`, `size? 'small'|'medium'|'large'`, `customSize?{width,height}`, `onSearch?`, `errMessage?`, `description?`, `disabled?` + native input props(`className`·`style` 제외).

적용: `size="medium"`(32px, Figma 일치) + `customSize={{ width: 220 }}`(Figma 220px). `onSearch`는 연결하지 않는다 — 입력만 가능하고 검색 동작은 범위 외. `className`이 타입에서 제외되어 있어 다크 GNB용 색·radius 100px를 컴포넌트에 강제할 수 없다. 덮어쓰지 않고 기본 표현을 쓴다(Constitution I).

## R-007. 버전 뱃지 — `Badge`

**결정: 사용한다.**

MCP 근거: `BDG-LAYOUT-LABEL`(짧은 텍스트·숫자 라벨), `BDG-LAYOUT-COLOR`(의미 색상 체계).

설치본 확인: `BadgeProps` = `children` + `color?: 'important'|'error'|'warning'|'normal'|'neutral'|'purple'|'pink'` + span 속성(`className`·`style` 제외).

**MCP ↔ 설치본 충돌**: MCP props 표의 `color` 행은 타입이 잘려 있고 기본값을 `'warning'`, 설명을 `'normal'`로 싣고 있다(스크랩 파손). 설치본 union을 기준으로 삼고, 기본값이 검증되지 않았으므로 `color`를 명시 전달한다. Figma 뱃지는 무채색 테두리 + `neutral/200` 텍스트이므로 `color="neutral"`을 쓴다.

## R-008. Header 아이콘 6종 — `IconButton` 불가, 직접 구현

**결정: 직접 구현한다.** 근거를 남긴다(FR-017).

설치본 `IconButtonProps.icon`은 54개 고정 문자열 union이다: `del, edit, link_off, link_on, plus, minus, close, detail, show, hide, refresh, layer, favorite, favorite_fill, filter, download, fold, spread, copy, etc, excel, ai, reset, csv, prev, next, play, stop, fullScreen, standardScreen, setting, pdf, list, grid, expand, reduce, graph, time` 및 `_sm` 계열.

- Figma가 요구하는 `app`(앱 그리드), `alarm`(종), `logout`, `more`(⋯), 프로필 글리프는 union에 없다.
- `fold`·`setting`은 이름은 있으나 글리프 일치를 확인할 수단이 없다. Figma 스킬 규칙상 이름 일치만으로 아이콘을 대체하지 않는다.
- 커스텀 SVG를 넘길 prop이 없다(`icon`이 유일한 아이콘 입력이며 `className`·`style`은 타입에서 제외).
- `Icon` 컴포넌트도 `'prev'|'next'|'prevWhite'|'nextWhite'` 4종뿐이라 대체 불가.

따라서 Figma에서 내보낸 SVG 자산을 `<img>`로 렌더하는 32px 버튼을 직접 구현한다. Figma에 hover/active 상태 정의가 없으므로(R-001) 상태 표현을 임의로 만들지 않는다.

## R-009. Navigation 메뉴 목록 — `Tree` 불가

**결정: 사용하지 않는다.**

- `TRE-LAYOUT-SEARCH` + `TRE-LAYOUT-TITLE`: 트리는 상단에 검색·제목 영역을 갖는 구조다. Figma LNB에는 없다(`config.searchable=false`로 숨길 수는 있다).
- `TRE-INTERACTION-EXPAND.02` / `config.autoCollapseOthers` 기본 `true`: 형제 그룹 자동 접기가 기본이며 FR-010(다중 펼침 유지)과 반대다.
- `TRE-LAYOUT-HIERARCHY`: 계층 연결선·들여쓰기·펼침 affordance가 컴포넌트 내장 표현이다. Figma의 44px/40px 행 규격, 24px 1depth 아이콘, 우측 chevron, 선택 시 `gray/50` 배경 + primary Bold 라벨을 재현할 수 없다. `TreeProps.className`은 있으나 노드 행 내부 스타일까지 제어하지 못한다.
- `TRE-OPT-VIRTUAL`: 가상 스크롤이 내장되어 링크(`<a>`) 기반 라우팅 마크업과 맞물리지 않는다. `onClickNode`로만 이동을 처리하게 되어 새 탭 열기·URL 미리보기가 사라진다.

`Tree`는 "메뉴·카테고리 계층 탐색"을 권장 용도로 명시하지만 위 네 항목이 Figma 규격과 직접 충돌하므로 채택하지 않는다.

## R-010. Navigation 그룹 펼침 — `MultiAccordion` / `Accordion` 불가

**결정: 사용하지 않는다.**

- `MACC-INTERACTION-MULTIPLE`(다중 동시 펼침)은 FR-010과 일치하지만, `MACC-LAYOUT-PANEL`이 "테두리·모서리·패널 간 간격을 갖춘 독립 블록"을 요구한다. Figma LNB 1depth 행은 테두리 없는 44px 행이며 4px gap만 있다. 시각 규격이 정면 충돌한다.
- 설치본 `MultiAccordionProps`는 `components: {label, component}[]`와 radix `AccordionMultipleProps`를 받되 `className`·`style`을 **타입에서 제외**한다. 트리거 행 높이·패딩·선택 배경을 맞출 수단이 없다.
- `Accordion`(single)은 `ACC-INTERACTION-SINGLE`로 동시 1개만 펼치므로 FR-010 위반이다.
- 하위 파트(`AccordionRoot`/`AccordionItem`/`AccordionTrigger`/`AccordionContent`)는 `dist/components/accordion/components/index.d.ts`에만 있고 `dist/exports/*`로 공개되지 않아 루트에서 import할 수 없다.

따라서 Navigation 항목·그룹은 직접 구현한다(FR-017 근거).

## R-011. 재사용 가능한 기존 자산

FR-019에 따라 레이아웃·Navigation 구현 파일은 삭제 후 재작성한다. 다만 다음은 Figma와 무관하거나 일치하므로 새 구현에 그대로 반영한다.

| 기존 자산 | 처리 |
|---|---|
| `useMenuActivation` 판정 규칙(세그먼트 경계 접두어 일치 + 최장 leaf 선택 + 조상 수집) | 규칙 유지. depth 3 관련 가정이 없어 그대로 성립한다. 파일은 재작성 대상이나 알고리즘은 동일하게 옮긴다. |
| `Navigation`의 렌더 중 펼침 합집합 갱신 패턴(FR-010 + FR-012 동시 충족) | 유지. 이펙트로 옮기면 조상 그룹이 한 프레임 접힌 채 그려진다. |
| `router.tsx`의 "menuTree leaf에서 라우트 파생" 구조 | 유지. 메뉴 데이터만 교체되면 라우트가 자동으로 따라온다. |
| `providers.tsx`의 `InnogridUIProvider theme="tabcloudit"` | 검토 필요. 설치본 `ThemeProviderProps.theme`은 `'cloudit'\|'tabcloudit'\|'secloudit'\|'openstackit'\|'aicubeit'`이다. 새 Figma의 선택 색 `#268EFF`는 `cloudit/color/primary/normal` 변수다 → `cloudit`이 후보다. Figma에 테마 프로퍼티 표기가 없어 단정할 수 없으므로 미해결 항목(R-012). |
| `src/shared/assets/icons/**` | 로고와 메뉴 아이콘은 이전 Figma 자산이다. 새 Figma 자산으로 교체한다. |
| `src/index.css`의 `@theme` 토큰 | 다수 재사용 가능(`neutral/*`, `gray/*`). `--color-brand: #A53FF4`는 이전 파일 값이고 새 Figma 선택 색은 `#268EFF`다(교체 대상). `--color-gray-10 #F9F9F9`는 신규 추가 필요. 플랫폼 상태 점은 CMP `#2AE3D4`. |

## R-012. 미해결 항목 (추측하지 않고 남긴다)

1. **Openstack variant 하위 메뉴**: `네트워크`·`스토리지`·`시스템/인프라`의 2depth가 Figma에서 접힌 상태다. 구조 미확인 → 구현하지 않는다.
2. **`InnogridUIProvider` theme 값**: `cloudit` vs `tabcloudit`. Figma에 테마 표기가 없다. 현재 값을 유지하고, 렌더 결과가 Figma 색과 어긋나면 근거와 함께 변경한다.
3. **`MainContent`의 breadcrumb/title 고정 여백(58+28px)**: Figma에 콘텐츠 영역 정의가 없어 적합성 판단 불가. 컴포넌트 기본값을 쓴다.
4. **Header 아이콘·검색창의 hover/active**: Figma `state` variant가 `normal` 하나뿐이다. 상태 표현을 만들지 않는다.
5. **Navigation 접힘(collapsed) 상태**: 두 노드 어디에도 접힌 LNB 디자인이 없다. FR-021 조건에 따라 **접기 토글은 표시만 하고 동작하지 않는다.**
6. **LNB 항목 hover 상태**: `14:179909`의 1depth·2depth 행에 hover variant가 없다(정의된 상태는 normal·선택·펼침 3종). 항목 컴포넌트 정의 노드(`1:12184`)는 MCP로 직접 조회되지 않아 variant 목록 전체를 확인하지 못했다. 상태 표현을 임의로 만들지 않으며, **디자이너에게 LNB hover 정의 유무를 질의할 항목으로 남긴다.** 선행 명세 001 R-004의 hover 근거는 이전 Figma 파일 것이므로 이월하지 않는다.

## R-013. MCP 문서 ↔ 설치본 충돌 기록 (FR-018)

| # | MCP 문서 | 설치본 `@innogrid/ui@0.0.54` | 처리 |
|---|---|---|---|
| 1 | 모든 예제가 `from 'innogrid-ui'` | 패키지명은 `@innogrid/ui` | import 경로는 설치본 기준 |
| 2 | `Badge.color` 타입 문자열이 잘림, 기본값 `'warning'`, 설명 `'normal'` | 7값 union, 기본값 미표기 | 설치본 union 사용 + `color` 명시 전달 |
| 3 | `Layout` props 표가 6개 컴포넌트의 prop을 한 표에 혼재 | 컴포넌트별로 분리 export | 컴포넌트별 `.d.ts` 기준 |
| 4 | `SearchInput` props 표의 `type` 열이 전부 `null` | R-006의 구체 타입 존재 | 설치본 기준 |
| 5 | `Tree` props 표에 `checkable`이 `required: true` | `TreeProps.checkable?`는 선택 | 설치본 기준(미채택이라 영향 없음) |
| 6 | `Accordion` 하위 파트 문서화 | `dist/exports/*`에 미포함 → 루트 import 불가 | 사용 불가로 판단 |
| 7 | `MainNav` 문서에 슬롯의 DOM 요소·aria 관련 언급 없음 | 실제 구현이 `<nav>` 요소를 렌더링하며 `children`·`className`만 받아 aria 속성을 전달할 수 없음 | 내부 Navigation 루트를 `div`로 두어 랜드마크 중첩을 피한다. 바깥 `<nav>`에 접근 가능한 이름은 부여할 수 없다(구현 중 확인, T048) |

충돌은 모두 "설치본에 존재하는 것만 사용한다"로 해소했다. 추측으로 메운 항목은 없다.

## R-014. Figma 자산 처리

`get_design_context`가 반환한 아이콘·로고 URL은 약 7일 후 만료된다. 커밋할 코드는 자산 바이트를 내려받아 `src/shared/assets/icons/` 아래에 저장하고 정적 import한다. SVG를 손으로 그리지 않는다(figma-design-to-code 규칙).

필요 자산: GNB 6종(fold, app, alarm, setting, logout, more) + 프로필 + 로고, LNB chevron 2종(normal/open) + 1depth 메뉴 아이콘 8종.

## R-015. 구현 중 확인된 사항 (T063)

`npm run dev` + 브라우저 검증(2026-08-31)에서 관찰한 내용이다. R-012의 미해결 항목은 임의로 결정하지 않고 상태만 기록한다.

- **R-012-2 (theme 값)**: 선택 행의 색이 `rgb(38,142,255)` = `#268EFF`로 Figma와 일치한다. 이 값은 프로젝트 Tailwind 토큰 `--color-brand`에서 오며 `InnogridUIProvider` theme과 무관하다. 따라서 이번 검증으로는 `cloudit` / `tabcloudit` 중 무엇이 맞는지 판정할 근거가 생기지 않았다. 현행 `tabcloudit` 유지.
- **R-012-3 (MainContent 여백)**: `breadcrumb`/`title` 미전달 시 58+28px 영역이 실제로 유지된다. 콘텐츠가 비어 있어 시각적 문제는 확인되지 않았다. Figma에 콘텐츠 영역 정의가 생기면 재검토한다.
- **R-012-6 (LNB hover)**: hover 표현 없이 구현했다. 마우스 오버 시 시각 피드백이 없다는 점을 디자이너 질의 시 함께 전달할 것.
- **Figma 자산 서비스 오류**: `imgLnb3`(3fa9b8a7…)와 `imgLnb`(04ba3580…) 두 URL이 모두 `보고서` 아이콘 대신 `대시보드`의 4분할 그리드 글리프를 반환했다. 노드 `1:6609`의 행 전체를 SVG로 내보내(`defaultFormat: svg`) 그 안의 `LNB_메뉴_아이콘 > Group 40816` 벡터를 추출하고 24×24 좌표계로 옮겨 `menu/report.svg`를 만들었다. 경로 데이터는 Figma가 내보낸 값 그대로이며 손으로 그리지 않았다.
- **검증 수치**: 1depth 행 44px, 2depth 행 40px, 내비 슬롯 248px `overflow-y:auto`(배경 `#F9F9F9`), 헤더 60px, 문서 전체 스크롤 없음, 리프 링크 22개, 그룹 8개, 콘솔 오류 없음.
