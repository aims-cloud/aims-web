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

## R-13. Phase 2 API 조사 (2026-09-15)

- 원본 `/v3/api-docs` 직접 조회(curl, 369KB) → 태그 `관측 > 자원 탐색기 (…)` 82 path·177 스키마 추출. Swagger MCP `list-api-endpoints`는 107KB 초과로 파일 저장 후 파싱. 상세: [contracts/api-contract.md](./contracts/api-contract.md).
- Figma 495:78070(Section 9) `get_metadata` 1.4MB → 로컬 파싱으로 루트 4개(10:44081·10:46611·10:77078·**10:47347 신규**) 확인, 신규 프레임 스크린샷 8장(10:47348·47480·48372·48768·49172·49404·49606·51487·51885·51943·52004) 대조. 10:47781 hidden.
- 기존 코드: `features/resource-explorer`(컴포넌트 35·fixtures 839줄·types 459줄, 009 확장 포함), `pages/observability/ResourceExplorerPage.tsx`(지역 상태 selectedId·openPanel). 010 alarm: `AlarmHistoryPanel(variant 'full'|'policy', policyId)`·`AlarmPolicyPanel`·`AlarmAckModal`·`PolicyTargetTable`, `HistoryListParams{roleId, deploymentId, …}`(계약 불일치 — DIFF-017). 010이 이미 `resource-explorer/root/roles`를 역할 옵션으로 호출한다.

## R-14. Phase 2 설계 판단 (plan 단계 입력)

| ID | 판단 | 근거 |
|---|---|---|
| D-25 | 트리 = `/tree` 1회 + Tree 내장 검색, `type`→kind/아이콘/파라미터 매핑표 | 실측 13노드, 사용률 미포함(DIFF-002·003) |
| D-26 | 선택 대상 → 요청 파라미터 해석기(`resolveExplorerTarget` 확장): ROLE→roleName, MDC→mdcId, NAMESPACE→nsId, INFRA→infraId, NODE_GROUP→nodeGroupId('@unclassified' 포함), PHYSICAL_HOST→nodeId, FILE_SYSTEM 항목→mountPath, GPU_DEVICE→gpuId, VIRTUAL_MACHINE→nodeId(VM) | api-contract §1 |
| D-27 | 서버 상태는 TanStack Query 캐시 단일 출처(R-07 개정). key = [`resource-explorer`, 화면, 파라미터, 기간]. 늦은 응답은 구 key에만 기록 | 003·021 선례 |
| D-28 | 기간 두 계열 분리: `interval`(요약·Top·요약차트) / `from,to,step`(하위 자원 차트). 새로고침 = 활성 쿼리 재조회, `refetchInterval` 미사용, 자동 갱신 주기는 Q-7 | DIFF-011·014·019·020 |
| D-29 | 알람 탭 = 010 컴포넌트에 `scope` prop(areaId / resourceType+resourceId) 추가. 008은 알람 API를 직접 호출하지 않음. 010 파라미터 갱신 선행 | DIFF-017 |
| D-30 | 010 재사용 시 `AlarmLevelBadge`·`KeyValueTable` 등 중복 컴포넌트는 008 것을 삭제하고 shared/010 것을 사용 | 재사용 우선 |
| D-31 | 상태 스택바(역할·전체 자원 목록) — innogrid 대응 컴포넌트 MCP 확인 후 결정(부재 시 직접 구현, 006 IpUsageIndicator 선례). **결과(2026-09-15, T046)**: 대응 컴포넌트 없음 → `components/StatusStackBar.tsx` 직접 구현(Tailwind 배치만, 색은 상태 토큰) | DIFF-008 |
| D-32 | 로그/트레이스(10:47347 + API F)는 별도 feature로 분리 권고 — 라우트 2개(상세 페이지)·위저드·변경 API 4종 | DIFF-018 |

## R-15. 미확인 (Phase 2)

api-contract §6 A-1~A-8, api-ui-differences Q-1~Q-11. 핵심: A-1(알람 스코프 값 형식)·A-2(nodeId ↔ 트리 resourceId) 실측은 물리 노드 데이터 유입 후에만 가능.

## R-16. Phase 2 plan 결정 (2026-09-15, Clarify 반영)

| ID | 결정 | 근거 / 대안 |
|---|---|---|
| D-33 | 선택 문맥 = 트리 `type`별 판별 유니언 `ExplorerSelection`, 트리 필드만으로 생성(파싱 금지), 결손 시 `unsupported` | 사용자 요구·A-2. 대안(id 파싱) 기각 |
| D-34 | 탭 미지원 시 기본 탭으로 URL replace, `?node&tab` 복원, 미존재 node 안내+루트 | Clarify Q-11 |
| D-35 | 전체 트리 1회 + 내장 검색, lazy·서버 검색 미사용, 중복 id는 방어적 첫 항목 유지 | Clarify(트리 방식) |
| D-36 | 페이지 1-based 변환·sort 필드 매핑을 `resourceExplorerQueries.ts`에 집중, 총건수·합계·Top5는 전용 API만 | 사용자 요구 |
| D-37 | 기간 두 계열 분리(interval vs from/to/step), interval 대상에 DateField 미표시 | 계약·사용자 요구 |
| D-38 | 위젯 상태 7종 + 501 `unsupported`, 003 `useWidgetQuery` shared 승격 | 003 검증 완료, 2 feature 사용 |
| D-39 | 자동 갱신 60초 페이지 타이머 → 현재 selection prefix `invalidateQueries(active)` + range 재계산 | Clarify Q-7, 003 D-18 |
| D-40 | 알람 = 010 scope prop 재사용, 010 파라미터 갱신 선행 | Clarify Q-10 |
| D-41 | 로그/트레이스 = 서비스 목록 조회만, 버튼·링크 미렌더 | Clarify Q-6 |
| D-42 | 로그아웃 캐시 정리는 기존 `authSession.ts` `queryClient.clear()`에 의존(확인) — 추가 구현 없음 | 코드 확인 |
| D-43 | Top-N "재조회 불필요" 설명 미채택 — metric 전환 시 재조회 | 순위 기준 불일치 |


## Phase 3 결정 (2026-09-15 — Figma 미정의 화면 설계)

| ID | Decision | Rationale | Alternatives |
|---|---|---|---|
| D-45 | Figma 미정의 화면은 기존 008 골격(그룹 개요·개별 개요·모니터링·서버 목록) 재사용으로 설계, 새 레이아웃 창작 금지 | 사용자 지시(유사 화면 우선), 간격·타이포·색 일관성 | 화면별 새 디자인(기각: 근거 없음) |
| D-46 | 가상머신 식별자 = 트리 필드 제공 전제 | 사용자 결정, 파싱 금지 원칙 유지 | name 사용 / resourceId 파싱(기각: 추측) |
| D-47 | 상태 도넛 = innogrid DonutChart 1장(합산) | API가 합산만 제공, 목록 페이지 합산 금지 | 도넛 2장(기각: 데이터 없음), 스택바(기각: Figma 도넛 자리) |
| D-48 | 트리 monitoringStatus = treeNodeIcon 상태 점 | innogrid Tree에 노드 텍스트 커스텀 prop 없음(MCP) | 라벨 접미(기각: API 불가) |
| D-49 | 수집 서비스 위저드 = 별도 라우트 + Stepper(010 선례), 편집은 2단계 시작 | Figma 위저드 정의, 편집 화면 미정의 → 동일 골격 | 모달 위저드(기각: Figma 페이지형) |
| D-50 | MonitoringTab 일반화(metrics·fetch·rangeMode) | 8개 화면이 같은 탭, metric 표만 다름 | 화면별 복제(기각: 중복) |
| D-51 | 로그/트레이스 서브탭·상세는 별도 feature 유지 | Clarify Q-6 사용자 결정 B(Figma 미정의 사유 아님) | 008 포함(기각: 범위 확대) |

## 2026-09-16 재검증 결정 (D-52~D-56)

| ID | 결정 | 근거 |
|---|---|---|
| D-52 | "API 없음" 판단은 태그 기준이 아니라 **전체 paths·operationId·description·schema 전수 대조**로 확정한다 | 자원 탐색기 태그만 본 결과 DIFF-037·038 오판정 발생 |
| D-53 | 응답 schema가 비어 보인다는 이유로 미사용 처리하지 않고, 최신 문서에서 재확인한다 | `VmCpuSummaryResponse {}` → `CpuSummaryResponse` 4필드로 확인(DIFF-039) |
| D-54 | 문서상 endpoint 존재 ≠ 동작. description의 "(구현 전 — 501)" 명시, 실제 상태코드, 인증 실패(403)를 각각 구분해 기록한다 | vm GPU 8종은 문서 명시 501, 무인증 실측은 403(A-9) |
| D-55 | 식별자 값 규칙이 확인되지 않은 스코프(알람 `resourceType=gpu`)는 화면을 만들지 않는다 — 잘못된 키로 조회한 0건이 "이상 없음"으로 읽히기 때문 | DESIGN-018 보류 |
| D-56 | 사용자 범위 결정(Clarify Q-6 로그/트레이스 분리)은 "Figma 미정의 → 보류" 조건 폐기의 대상이 아니다. AI가 번복하지 않고 Q-7로 재확인만 요청한다 | DIFF-043 |

## 2026-09-16 Phase 5 결정 (D-57~D-59)

| ID | 결정 | 근거 | 기각안 |
|---|---|---|---|
| D-57 | 가상머신 계열 식별자를 **트리 `id`를 `:`로 분절해 파싱**해서 얻는다 | **사용자 결정** — B-1(백엔드 필드 추가)을 기다리면 Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람 6화면이 무기한 대기한다. 실측으로 `id` 문법을 확보했고(api-contract §12) 일관성이 확인됐다 | ① 필드 대기(기각: 일정 불확실) ② `resourceId` 파싱(기각: `TB:` 접두 + `/` 경로 + `@` 표식이 섞여 `id`보다 불안정, 게다가 서버가 원형을 받지 않음 — §11 실측 404) |
| D-58 | **필드 우선 · 파싱 대체** 구조로 만든다 — 서버가 `nsId` 등을 주면 그 값이 항상 이긴다 | 백엔드가 B-1을 반영하는 순간 코드 변경 없이 계약 기반으로 되돌아간다. 파싱은 제거 대상임을 구조로 표시 | 파싱 전용(기각: 필드가 와도 계약 외 경로를 계속 쓰게 됨) |
| D-59 | 파싱은 **`model/explorerIdentity.ts` 한 곳**에만 두고, 형식이 어긋나면 값을 만들지 않고 기존 `unsupported('missing-identifier')`로 되돌린다 | 계약 외 의존을 한 파일에 격리해야 백엔드가 문법을 바꿨을 때 수정 범위가 한정된다. 접두사 + 세그먼트 수를 함께 검사하면 값에 `:`가 섞여도 **틀린 값을 만드는 대신 안전하게 실패**한다 | 호출부마다 `split(':')`(기각: 변경 지점 분산, constitution V 위반) |

**유지되는 판단**: `resourceId`는 계속 파싱하지 않는다(D-25 계열). 물리 노드 계열은 표본이 없어 `id` 문법을 모르므로 파싱 대상이 아니다.

---

## 2026-09-17 Phase 6 조사·결정 (D-60~D-72) — Swagger 재조사

**조사 방법**: `GET /v3/api-docs` 재수집(392 operation) → path·operationId·tag·description·parameter enum·응답 schema를 코드와 전수 대조.
메모리 `resource-explorer-api-recheck` 규칙에 따라 **과거 "API 없음" 판단을 재사용하지 않고 전부 재검색**했다.

| ID | 결정 | 근거 | 대안과 기각 사유 |
|---|---|---|---|
| D-60 | `vm/*`의 VM 식별 파라미터 개명(`nodeId`→`vmId`)은 **`vmParams()` 1줄 수정**으로 끝낸다 | 파라미터 생성 지점이 단일(`resourceExplorerApi.ts:803`). 선택 모델·query key·호출부는 이미 `vmId` 명칭 | ① 전체 문자열 치환 — **기각**: `nodeId`가 물리 노드 54 operation과 타 feature에서 유효하다. ② 각 fetch 함수 개별 수정 — 불필요(전부 `vmParams` 경유) |
| D-61 | 응답 DTO·mapper·ViewModel은 **건드리지 않는다** | `VmInfoResponse.vmId`·`VmListItemResponse.vmId`·`NodeVmListItemResponse.vmId`·`VmTopResponse.vmId`가 이전 계약에서도 `vmId`였고 코드도 이미 그 이름을 읽는다 | 응답도 함께 개명했다는 가정 — **기각**: 재조사에서 응답 필드 변경 없음을 확인 |
| D-62 | 트리 신규 필드(`nsId·infraId·nodeGroupId·vmId`) 반영 시 **`parseTreeId`를 즉시 삭제하지 않는다** | 신규 필드의 **값 형식이 문서에 없다**(A-12). `vmId`가 `resourceId` 원형이면 필드 우선 전환 즉시 VM 계열 전 화면 404(§13 실증) | 즉시 삭제 — **기각**: 실측 없는 파괴적 전환. 파싱 영구 유지 — 기각: B-1이 충족돼 존재 이유 소멸, A-12 해소 시 삭제(DESIGN-030) |
| D-63 | 노드 CPU trend의 metric 표를 **VM CPU 표와 통합**한다 | DIFF-049 — 두 enum이 `CPU_USED…CPU_STEAL` 9종으로 같아졌다. DIFF-019의 "노드·VM 코드 상이" 전제 소멸 | 표 2벌 유지 — 기각: 같은 값을 두 곳에 두면 다음 변경에서 한쪽만 갱신된다 |
| D-64 | 기간 파라미터를 `TrendPeriod` 판별 유니언으로 만든다(`interval` / `range`) | DIFF-050 — 노드 GPU 2종만 `from/to/step`, 나머지 전부 `interval`. 함수 시그니처가 섞이면 호출부에서 잘못된 조합을 못 막는다 | 전부 `interval`로 통일 — 기각: 노드 GPU는 계약이 `from/to/step`이다. 옵셔널 필드 혼합 — 기각: 잘못된 조합이 타입을 통과한다 |
| D-65 | 카테고리 화면을 **`CategoryScope` 어댑터로 노드·VM 공용화**한다 | DIFF-055 — 신규 6 카테고리의 응답 schema·metric enum이 노드와 동일 타입. 분리하면 11×2벌 중복 | 노드용·VM용 분리 작성 — 기각: CLAUDE.md §5(반복 UI 분리 검토)·§1(불필요한 중복 금지). 완전 통합 — 기각: 예외 3종(정렬 필드·Memory/Network enum·기간 모드)은 타입으로 드러내야 한다 |
| D-66 | VM File system은 **노드 FS 화면을 그대로 재사용**한다(새 컴포넌트 0) | 카드 8·목록 7·마운트 카드 6·정보 4 구성과 schema가 완전 동일 | 별도 작성 — 기각: 동일 화면의 중복 |
| D-67 | Process 상태 코드(R/S/D/Z/T…)를 **한글로 번역하지 않는다** | 계약에 enum·설명이 없다. 매핑을 만들면 추측이다(spec-driven-development "데이터 형식 추측 금지") | 한글 라벨표 작성 — 기각: 근거 없음. 기존 `StatusStackBar` 재사용 — 기각: 4버킷 전용이라 의미가 다르다 |
| D-68 | 콜렉터 미탑재(`--collector.processes`·`systemd`)를 **오류가 아니라 배지 + `-`**로 표시한다 | 계약이 "없으면 null/빈 목록"이라 명시 — 정상 응답이다 | 오류 상태 표시 — 기각: 요청은 성공했다. 0으로 표시 — 기각: 미수집과 값 0은 다르다(DIFF-029 승계) |
| D-69 | `tumblebugUnavailable=true`를 **부분 최신성 경고 배지**로 표시하고 값은 그대로 보여준다 | 계약: "조회가 하나라도 실패해 이전 값이 섞여 있음" — 오류가 아니라 신선도 경고 | 오류 화면 전환 — 기각: 데이터가 있다. 무시 — 기각: 낡은 값을 최신처럼 보여주게 된다 |
| D-70 | 물리 노드 그룹·가상머신 그룹은 **MDC·Tumblebug NodeGroup과 별개 계층**으로 다룬다 | tag 설명이 "역할 하위 물리 노드 그룹 **루트**"·"역할 하위 가상머신 그룹 **루트**"로 명시. MDC는 물리 그룹의 *자식*, Tumblebug NodeGroup은 Infra 하위로 **3단계 아래** | 이름 유사성으로 통합 — **기각**: 사용자 지시("이름이 비슷하다는 이유로 같은 개념으로 취급하지 않는다")이자 계층이 실제로 다르다 |
| D-71 | 그룹 루트 Query Key에 **`physical-root`/`vm-root` 리터럴을 필수**로 넣는다 | 두 그룹이 `roleName`만으로 식별되어 역할 키와 3중 충돌한다 | `roleName`만 사용 — 기각: 물리 KPI 자리에 가상 KPI가 표시될 수 있다(DESIGN-031) |
| D-72 | 물리 그룹 KPI의 `vmCount` 라벨을 **"가상자원"**으로 쓴다(가상머신 아님) | 계약: "호스트 위 **1세부 가상자원** 수" ↔ 가상머신 그룹은 "Tumblebug VM 수". **모수가 다르다** | 둘 다 "가상머신" — 기각: 두 그룹 수치가 어긋난 것처럼 보인다 |

### 실응답 검증의 한계 (이번 회차)

- 저장된 자격증명이 없어(메모리 `swagger-mcp-backend-api`: 비밀번호 미저장) **로그인 세션 실측을 하지 못했다**.
- 무인증 대조 실험: `/vm/cpu/summary`·`/vm/swap/summary`·`/vm/gpu/summary`·존재하지 않는 `/vm/nonexistent-route/summary`·`/root/summary`가
  **전부 `403 len=0`** — §11의 "미매핑=403 / 구현+값오류=404+message" 판정은 인증 후에만 성립한다.
- 따라서 이번 회차 판정은 **문서 기준**이며, `A-11`(실응답 200)·`A-12`(트리 필드 값 형식)·`A-13`(vm GPU 501 여부)로 분리 기록했다.
- **인증 실패·문서 접근 실패를 "API 미지원"으로 해석하지 않았다**(사용자 지시 [2]).

### 기존 결정 중 유지 확인

- D-52~D-56(§J 재검증), D-59(파싱 격리) — 유효.
- D-57·D-58(트리 `id` 파싱) — **축소**(D-62 · DESIGN-030).
- R-16의 자동 갱신 60초·URL 복원(`?node&tab`)·상태 관리(TanStack Query) — 변경 없음. 신규 화면도 같은 규약을 따른다.
