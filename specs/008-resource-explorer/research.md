# Research: 자원 탐색기 UI

**Date**: 2026-09-01 | **Spec**: [spec.md](./spec.md)

사전 디자인 분석(2026-09-01)·Figma 분할 조사·기존 코드·innogrid-ui MCP·설치본(@innogrid/ui@0.0.54) 교차 검증 결과와 설계 결정. Technical Context의 NEEDS CLARIFICATION 없음(스펙 clarify 4건 + spec 기본값 3건 기해소).

## R-00. Figma 조사 이력 — 인벤토리 전 노드 확인 완료

루트 `10:44081`(10276×6665)은 get_design_context·get_metadata 모두 336KB 초과 → **분할 조사**로 13화면+모달 전부 확인:

| 방법 | 노드 |
|---|---|
| get_design_context (텍스트·구조 확정) | 주석 라벨 5종(10:46601~46609), 콘텐츠 골격 10:44098, 모달 10:46565, 트리 패널 10:44119, 카드 10:44171, 탭 10:44162, 헤더 10:44160·10:44177·10:44191, Top5 필터 10:44178, 목록 필터 10:44193, 테이블 헤더 10:44201, 데이터 행 10:44212 |
| get_screenshot (화면 전체 시각 확인) | 10:44082, 10:44565, 10:46097, 10:46335, 10:44313, 10:44796, 10:44963, 10:45975, 10:45214, 10:45849, 10:45444, 10:45695 |
| get_metadata (전체 구조·hidden 판별) | 루트 1회 — 전 화면 서브트리 추출(로컬 파일 분석) |

spec의 화면 인벤토리 13행 전부 위 표에 포함 — 미조사 노드 없음. hidden 확인: 탭_large_세트·트리 위 버튼 쌍·구버전 272px 트리·정책 화면 캘린더·관리자 화면 상태 차트 세트(→ FR-028 빈 카드 근거).

## R-01. 구조 — `features/resource-explorer` 신설

**Decision**: `src/features/resource-explorer/`(types/model/components) + `src/pages/ResourceExplorerPage.tsx`. 라우트는 menuTree 리프 `/observability/resource-explorer` 기존재 → router.tsx `pageElements`/`pageHandles`에 1건씩 추가(breadcrumb `['CMP','관측','자원 탐색기']`). 상세 라우트 없음 — 트리 선택은 URL 미반영(spec Clarifications).

**Rationale**: 003~007과 동일한 feature 구조. 단일 페이지 안에서 선택 상태로 화면을 전환하므로 라우트는 1개다.

## R-02. 자원 트리 — innogrid-ui `Tree` 채택 (직접 구현 불필요)

**Decision**: `Tree` + `createTreeAdapter`(parentId 평면 배열 방식) 사용.

- `title="자원"` (TRE-LAYOUT-TITLE), 검색 내장 `config.searchable`(기본) + `searchPlaceholder` (TRE-LAYOUT-SEARCH) → 트리 검색 FR-006을 컴포넌트 내장 기능으로 충족
- `selectedId`/`onChangeSelect` 제어 + `config.selectMode: 'all'` — 부모(역할·그룹·카테고리)도 선택 대상 (TRE-INTERACTION-SELECT)
- `config.autoCollapseOthers: false` — Figma(10:44119)는 노드/가상머신 형제가 동시에 펼쳐져 있음 (TRE-INTERACTION-EXPAND.02)
- `config.defaultExpandDepth`로 초기 전체 펼침(Figma 초기 상태 전 계층 노출)
- `treeNodeIcon`으로 유형별 아이콘 렌더 (TRE-LAYOUT-ICON — `TreeNodeIconProps{node,isExpanded,hasChildren}`), 아이콘은 원본 asset(R-10)
- 설치본 검증: `dist/exports/tree.d.ts`에 `Tree`·`createTreeAdapter`·`FlatNode`·`TreeConfig`·`TreeNodeIconProps` export ✔, `TreeConfig`에 searchable/showDescendantsOnSearch/defaultExpandDepth/selectMode/autoCollapseOthers/expandOnHover/nodeHeight ✔

**Alternatives**: 직접 트리 구현 — 대응 컴포넌트가 존재하므로 design-system rule상 금지. 기각.

**이월(R-12a)**: Tree 내장 시각(검색창 위치·노드 행 높이 30px·선택 강조)이 Figma 트리 패널과 어느 정도 일치하는지 실행 대조. 어긋나는 세부는 컴포넌트 내장 표현을 우선한다(constitution I — 컴포넌트 외형 재정의 금지).

## R-03. 시계열 차트 — `@innogrid/ui/charts` LineChart (003 기검증)

**Decision**: 모니터링 요약(노드 개요 6종)·모니터링 탭(9종) 차트는 `LineChart` + `CHART_COLORS` 사용 — GPU 대시보드 `TopRankChart.tsx`에서 실사용 검증 완료(customTooltip 포함). y축 0~100(%) 지표는 `valueDomain=[0,100]`.

**Alternatives**: echarts 직접 래퍼(ScatterChart 선례)는 LineChart 부재 시의 예외였음 — LineChart가 존재하므로 불필요.

## R-04. 목록 필터·검색 — 페이지(부모) 사전 필터링 (005 R-11b 확정 승계)

**Decision**: 노드 목록(상태+컬럼 검색), 알람 발생 이력(레벨+컬럼 검색), 정책(컬럼 검색)은 tanstack `globalFilterFn`이 아니라 **데이터 사전 필터링 + `emptyMessage` 분기**로 구현. 알람 데이터는 노드 fixture 참조로 컨텍스트 필터(spec Clarifications).

## R-05. 신규 innogrid-ui 사용 요소 — MCP·설치본 검증 완료

| Figma 요소 | innogrid-ui | MCP 근거 | 설치본(0.0.54) |
|---|---|---|---|
| 자원 트리 패널(10:44119) | **Tree** + createTreeAdapter | props 36건 + 예제 23건 | exports/tree.d.ts ✔ |
| 자동 갱신 토글(10:45975) | **Switch** | checked/onCheckedChange/disabled | Switch.d.ts ✔ (className 불가) |
| 날짜 범위(10:46097 date, 10:45975 datetime) | **DateField** | `isRange` 예제, `type="datetime"`, RangeOnChange | types.d.ts RangeFieldProps ✔ |
| 차트 카드 ⋮ 메뉴(10:45975) | **DropdownMenu** | children 트리거 + menus, onSelect, testid 계약 | exports/overlay.d.ts ✔ |
| 검색창 | **SearchInput** | 기사용(005~007 툴바) | ✔ |
| 개요/알람·개요/모니터링 탭(탭_small) | **Tabs** | 005~007 검증(labels+components) | ✔ |
| 상태 필터·검색 컬럼 Select | **Select**(label prop) | 005~007 검증 | ✔ |
| 상태 칩(Running/심각/정상 등) | **Badge** | 005~007 검증 — important=초록·error=빨강·warning=노랑·normal=파랑·neutral=회색 | ✔ |
| 테이블·정렬·페이지네이션 | **Table**(+Pagination 내장 세트) | 005~007 검증 | ✔ |
| 정책 테이블 체크박스 | HeaderCheckbox/CellCheckbox + useMultiSelect | 006~007 검증 | ✔ |
| 새로고침·아이콘 버튼 | **IconButton** | 005~007 검증(refresh), 003(list/graph) | ✔ |
| 모달(알람 정책 대상 자원) | **Modal**(size, subButton) | 005~007 검증 | ✔ |

## R-06. 직접 구현 허용 대상 (대응 컴포넌트 부재 확인 완료 — 46종 목록 대조)

1. **지표/상태 카드**(자원 탐색기_카드, 401·298px 계열) — 카드 컴포넌트 부재(003 R-005 기확인). div + Tailwind.
2. **pill형 탭(탭_xsmall)** — Top5 지표 전환·알람 서브탭. Tabs(하단 보더형)·SelectButton(드롭다운 버튼)·RadioGroupButton(라디오형) 모두 형태 불일치, 대응 부재. button + Tailwind(활성 bg-gray-600 흰 글자 / 비활성 보더) — TypeChip(003) pill 선례.
3. **섹션 컨테이너**(컨텐츠_헤더_small/large + 본문 박스) — 부재. ContentCard(shared)와 유사하나 Figma 표현(gray-10 헤더 바)이 달라 별도 구현, 반복 사용되므로 feature 내 공용 컴포넌트로.
4. **Top 5 리스트 행**(이름+칩+%+보조지표, "미수집" 행) — 부재. 003 TopRankList와 표현이 다름(도메인·레이아웃) → feature 내 구현.
5. **테이블 게이지 셀**(테이블_게이지: 우측 % + 하단 4px 바, "14 / 254" 병기) — 006 IpUsageIndicator와 유사하나 소속(features/subnet)·표현이 다르고 feature 간 import 금지 → feature 내 별도 구현. 성급한 공통화 금지(사용자 지시·architecture rule).
6. **상태 요약 카드**(수집 상태·ECC 등 4종, ⓘ 아이콘·강조 배경) — 부재. div + Tailwind (ⓘ는 TooltipIcon 후보였으나 hover 내용 미정의 — 시각만, asset).
7. **알람 레벨/상태 칩** — Badge 사용 래퍼(직접 구현 아님): level→라벨·color 매핑 공유(007 IpStatusBadge 선례).
8. **Key-Value 표** — shared/KeyValueTable 재사용(005 승격, 2열 쌍 구조 동일).

## R-07. 상태 관리 — 지역 상태만, Zustand·TanStack Query 미사용

**Decision**: 트리 선택(selectedId)·펼침(비제어 defaultExpandDepth)은 `ResourceExplorerPage`의 `useState`로 관리하고 하위에 props로 전달. 탭·필터·검색·모달 열림은 각 화면 컴포넌트의 지역 상태. 여러 페이지가 공유하는 상태가 없으므로 Zustand 부적합, API가 없으므로 TanStack Query 무의미(사용자 지시 12).

## R-08. 미정의 영역의 빈 상태 — shared `EmptyTabContent` 재사용

**Decision**: FR-024(노드 4개 탭)·FR-029(미정의 트리 노드)·FR-028(빈 차트 카드)의 "준비 중" 표시는 기존 `shared/components/EmptyTabContent`(006 승격) 문구 재사용 검토 — 표현이 안 맞으면 단순 안내 문구 div. 새 공통 컴포넌트를 만들지 않는다.

## R-09. 라우트·메뉴

**Decision**: menuTree 리프 기존재(`menuTree.ts:64`) — `pageElements['/observability/resource-explorer']` + `pageHandles`(breadcrumb ['CMP','관측','자원 탐색기'], title '자원 탐색기') 각 1줄 추가. 스크린샷의 breadcrumb "CMP > 관측 > 자원 탐색기"와 일치.

## R-10. Figma asset 정책 — 원본 다운로드·커밋 (임시 URL 잔존 금지)

**Decision**: 이 화면은 아이콘 asset이 많다 — 전부 `download_assets`로 원본 SVG를 받아 `src/features/resource-explorer/assets/`에 커밋하고 임시 URL(`figma.com/api/mcp/asset/...`)은 코드에 남기지 않는다.

- 트리 유형별 아이콘(10:44119 내 트리구조_아이콘 세트): 전체 자원·역할·노드 그룹·node·CPU·File system·Memory·Network·GPU·GPU 항목·가상머신·vm·Disk·Disk I/O·Process·Process status·Swap·System (약 17종)
- 트리 타이틀 아이콘(20x20), 상태/지표 카드 아이콘(노드 수·Running·Stop·Error·주요 지표 6종·상태 요약 ⓘ 등)
- 상태 점(Running 초록 등)은 색상 div로 렌더 가능하면 asset 불필요 — 구현 시 판단
- Tree 펼침 화살표·검색 아이콘·정렬 아이콘은 컴포넌트 내장 — 다운로드 불필요

## R-11. Figma → innogrid-ui 매핑표 (User Story 연결)

| US | Figma node | 구성 요소 → 컴포넌트 |
|---|---|---|
| US1 | 10:44119 (전 화면 공통) | 트리 패널 → **Tree**(검색 내장) / 우측 헤더 → 직접(div, R-06-3) |
| US2 | 10:44082·10:44565 | 카드 → 직접(R-06-1) / Top5 pill 탭 → 직접(R-06-2) / Top5 리스트 → 직접(R-06-4) / 목록 필터 → **Select**+**SearchInput** / 테이블 → **Table**(게이지 셀 R-06-5, 상태 칩 Badge, 이름 링크 data-skip-row-click 불필요 — 행 클릭 없음) / 페이지네이션 → Table 세트 |
| US3 | 10:44796 | 탭 → **Tabs** / 지표 카드 → 직접 / 그래프 → **LineChart** / 노드 정보 → **KeyValueTable**(shared) |
| US4 | 10:44963·10:45214·10:45849·10:45444·10:45695 | 카드·상태 요약 → 직접 / 목록 → **Table** / 정보 → **KeyValueTable** / 수집 상태 칩 → **Badge** |
| US5 | 10:45975 | 기간 → **Select**+**DateField**(isRange, type datetime) / 자동 갱신 → **Switch** / 새로고침 → **IconButton** / 차트 → **LineChart** / ⋮ 메뉴 → **DropdownMenu** |
| US6 | 10:46097 | 서브탭 pill → 직접 / 필터 → **Select**+**DateField**(isRange, date)+**SearchInput** / 레벨 칩 → **Badge**(error/warning/important) / 확인 버튼 → **Button**(secondary) / 테이블 → **Table** |
| US7 | 10:46335·10:46565 | 버튼 4종 → **Button** / 체크박스 → HeaderCheckbox/CellCheckbox+useMultiSelect / 모달 → **Modal** + **Select**+**SearchInput**+**Table** |
| US8 | 10:44313 | 카드 8종 → 직접 / 빈 차트 카드 → 섹션 컨테이너+빈 상태(R-08) / 배포영역 목록 → US2 목록 컴포넌트 재사용 |

## R-12. 구현 단계 이월 확인 항목 — 구현에서 전부 확정 (2026-09-01)

| ID | 항목 | 확인 결과 |
|---|---|---|
| R-12a | Tree 내장 시각 | 전반 일치(타이틀·검색창·들여쓰기·유형 아이콘·행 높이 30px). **내장 동작 차이 2건 수용**(constitution I — 스타일 재정의 금지): ① 선택 하이라이트(파란 텍스트)는 잎 노드에만 적용(`_noChildren_` CSS 한정) — 부모 노드(그룹·node 01 등) 선택은 시각 무변화이나 우측 헤더 전환으로 선택이 인지됨. ② 라벨 클릭이 펼침/접힘 토글을 동반. 화살표 클릭은 선택을 바꾸지 않아 FR-007 충족. /data·/ 트리 아이콘은 원본 미확보로 File system 카테고리 아이콘 재사용(fixtures.ts 주석) |
| R-12b | 알람 레벨 칩 색 | **확정** — 심각=error(빨강)·주의=warning(노랑)·정보=important(초록), 렌더가 Figma 10:46097과 일치 |
| R-12c | Tabs(small) 시각 | 컨텐츠 헤더 아래 배치(개요/알람·개요/모니터링·노드 5탭) 렌더 확인 — 활성 하단 보더·간격 Figma와 일치 |
| R-12d | DateField 시각 | placeholder "YYYY-MM-DD hh:mm ~ YYYY-MM-DD hh:mm"(datetime range)·"YYYY-MM-DD ~ YYYY-MM-DD"(date range) 자동 렌더 — Figma 캘린더 필드와 일치 |
| R-12e | 게이지 색 | #06F = 기존 `--color-status-positive` 토큰 사용 — Figma 값과 동일 |

**구현 중 발견한 설치본 제약**: Table에 `pagination`/`setPagination`을 주지 않으면 내부 `getCanNextPage`가 `getState().pagination` 파괴 할당에서 크래시한다. 페이지네이션 없는 테이블(대상 자원 모달, Figma 10:46565)은 **`usePagination={false}`를 명시**해야 한다 — PolicyTargetModal에서 실행 검증 완료.

**카드 아이콘 asset 확보 방식 기록**: download_assets는 인스턴스 변형까지 svgAssets에 포함해 순서 매핑이 불확실 — 카드 그룹 export.png 육안 판별 + SVG path 개형 대조로 배정하고 실행 렌더로 확정했다(CPU 4종·FS 5종·GPU 4종·상태 요약 4종·역할 5종·공용 utilization/network/pie). 노드 정보 우측 장식(빨강 아이콘·IaaS 배지, 10:44796)은 원본 미확보로 보류 — 시각 요소이며 의미 미정의(spec Assumptions).
