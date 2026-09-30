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

~~**Openstack variant는 이번 메뉴 데이터에 포함하지 않는다.**~~ (2026-09-30 증분으로 대체 — R-015-3) 당초 이유는 (1) 플랫폼 전환 동작이 명세상 범위 외, (2) `네트워크`·`스토리지`·`시스템/인프라` 1depth가 접힌 상태여서 하위 확인 불가였다. (1)은 사용자 요청으로 해제됐고, (2)는 여전히 유효하므로 **보이는 항목만** Openstack 트리에 포함하고 접힌 그룹은 하위 없이 등록한다.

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

1. **Openstack variant 하위 메뉴**: `네트워크`·`스토리지`·`시스템/인프라`의 2depth가 Figma에서 접힌 상태다. 구조 미확인 → 하위는 구현하지 않는다. (2026-09-30: Openstack variant 자체는 R-015-3으로 범위에 들어왔고, 접힌 그룹은 `children: []`로 등록한다. 이 항목은 R-015-9-1로 승계)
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

---

## R-014. Navigation 인터랙션 애니메이션 (증분 요청 2026-09-21)

사용자 요청: "좌측 네비게이션 각 메뉴별로 마우스 올렸을 때, 클릭할 때의 애니메이션 추가".

### R-014-1. Figma는 여전히 근거를 주지 않는다 (재검증)

`get_metadata(14:179909)` 재확인: 자식은 `Property 1=CMP`, `Property 1=Openstack` 둘뿐이다. LNB 행에 `state=hover` / `state=pressed` variant가 없다. `search_design_system("LNB menu item hover pressed state")`도 상태 컴포넌트·모션 변수를 하나도 반환하지 않았다(`variables: []`, `styles: []`).

→ R-012-6은 유효하다. **Figma는 이 증분의 근거가 아니다.**

### R-014-2. 근거는 설치본 `@innogrid/ui@0.0.54`의 실측 모션 규약이다

Constitution I은 "Figma가 최종 UI의 구조·시각 요구의 권위, innogrid-ui MCP가 그것을 코드로 구현하는 권위"라고 규정한다. Figma가 침묵하는 영역에서 임의로 값을 지어내는 대신, 설치본 CSS에 실제로 존재하는 규약을 측정해 따랐다.

`node_modules/@innogrid/ui/dist/assets/*.css` 전수 grep 결과:

| 규약 | 실측값 | 출처 파일 |
|---|---|---|
| 목록 항목 hover 배경 | `background-color:#f2f2f2` + `transition:background-color .2s ease-in-out` | `Tree.css`의 `_selectOption_`(Select 메뉴 옵션) |
| 행 hover 글자색 | `#525252` → `#1a1a1a`, `transition:color .15s` | `Tree.css`의 `_treeNodeTitle_` / `_treeNode_:hover` |
| 행 hover 아이콘색 | `#525252` → `#1a1a1a`, `transition:background-color .15s` (mask + background-color 기법) | `Tree.css`의 `_treeNodeIcon_` |
| 펼침 chevron 회전 | `transform:rotate(90deg)` (Tree), `transition:transform .15s ease-in-out` (Switch `_thumb_`) | `Tree.css`, `Switch` CSS |
| 그룹 펼침/접힘 | `animation:_slideDown_ .25s ease-in-out` / `_slideUp_ .2s ease-in-out` | `AccordionTrigger.css` |
| press(`:active`) 피드백 | 글자색을 primary(`#06f`)로 전환 | `AccordionTrigger.css`, `_cell_ a:active` |
| 전체 빈도 1위 | `transition:all .2s ease-in-out` (15회) | 전 컴포넌트 |

**결정**: 지속시간·이징·hover 배경·press 표현을 위 실측값에서만 가져온다. 새 값을 발명하지 않는다.

`#f2f2f2`는 이미 `--color-gray-25`로, `#1a1a1a`는 `--color-gray-900`으로 `src/index.css`에 있다. **신규 토큰이 필요 없다.**

### R-014-3. press 색은 `#06f`가 아니라 `--color-brand`(#268eff)다

설치본의 `:active` 규약은 "글자색을 primary로"다. 다만 설치본이 쓰는 `#06f`는 `tabcloudit` 테마의 primary이고, 이 화면의 선택 색은 Figma 14:180148이 확정한 `cloudit/color/primary/normal` = `#268EFF`(`--color-brand`)다(R-002). 같은 화면에서 선택 상태가 `#268EFF`인데 press만 `#0066FF`가 되면 두 파란색이 충돌한다.

**결정**: 규약(“press = primary 글자색”)은 따르고, 값은 이 화면의 primary인 `--color-brand`를 쓴다.

### R-014-4. chevron 회전을 하려면 아이콘 기법을 바꿔야 한다

현재 `NavigationItem`은 `chevron-normal.svg`(아래, `fill=#666666`)와 `chevron-open.svg`(위, `fill=#1A1A1A`) **두 장을 `<img src>`로 교체**한다.

두 SVG의 path는 기하학적으로 180° 관계지만 **fill 색이 다르다**. 따라서 한 장을 `rotate(180deg)`로 돌리는 것만으로는 펼침 시 `#1A1A1A`가 되는 Figma 규격을 만족할 수 없고, `<img>`는 CSS로 색을 바꿀 수 없다.

**결정**: 설치본 `Tree`가 쓰는 기법을 그대로 가져온다 — `mask-image`로 글리프를 깔고 `background-color`로 색을 준다. 그러면 `transform`(회전)과 `background-color`(색)를 **둘 다 transition**할 수 있다.

- 글리프는 `chevron-normal.svg`(아래 방향) 하나만 쓴다.
- 접힘 = `rotate(0)` + `--color-gray-500`(#666666), 펼침 = `rotate(180deg)` + `--color-gray-900`(#1A1A1A).
- `chevron-open.svg`는 참조가 사라지므로 삭제한다.

**대안 기각**: 두 `<img>`를 겹쳐 opacity 크로스페이드 — DOM 노드가 늘고, 회전이라는 실제 동작 대신 페이드로 속이며, 설치본에 그런 규약이 없다.

### R-014-5. 1depth 메뉴 아이콘은 회전 기법 대상이 아니다

1depth의 24px 메뉴 아이콘 8종은 Figma에서 내보낸 다색 글리프다. 단색 mask 기법으로 옮기면 원본 색이 사라진다. **hover 시 색을 바꾸지 않고 그대로 둔다.**

### R-014-6. 그룹 펼침 애니메이션의 구현 제약

현재 `Navigation.tsx`는 `{isExpanded && <ul>…}`로 자식을 **언마운트**한다. 언마운트되는 노드에는 접힘(`slideUp`) 애니메이션을 걸 수 없다.

검토한 선택지:

| 안 | 판정 |
|---|---|
| `@innogrid/ui`의 `Accordion`/`MultiAccordion` 채택 | **기각**. R-009/R-010에서 이미 기각된 근거(패널 시각 규격 충돌, `className` 타입 제외, single 펼침)가 그대로 유효하다. |
| 애니메이션 라이브러리 추가(framer-motion 등) | **기각**. Constitution III — 신규 패키지 금지. |
| CSS grid `grid-template-rows: 0fr → 1fr` 전환 | **채택**. 자식을 항상 마운트한 채 래퍼만 전환한다. 높이를 미리 알 필요가 없고 JS가 없다. `overflow:hidden` 필요. |
| `max-height` 전환 | 기각. 임의 상한값을 정해야 하고(=추측), 항목 수에 따라 속도가 달라진다. |

**결정**: `grid-template-rows` 전환. 지속시간은 설치본 Accordion 규약을 따라 **펼침 .25s / 접힘 .2s, ease-in-out**.

접힌 그룹의 자식이 DOM에 남으므로 `aria-hidden`과 링크 포커스 차단이 필요하다 → 접힘 래퍼에 `inert`를 준다.

### R-014-7. `prefers-reduced-motion`

설치본 CSS에는 `prefers-reduced-motion` 쿼리가 **없다**(grep 0건). 명세 002는 접근성을 "디자인 시스템이 기본 제공하는 수준"으로 한정했다(Assumptions).

**결정**: 이번 증분이 새로 도입하는 전환에 한해 `@media (prefers-reduced-motion: reduce)`에서 `transition`/`animation`을 끈다. 설치본 컴포넌트에는 손대지 않는다. 사용자가 OS에서 모션 축소를 켠 경우 상태 표현(색·배경·회전 각도)은 그대로 유지되고 **전환만 즉시** 일어난다.

### R-014-8. 미해결 — 디자이너 확인 필요

1. hover 배경 `#F2F2F2`(gray-25)는 설치본 Select 옵션 규약에서 가져온 값이다. LNB 선택 배경은 `gray-50`(#E8E8E8)이라 hover가 한 단계 연하다. 의도한 위계인지 Figma에 LNB hover variant를 추가해 확정받아야 한다.
2. 선택된 리프 위에 hover했을 때의 표현이 Figma에 없다. 이번 구현은 **선택 상태를 유지하고 hover 배경을 덧입히지 않는다**(선택이 hover보다 강한 상태). 확정 필요.
3. press 표현의 존재 자체가 Figma에 없다. R-014-3의 규약 차용으로 구현하되 디자이너 확인 대상이다.

### R-014-9. 구현 중 정정 — chevron 전환 대상은 `transform`이 아니라 `rotate` (2026-09-21 실측)

R-014-4의 초안과 contracts/navigation-motion.md 4는 회전 전환을 `transition: transform 150ms`로 적었다. 브라우저 실측 결과 **동작하지 않았다**.

원인: Tailwind 4의 `rotate-180`은 `transform: rotate(180deg)`가 아니라 독립 CSS 속성 `rotate: 180deg`를 낸다. 실측 computed style은 `rotate: "180deg"`, `transform: "none"`이었다. `transform`을 전환 대상으로 선언하면 각도는 적용되지만 전환은 걸리지 않는다.

조치: `src/index.css`의 `.nav-chevron`을 `transition: rotate 150ms ease-in-out, background-color 150ms ease-in-out`으로 고쳤다. 수정 후 실측에서 `rotate: 180deg → 107.15deg → none`으로 보간됨을 확인했다.

계약 문서(contracts/navigation-motion.md 4)와 `src/index.css` 주석에 같은 내용을 반영했다. 지속시간 150ms는 R-014-2 실측값 그대로이며 바뀌지 않았다.

### R-014-10. R-012-6 해소

R-012-6("LNB hover 표현 없음 — 디자이너 질의 시 전달할 것")은 이 증분으로 해소됐다. 후속 질의 항목은 R-014-8의 3건으로 대체된다.


---

## R-015. 플랫폼 전환 (증분 요청 2026-09-30)

사용자 요청: "헤더 좌측 앱 버튼 → Figma와 같은 플랫폼 전환 UI. 플랫폼은 CMP·Openstack 둘. 기본 CMP. 선택 시 LNB 메뉴 교체. CMP 보존. Openstack 메뉴는 최신 Figma에 보이는 것만. 다른 플랫폼·플랫폼 목록 API 추가 금지."

조사 출처: Figma MCP `get_metadata` / `get_design_context` / `get_screenshot` — 파일 `PuiZBVgfA7nUCKunjFessY`, 노드 `593:79754`(Section 11, 전환 UI), `591:78891`(LNB_AIMSCloud, CMP·Openstack variant). innogrid-ui MCP snapshot 2026-08-27 + 설치본 `@innogrid/ui@0.0.54`. 현재 소스(`Header.tsx`, `PlatformSelector.tsx`, `Navigation.tsx`, `menuTree.ts`, `useMenuActivation.ts`, `router.tsx`, `AppLayout.tsx`, `features/auth/*`).

이 증분으로 R-003의 "Openstack variant는 포함하지 않는다"와 R-012-1은 **부분 해소**된다(아래 R-015-3). spec Assumptions의 "플랫폼 선택 후 동작 범위 외"는 삭제됐다.

### R-015-1. Figma 593:79754 — 전환 UI의 열림·닫힘 상태

Section 11은 GNB 인스턴스 4개 + `image 4` 2개로 구성된다(같은 쌍이 2회 중복 배치돼 있어 유효 상태는 2개다).

| 상태 | 노드 | 내용 |
|---|---|---|
| 닫힘 | `591:78969` (= `591:79051`) | GNB 1412×60. 좌측 `app` 아이콘(32px) + 로고, 우측 `logout` + 프로필. 현재 `Header.tsx` 구성과 동일 |
| 열림 | `591:78970` (= `591:79052`) + `591:78971` (= `591:79053`) | GNB 아래에 패널 이미지가 붙는다 |

**패널은 컴포넌트가 아니라 래스터 이미지**(`image 4`, rounded-rectangle 201×264, PNG)다. 따라서 벡터 치수·색 변수·텍스트 스타일을 MCP로 읽을 수 없다. 이미지에서 육안 확인 가능한 내용:

- 상단 제목 `플랫폼`(회색 소형 텍스트)
- 항목 5행: `CMP`(선택 — 연한 파랑 배경 + 파란 Bold 라벨), `Openstack`, `VMWare`, `Openshift`, `Kubernetes`(각 정사각 컬러 아이콘 + 라벨)
- 배치: 패널 좌측 x = GNB 좌측 + 20px, 패널 상단 y = GNB 하단 − 4px(GNB y 204~264, 이미지 y 260). 앱 버튼(x 14~46) 아래 왼쪽 정렬에 가깝다
- 흰 배경, 옅은 그림자

**열림 상태의 앱 아이콘**: 두 GNB 인스턴스가 참조하는 `app` SVG를 내려받아 비교한 결과 바이트가 동일(4,428B)하고 현재 `src/shared/assets/icons/gnb-app.svg`와도 동일하다. → **열림 상태에서 트리거 아이콘의 시각 변화는 정의되지 않았다.** 상태 표현을 만들지 않는다(R-012-4와 같은 처리).

**사용자 확정 사항과의 차이**: 이미지에는 플랫폼 5개가 보이지만, 사용자가 CMP·Openstack 2개로 확정했고 다른 플랫폼과 목록 API 추가를 금지했다. 따라서 항목은 2개만 렌더한다. 이 차이는 spec Clarifications 2026-09-30에 기록됐다.

### R-015-2. Figma 591:78891 — LNB CMP variant 재확인 (FR-020)

`591:78892`(`Property 1=CMP`)의 보이는 항목: 1depth 8 / 2depth 22로 R-003 표와 **동일**하다(대시보드·토폴로지·네트워크·관측·보고서·미터링/빌링·지능형 예측 진단·자산 관리). hidden 레이어: 1depth 2개(`591:78896`, `591:78917`) + 2depth 프레임 2개(`591:78902`, `591:78940`)가 있으나 hidden이므로 근거로 쓰지 않는다. `LNB_배포영역`(`591:78894`)은 CMP variant에서 **hidden**이다.

현재 `menuTree.ts`는 이 Figma와 다르다 — `보고서`·`미터링/빌링`·`네트워크 > 토폴로지 관리`가 주석 처리돼 있고, Figma에 없는 `권한 관리`(specs/027)가 추가돼 있다(그룹 6 + 권한 관리 = 7, 리프 19). 이 차이는 003~027 각 스펙의 사용자 결정에 따른 것이며, **사용자 요청 5항("CMP 메뉴는 현재 구현과 동작을 보존")에 따라 이번 증분에서 CMP 트리를 건드리지 않는다.** FR-020의 차이 기록 의무는 이 문장으로 갈음한다.

### R-015-3. Figma 591:78943 — LNB Openstack variant 인벤토리

보이는 항목만 기록한다. hidden 프레임 `591:78957`(2depth 3개)·`591:78965`(2depth 2개)·1depth `591:78948`·`591:78963`은 **hidden이므로 어떤 그룹의 하위인지 판정할 수 없어 제외**한다(사용자 요청 6항).

| 순서 | depth | 라벨 | 노드 | 아이콘 노드 | Figma 상태 | 하위 확인 |
|---|---|---|---|---|---|---|
| 1 | 1 | 컴퓨트 | `591:78949` | `I591:78949;4772:54290` | 펼침(Bold `gray/900`, chevron open) | 6개 확인 |
| 1-1 | 2 | 가상서버 | `591:78951` | — | normal | leaf |
| 1-2 | 2 | 하이퍼바이저(노드) | `591:78952` | — | normal | leaf |
| 1-3 | 2 | 호스트 집합 | `591:78953` | — | normal | leaf |
| 1-4 | 2 | 사양 | `591:78954` | — | normal | leaf |
| 1-5 | 2 | 이미지 | `591:78955` | — | normal | leaf |
| 1-6 | 2 | 키페어 | `591:78956` | — | **선택**(`gray/50` 배경, Bold `#268EFF`) — 예시 상태 | leaf |
| 2 | 1 | 네트워크 | `591:78961` | `I591:78961;4772:54282` | 접힘(normal, chevron normal) | **하위 없음(미확인)** |
| 3 | 1 | 스토리지 | `591:78962` | `I591:78962;4772:54282` | 접힘 | **하위 없음(미확인)** |
| 4 | 1 | 시스템 / 인프라 | `591:78964` | `I591:78964;4772:54282` | 접힘 | **하위 없음(미확인)** |

라벨 표기는 Figma 텍스트 그대로다(`시스템 / 인프라`는 슬래시 양쪽 공백 포함, `하이퍼바이저(노드)`는 괄호 붙여 쓰기).

**행 규격·상태 표현**은 CMP와 같은 `LNB_1depth 메뉴_44` / `LNB_2depth 메뉴_40` 컴포넌트 인스턴스다(44px/40px, `pl 40`, 선택 = `gray/50` + Bold `#268EFF`). 기존 `NavigationItem`을 그대로 쓸 수 있다.

**아이콘**: 4종 모두 24px 단색(`#666666`) 글리프다. `네트워크` 아이콘 SVG를 내려받아 CMP `menu/network.svg`와 path 데이터를 비교한 결과 **동일**하다 → 재사용한다. `컴퓨트`·`스토리지`·`시스템 / 인프라` 3종은 신규 자산이며 구현 시 Figma에서 내려받아 `src/shared/assets/icons/menu/`에 저장한다(R-014 자산 규칙: 손으로 그리지 않음, URL 7일 만료).

**선택 상태의 의미**: Figma가 `키페어`를 선택 상태로 그린 것은 선택 표현 예시이며 진입 기본 페이지 지정이 아니다(CMP variant도 특정 항목을 선택 상태로 그리지 않았고, 001/002에서 같은 판단을 했다).

**하위 미확인 그룹의 처리**: `네트워크`·`스토리지`·`시스템 / 인프라`는 `children`이 없는 1depth 항목이 된다. 현재 `MenuItem` 모델에서 `children` 없음 = leaf = 라우트 + 링크다. 그러나 이 세 항목은 "하위가 있으나 미확인"이므로 leaf로 취급해 라우트를 만들면 존재하지 않는 페이지를 만드는 추측이 된다. → **`children: []`(빈 그룹)로 등록**해 그룹으로 렌더(chevron 표시, 클릭 시 펼침/접힘만, 라우트 없음)한다. 빈 그룹은 펼쳐도 자식이 없다. 이 처리는 data-model 7에 명시하고 디자이너 확인 항목(R-015-9)으로 남긴다.

### R-015-4. Openstack variant에만 있는 `LNB_배포영역` (`591:78946`)

플랫폼 영역 바로 아래, 높이 48px(`p 8px`), 내부는 드롭다운 1개: 32px, 흰 배경, `border #DEDEDE`, `radius 4`, `pl 14 / pr 10`, placeholder `배포영역을 선택해주세요.`(13px Medium `gray/200 #B8B8B8`), 우측 16px 화살표. 하단 보더 `gray/50`.

- 대응 컴포넌트: `Select`(`SEL-LAYOUT-SIZE` medium = 32px, `placeholder`, `customSize.width`). 설치본 `SelectProps`는 specs/010·027에서 이미 검증됐다(`isDisabled`, `isError` 등).
- **데이터 출처가 없다.** 배포영역 목록 API는 이번 요청에서 추가 금지 대상("플랫폼 목록 조회 API" 금지와 같은 취지로 해석)이며, specs/010의 `area-candidates`는 알람 도메인 전용이라 LNB 전역에 쓸 근거가 없다.
- **결정(2026-09-30 clarify): 권고안 채택 — 표시 전용.** 권고안: Figma대로 `Select`를 배치하되 `options=[]`·`isDisabled`로 두고 placeholder만 표시한다(표시 전용 — 검색창 처리와 같은 선례 R-006). 대안: 이번 증분에서 배치 자체를 생략.

### R-015-5. 전환 UI — `DropdownMenu` 채택

**결정: 설치본 `DropdownMenu`를 사용한다.** 직접 구현하지 않는다(Constitution I).

MCP 근거(`DDM-*`):

| 요구 | 기능 ID | 판정 |
|---|---|---|
| 앱 버튼을 트리거로 그대로 사용 | `DDM-LAYOUT-TRIGGER` "호출부가 제공한 트리거 UI를 그대로 버튼 역할로" | 현재 `<button aria-label="앱">`을 `children`으로 넘긴다 |
| 제목 `플랫폼` | `DDM-LAYOUT-GROUP` "그룹 제목을 제공하면 묶음 위에 제목" | `menus=[{ label: '플랫폼', groupItems: [...] }]` |
| 현재 플랫폼 선택 표시 | `DDM-LAYOUT-CHECKBOX` + `DDM-FEEDBACK-CHECKED` | `checked: true` 항목 → 설치본 CSS `[data-state=checked]{color:#06f;background-color:#f5f9ff}` |
| 항목 선택·바깥 클릭·Esc 닫힘, 제어 모드 | `DDM-INTERACTION-OPEN`, `DDM-INTERACTION-SELECT` | `open`/`onOpenChange` 또는 비제어. 선택 후 닫힘이 기본 |
| 트리거 아래 왼쪽 정렬 | `DDM-LAYOUT-PLACEMENT` | `side="bottom"`, `align="start"` |
| 헤더·다른 떠 있는 UI와 겹침 | `DDM-SYS-LAYER` | `zIndex` 필요 시 지정 |

설치본 확인(`dist/exports/overlay.d.ts` → `components/dropdownMenu/DropdownMenu.d.ts`, `type.d.ts`):

```ts
DropdownMenuProps = { children; menus: DropdownMenuData[]; modal?; open?; onOpenChange?; defaultOpen?;
  side?: 'top'|'bottom'|'left'|'right'; align?: 'start'|'center'|'end'; color?; zIndex?: number }
DropdownMenuBaseItem = { label: ReactNode; color?; onSelect?(event: Event); disabled?; checked?: boolean|'indeterminate';
  onCheckedChange?(checked: boolean); hasSeparator? }
DropdownMenuWithGroupItems = { label?: ReactNode; groupItems: DropdownMenuItem[] }
```

`label`이 `ReactNode`이므로 아이콘 + 텍스트 조합을 넣을 수 있다. `className`·`style`은 타입에 없다(다른 컴포넌트와 동일).

설치본 CSS 실측(`dist/assets/DropdownMenuContent.css`):

| 요소 | 값 |
|---|---|
| 패널 | `padding 6px; border 1px solid #525252; radius 4px; bg #fff; box-shadow 0 3px 10px #00000026; margin-top 1px`, 열림 애니메이션 `.4s cubic-bezier(.16,1,.3,1)` |
| 그룹 제목 | `12px Medium #999; padding 10px 10px 6px` |
| 항목 | `min-height 36px; padding 5px 14px; gap 8px; 13px Medium #525252; radius 3px` |
| 항목 hover | `bg #f2f2f2; color #1a1a1a; transition .2s` |
| 항목 checked | `color #06f; bg #f5f9ff` |

**Figma 이미지와의 차이(측정 불가로 수용)**: 이미지의 선택 항목은 파란 Bold 라벨 + 연한 파랑 배경으로 설치본 `checked` 표현(`#06f` + `#f5f9ff`)과 같은 계열이다. 이미지 패널의 테두리는 설치본 `#525252`보다 옅어 보이고 폭 201px은 내용에 따라 자동 결정된다. 체크형 항목은 라이브러리가 체크 표시를 그릴 수 있으나 이미지에는 체크 표시가 없다. 래스터라 검증 불가한 차이는 컴포넌트 기본값을 따르고 디자이너 확인 항목으로 남긴다(R-015-9-3).

**`checked` vs 직접 강조**: 선택 표시를 위해 `checked`를 쓰면 `onCheckedChange`가 아닌 `onSelect`도 함께 호출되는지 설치본 타입만으로는 확정할 수 없다(`DDM-INTERACTION-CHECK`는 "체크형이 아닌 항목과 동일한 선택 콜백을 쓰지 않음"이라고 적혀 있다). → **체크형 항목에는 `onCheckedChange`로 전환을 처리**한다. 구현 중 실측해 다르면 R-015-10에 기록한다.

**기각한 대안**:

- `Popover`(설치본 export 있음): `PopoverProps = { children; iconPath: string; side?; variant?: 'gray'|'blue'; defaultOpen?; contentClassName? }`. 트리거를 호출부가 넘길 수 없고(`iconPath` 문자열로 아이콘 트리거를 컴포넌트가 만든다) MCP 문서 페이지가 없다(`search_docs("Popover")` 0건). 검증 불가 API는 쓰지 않는다(FR-018).
- 직접 구현(포털 + 바깥 클릭·Esc 처리): 대응 컴포넌트가 존재하므로 Constitution I 위반.

**플랫폼 아이콘(`C`·`O` 컬러 정사각)**: 이미지 안에만 존재하는 래스터 요소로 벡터 자산이 없다. SVG를 손으로 그리지 않는다는 R-014 규칙에 따라 **아이콘은 넣지 않고 라벨 텍스트만** 표시한다. 디자이너가 벡터 자산을 제공하면 추가한다(R-015-9-3).

### R-015-6. 현재 플랫폼의 판정 — 경로 파생 (Zustand 저장 기각)

| 안 | 새로고침 | 직접 URL | 뒤로/앞으로 | 로그인 복귀 | 판정 |
|---|---|---|---|---|---|
| A. Zustand + sessionStorage 영속 | 복원됨 | URL과 store가 어긋날 수 있음(CMP 경로인데 Openstack 메뉴) | history 이동에 store가 반응하지 않음 → 불일치 | 별도 동기화 필요 | 기각 |
| B. URL 접두어에서 파생(`/openstack/*` = Openstack, 나머지 = CMP) | 경로 그대로 → 일치 | 일치 | history가 곧 상태 → 일치 | `returnTo`가 경로를 보존 → 자동 일치 | **채택** |

B는 `useMenuActivation`이 이미 "입력이 `pathname` 하나뿐이라 메뉴 클릭·주소 입력·새로고침·뒤/앞에서 동일 동작"인 것과 같은 원리다(data-model 3). 새 전역 상태·새 store·새 영속 키가 필요 없다(Constitution III·V). 기존 `authStore`는 인증 전용이라 플랫폼 필드를 추가하지 않는다.

CMP 경로는 접두어 없이 **그대로** 유지한다(FR-026 회귀 금지). Openstack 접두어는 FR-022 규칙(소문자 하이픈 영문)으로 `/openstack`이다.

### R-015-7. 플랫폼별 라우트·콘텐츠 처리

- 라우트 파생: `router.tsx`는 `flattenLeafItems()`로 CMP 리프 라우트를 만든다. Openstack 리프도 같은 함수에 Openstack 트리를 넘겨 파생한다(구조 재사용, R-011).
- Openstack 리프 element: **전용 자리표시 `NotImplementedPage`**(가칭). 기존 `PlaceholderPage`는 빈 `div`라 "미구현"임을 사용자가 알 수 없고, `pageElements` 매핑에 CMP 페이지가 붙지 않도록 Openstack 파생 라우트는 `pageElements`를 조회하지 않는다(FR-032). 안내 문구는 Figma에 정의가 없어 최소 문구로 두고 디자이너 확인 항목으로 남긴다(R-015-9-4).
- Openstack 루트 `/openstack`(진입 경로): 같은 자리표시 화면. 선택 메뉴 없음(FR-014). 기본 진입 리프로 리다이렉트하지 않는다 — Figma에 Openstack 기본 화면 정의가 없다(CMP의 `/ → /dashboard/gpu`는 specs/003의 사용자 결정이며 Openstack에는 대응 결정이 없다).
- `/openstack/*` 폴백: Openstack 메뉴 유지 + 자리표시(Edge Case).
- handle(breadcrumb·title): 부여하지 않는다(FR-033). `AppLayout`은 handle이 없으면 슬롯을 비운다(현행 동작). 기존 `pageHandles`의 breadcrumb 첫 요소 `'CMP'`는 CMP 전용 값으로 그대로 둔다.
- `useMenuActivation`: 현재 `menuTree`를 모듈 상수로 직접 참조한다. 플랫폼 트리를 인자로 받도록 바꾸되 알고리즘은 동일하다(FR-031).
- `Navigation`의 `expandedGroups`: 경로 기반 집합이라 두 플랫폼의 경로가 접두어로 분리되어 충돌하지 않는다. 플랫폼이 바뀌어도 초기화하지 않는다(다른 트리의 경로는 렌더되지 않으므로 무해).

### R-015-8. 인증·로그인·로그아웃 영향

- `useLogout` → `/login` replace. 플랫폼과 무관.
- `RequireAuth` → `buildLoginPath(pathname, search)`로 `returnTo`에 현재 경로를 보존. `isInternalPath`는 `/`로 시작하는 내부 경로를 모두 허용하므로 `/openstack/...`도 그대로 복귀한다. 코드 변경 불필요.
- 로그인 후 기본 `DEFAULT_PATH = '/'` → `Navigate to /dashboard/gpu` → CMP. FR-026 충족.
- `AuthenticatedShell`/`RequireAuth`는 `/` 아래 모든 자식에 적용되므로 `/openstack/*`도 자동으로 보호 라우트다.

→ **auth 모듈 변경 0건.** 확인 시나리오는 quickstart P-10~P-12.

### R-015-9. 사용자·디자이너 확인 항목 (추측하지 않고 남긴다)

1. **Openstack 접힌 그룹 3개의 하위 메뉴**(네트워크·스토리지·시스템 / 인프라): Figma에 하위가 없다. `children: []` 빈 그룹 처리는 **사용자 확정(clarify 2026-09-30)**. hidden 프레임 `591:78957`·`591:78965`가 이들의 하위인지는 디자이너 확인 대기.
2. **배포영역 드롭다운**(R-015-4): **확정(clarify 2026-09-30) — 표시 전용 배치.** 데이터 출처(API) 확정 시 옵션 연결.
3. **전환 UI 세부 표현**: 래스터 이미지라 검증 불가한 항목 — 플랫폼 컬러 아이콘 벡터 자산, 패널 테두리 색, 체크형 항목의 체크 표시 유무, 라벨 표기(`Openstack` vs LNB의 `OPENSTACK`). 이번 구현은 설치본 기본 표현을 쓴다.
4. **미구현 안내 화면 문구·표현**: **확정(clarify 2026-09-30)** — `준비 중인 화면입니다.` 1줄, breadcrumb·title 없음. Figma 정의가 생기면 교체.
5. **Openstack 진입 시 기본 페이지**: **확정(clarify 2026-09-30)** — `/openstack` 루트(리프 리다이렉트 없음). CMP 복귀는 항상 `/`이며 이전 페이지 복원 없음.
6. **열림 상태 트리거(앱 버튼) 표현**: Figma에서 아이콘이 동일(R-015-1). 상태 표현 없음.

### R-015-10. 구현 중 확인 사항 (2026-09-30 구현)

- **체크형 항목 콜백**: 설치본 `DropdownMenuContent-*.js`를 읽은 결과 `checked !== undefined`인 항목은 radix `CheckboxItem`으로 렌더되며 `onSelect`와 `onCheckedChange`를 **둘 다** 전달한다. ItemIndicator를 렌더하지 않아 체크 표시가 없다(Figma 이미지와 일치). 구현은 `onCheckedChange`만 넘겨 중복 이동을 피했다. 선택 후 패널은 기본 동작으로 닫힌다(실측 `aria-expanded=false`).
- **트리거**: `DropdownMenu`는 `Trigger asChild`로 children을 감싼다 → 기존 `<button>`이 그대로 radix 트리거가 되어 `aria-haspopup="menu"`, `aria-expanded`, `data-state`, `id`, Enter/Space/ArrowDown 열기, Esc 닫기를 얻는다. 버튼 중첩 없음.
- **패널 위치 실측**: 트리거 x=14·bottom=46 → 패널 x=14·top=51 (`side="bottom" align="start"`, 설치본 `margin-top:1px` + radix sideOffset). Figma 이미지는 GNB 좌측 +20px·GNB 하단 −4px에 패널이 있어 약 6px/9px 차이가 있으나 래스터라 규격으로 볼 수 없다(R-015-9-3).
- **패널 크기**: 106×119px(내용 기준 자동). Figma 이미지 201×264는 항목 5개 기준이라 비교 대상이 아니다.
- **`zIndex`**: 미지정으로도 헤더 위에 떠 미지정 유지.
- **Openstack 아이콘 3종**: `compute.svg`·`storage.svg`·`system-infra.svg`를 Figma 자산 URL에서 내려받아 저장(24×24, `#666666` 단색). `network.svg`는 CMP 것과 path 동일해 재사용.
- **배포영역 `Select`**: `isDisabled`·`placeholder`·`options=[]`·`value={null}`·`customSize={{width:'100%'}}`로 표시 전용. `SelectProps`는 react-select `Props`를 확장하므로 `isDisabled`가 타입에 존재한다(tsc 통과).
- **hidden 탭 함정 재확인**: Chrome MCP 탭이 hidden이라 선택 행의 색 전환이 멈춘 채 측정됐다(`rgb(82,82,82)`). 스크린샷으로 렌더를 강제한 뒤 재측정하면 `rgb(38,142,255)` + `rgb(232,232,232)`. radix exit 애니메이션도 멈춰 `[role=menu]` 존재 여부로 닫힘을 판정하면 오판한다 → 트리거 `aria-expanded`로 판정한다.
- **인증 복원 리로드 미확인**: 자격 증명이 없어 P-7·P-12의 로그인 후 복귀는 확인하지 못했다. `returnTo`에 Openstack 경로가 보존되는 것까지 확인.
