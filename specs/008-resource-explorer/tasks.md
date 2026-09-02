# Tasks: 자원 탐색기 UI

**Input**: Design documents from `/specs/008-resource-explorer/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 자동화 테스트 미요청 — 각 스토리의 검증은 quickstart.md 수동 절차(브라우저 vs Figma 대조)로 수행한다.

**Organization**: User Story별 페이즈. 공유 기반(타입·fixture 골격·공통 컴포넌트·페이지 골격)은 Foundational에 격리.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

- Feature: `src/features/resource-explorer/`
- Page: `src/pages/ResourceExplorerPage.tsx`
- 문서 근거: research.md R-01~R-12, contracts/ui-contract.md, data-model.md

---

## Phase 1: Setup

**Purpose**: asset 확보와 feature 골격

- [X] T001 Figma `download_assets`로 트리 유형별 아이콘(전체 자원·역할·노드 그룹·node·CPU·File system·Memory·Network·GPU·GPU 항목·가상머신·vm·Disk·Disk I/O·Process·Process status·Swap·System)과 트리 타이틀·카드·상태 요약 아이콘 원본 SVG를 `src/features/resource-explorer/assets/`에 저장 (근거 노드: 10:44119 트리, 10:44171 카드, 10:45444 상태 요약 — R-10. 임시 URL 사용 금지, 다운로드 불가 항목은 구현 노트에 기록하고 해당 아이콘만 보류)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 모든 스토리가 공유하는 타입·fixture·공통 컴포넌트·페이지 골격·라우트

**⚠️ CRITICAL**: 이 페이즈 완료 전에 스토리 작업 시작 금지

- [X] T002 표시용 ViewModel 전체 타입 정의 in `src/features/resource-explorer/types/explorer.ts` (data-model.md 전 항목 — ExplorerNodeKind/NodeStatus/AlarmLevel/HealthLevel/TopMetricKey 유니언 포함, any 금지)
- [X] T003 트리·노드 fixture 작성 in `src/features/resource-explorer/model/fixtures.ts` — ExplorerTreeItem 계층(역할 2·노드/가상머신 그룹·node 8건 내외·vm 1·메트릭 카테고리·GPU 01/02·/data·/, defined 플래그로 FR-029 대상 표시) + NodeSummaryViewModel(running/stop/error 혼합, fileSystem 지표는 2건만 non-null — spec Q4 미수집 재현). 트리 resource 노드와 NodeSummary id 일치(FR-030 정합)
- [X] T004 선택 대상 해석 모델 in `src/features/resource-explorer/model/explorerTree.ts` — `resolveExplorerTarget(selectedId)`: kind·defined·헤더 title·조상 경로(ContextPath, FR-008) 반환
- [X] T005 [P] 우측 컨텍스트 헤더 in `src/features/resource-explorer/components/ContextHeader.tsx` (title + path — 10:44160)
- [X] T006 [P] 섹션 컨테이너 in `src/features/resource-explorer/components/SectionCard.tsx` (컨텐츠_헤더 small/large + headerRight 슬롯 — R-06-3, 10:44177·10:44191)
- [X] T007 [P] pill 탭 in `src/features/resource-explorer/components/PillTabs.tsx` (활성 bg-gray-600 흰 글자·비활성 보더 — R-06-2, 10:44180~44182)
- [X] T008 [P] 지표/상태 카드 in `src/features/resource-explorer/components/MetricCard.tsx` (아이콘+라벨 상단, 값 우하단, caption·alert 강조 — R-06-1, 10:44171·10:45444)
- [X] T009 [P] 테이블 게이지 셀 in `src/features/resource-explorer/components/GaugeCell.tsx` ("n / m" + % + 4px 바 #06F — R-06-5, 10:44212)
- [X] T010 [P] 상태·레벨 Badge 래퍼 in `src/features/resource-explorer/components/NodeStatusBadge.tsx`·`AlarmLevelBadge.tsx` (running=important·stop=neutral·error=error / critical=error·warning=warning·info=important — R-06-7·R-12b)
- [X] T011 페이지 골격 in `src/pages/ResourceExplorerPage.tsx` — selectedId useState(초기값 노드 그룹 id — spec Q3), 좌측 자리 + ContextHeader + 준비 중 빈 상태(shared/EmptyTabContent 재사용 검토 — R-08)
- [X] T012 라우트 등록 in `src/app/router.tsx` — pageElements·pageHandles `/observability/resource-explorer` 각 1줄 (breadcrumb ['CMP','관측','자원 탐색기'] — R-09)

**Checkpoint**: `/observability/resource-explorer` 진입 시 골격 렌더·LNB 활성·breadcrumb 표시

---

## Phase 3: User Story 1 - 자원 트리 탐색과 컨텍스트 전환 (Priority: P1) 🎯 MVP

**Goal**: 트리 렌더·검색·펼침/접힘·선택 → 우측 헤더/빈 상태 전환 (10:44119)

**Independent Test**: quickstart A — 트리 fixture만으로 선택·전환·검색·미정의 노드 빈 상태 검증

- [X] T013 [US1] 트리 패널 in `src/features/resource-explorer/components/ExplorerTreePanel.tsx` — innogrid-ui `Tree`+`createTreeAdapter`(parentId 방식, useMemo), `selectMode:'all'`·`autoCollapseOthers:false`·`defaultExpandDepth`(전 계층 노출)·`title:"자원"`·`searchPlaceholder`, `treeNodeIcon`으로 iconKey→assets 매핑 (R-02)
- [X] T014 [US1] 페이지에 트리 연결 in `src/pages/ResourceExplorerPage.tsx` — selectedId/onSelect 배선, `resolveExplorerTarget` kind·defined에 따라 헤더+빈 상태 전환(FR-029: 가상머신 계열·Memory·Network·전체 자원·미구현 kind는 빈 상태)
- [X] T015 [US1] quickstart A 실행 검증 — dev server에서 트리 시각을 Figma 10:44119와 대조(R-12a 판정 기록), 펼침/접힘·검색·선택 강조·헤더 경로 확인 후 결과를 `specs/008-resource-explorer/research.md` R-12에 기록

**Checkpoint**: 트리 탐색 MVP — 모든 노드 선택이 오류 없이 헤더/빈 상태로 전환

---

## Phase 4: User Story 2 - 노드 그룹 개요 조회 (Priority: P1)

**Goal**: 상태 카드 4종 + Top 5(미수집 포함) + 노드 목록(필터·검색·정렬·링크·페이지네이션) (10:44082·10:44565)

**Independent Test**: quickstart B — 노드 fixture 집계·Top5 탭 전환·목록 AND 필터·이름 링크→트리 선택

- [X] T016 [P] [US2] 노드 목록 검색 술어 in `src/features/resource-explorer/model/listFilters.ts` — `matchesNodeSearch(node, keyword, column)`(NodeSearchColumn) + 상태 필터 AND 결합 규칙 (R-04, react-refresh 제약으로 model 파일)
- [X] T017 [US2] Top 5 in `src/features/resource-explorer/components/NodeTopFive.tsx` — PillTabs(지표 3종)+우측 드롭다운(표시만, Assumptions)+리스트 행(이름·NodeStatusBadge·%·보조지표)+non-null 상위 5·부족분 "미수집" 행 (FR-011, 10:44189·10:44565)
- [X] T018 [US2] 노드 목록 섹션 in `src/features/resource-explorer/components/NodeListSection.tsx` — SectionCard(title prop) + 상태 Select(라벨 "상태", 160px)+검색 컬럼 Select(120px)+SearchInput(240px) + Table 7컬럼(이름 파란 링크→onSelectNode·별칭 "-"·NodeStatusBadge·IP·GaugeCell 3종)+정렬+페이지네이션, 사전 필터링+emptyMessage 분기 (FR-012~014, 10:44193~44312)
- [X] T019 [US2] 노드 그룹 개요 조합 in `src/features/resource-explorer/components/NodeGroupOverview.tsx` — MetricCard 4종(fixture 집계 — FR-010)+NodeTopFive+NodeListSection, Tabs [개요·알람](알람 탭은 US6 전까지 빈 상태)로 구성하고 `src/pages/ResourceExplorerPage.tsx`에 resource-group(노드) 연결
- [X] T020 [US2] quickstart B 실행 검증 — Figma 10:44082(기본)·10:44565(File system 탭 미수집) 대조, 링크→트리 선택 전환·필터 0건 문구 확인

**Checkpoint**: US1+US2 = 핵심 탐색 흐름 완성

---

## Phase 5: User Story 3 - 개별 노드 개요 조회 (Priority: P2)

**Goal**: 주요 지표 카드 6종 + 모니터링 요약 그래프 6종 + 노드 정보 (10:44796)

**Independent Test**: quickstart C — node 01 선택 시 카드·그래프·KeyValue·5탭(4탭 빈 상태) 확인

- [X] T021 [P] [US3] NodeDetail fixture 추가 in `src/features/resource-explorer/model/fixtures.ts` — defined resource 노드별 NodeDetailViewModel(지표 11값·summarySeries 6종·info 9필드·lastUpdatedAt)
- [X] T022 [US3] 노드 개요 in `src/features/resource-explorer/components/NodeOverview.tsx` — Tabs 5종(개요 외 4탭 EmptyTabContent — FR-024), "주요 지표"+최근 업데이트, MetricCard 6종(caption Free/Total·수신/송신), SectionCard "모니터링 요약"(우측 드롭다운 표시만)+LineChart 6종 2열(`@innogrid/ui/charts`, %는 valueDomain [0,100] — R-03), SectionCard "노드 정보"+shared KeyValueTable 9필드+우측 장식 아이콘(시각만 — Assumptions). `src/pages/ResourceExplorerPage.tsx`에 resource(node) 연결
- [X] T023 [US3] quickstart C 실행 검증 — Figma 10:44796 대조

**Checkpoint**: 노드 드릴다운 완성

---

## Phase 6: User Story 4 - 메트릭 카테고리·개별 항목 개요 (Priority: P2)

**Goal**: CPU/File system//data/GPU/GPU 01 개요 5화면 (10:44963·10:45214·10:45849·10:45444·10:45695)

**Independent Test**: quickstart D — 트리에서 각 대상 선택 시 카드·목록·정보·상태 요약 확인

- [X] T024 [P] [US4] 카테고리 fixture 추가 in `src/features/resource-explorer/model/fixtures.ts` — CpuItem·FileSystemItem(+id, /data는 트리 metric-item id와 일치)·FileSystemDetail·GpuOverview(health partial)·GpuItem·GpuDetail(health critical)·health normal 사례 1건 이상 (FR-019 3단계)
- [X] T025 [P] [US4] 상태 요약 in `src/features/resource-explorer/components/GpuHealthSummary.tsx` — level별 문구 색(normal 초록/partial 노랑/critical 빨강)+상태 카드 4종(alert 강조 배경, ⓘ 시각) (10:45444·10:45695)
- [X] T026 [US4] CPU 개요 in `src/features/resource-explorer/components/CpuOverview.tsx` — Tabs [개요·모니터링](모니터링은 US5 전까지 빈 상태), MetricCard 4종+SectionCard "CPU 목록"+Table 9컬럼+페이지네이션 (10:44963)
- [X] T027 [P] [US4] File system 개요·상세 in `src/features/resource-explorer/components/FileSystemOverview.tsx`·`FileSystemDetail.tsx` — 각각 Tabs [개요·모니터링] 구조 포함(모니터링은 빈 상태 — analyze U1), 카드 8종("/data" 병기)+목록 7컬럼(마운트 경로 링크→onSelectItem, FR-020) / 카드 6종(Growth "+45 GB")+"File system 정보" KeyValueTable(수집 상태 "정상" 칩) (10:45214·10:45849)
- [X] T028 [P] [US4] GPU 개요·상세 in `src/features/resource-explorer/components/GpuOverview.tsx`·`GpuDetail.tsx` — 각각 Tabs [개요·모니터링] 구조 포함(모니터링은 빈 상태 — analyze U1), 카드 4종+GpuHealthSummary+목록 8컬럼 / 카드 6종+GpuHealthSummary+"GPU 정보" KeyValueTable 10필드(제목 오기 교정 — Assumptions) (10:45444·10:45695)
- [X] T029 [US4] 페이지 연결·검증 — `src/pages/ResourceExplorerPage.tsx` metric-category/metric-item(defined) 분기 연결(CPU·File system·GPU·/data·GPU 01/02), quickstart D 실행 후 대조 결과 기록

**Checkpoint**: 5단계 계층 전 화면 도달 가능

---

## Phase 7: User Story 5 - 모니터링 탭 시계열 차트 (Priority: P2)

**Goal**: 기간 필터+자동 갱신 토글+차트 9종 그리드+카드 ⋮ 메뉴 (10:45975)

**Independent Test**: quickstart E — CPU > 모니터링 탭에서 차트·메뉴 확인

- [X] T030 [P] [US5] CPU 모니터링 시리즈 fixture 추가 in `src/features/resource-explorer/model/fixtures.ts` — MetricSeries 9종(CPU Used·Idle·User·System·I/O Wait·Nice·IRQ·Soft IRQ·Steal)
- [X] T031 [US5] 모니터링 탭 in `src/features/resource-explorer/components/MonitoringTab.tsx` — 기간 Select+DateField(`isRange`+`type:'datetime'`, 표시만 — FR-026 준용)+Switch(자동 갱신 — 조작 가능·동작 없음, FR-021)+IconButton(refresh)+LineChart 3열 그리드+카드별 DropdownMenu(트리거 ⋮, menus "이 메트릭으로 알람 정책 생성"·"차트 확대 보기", onSelect 무동작 — FR-022·025)
- [X] T032 [US5] CpuOverview 모니터링 탭 연결 in `src/features/resource-explorer/components/CpuOverview.tsx` — CPU만 콘텐츠 제공, 기타 대상(File system//data/GPU/GPU 01)의 모니터링 탭은 시리즈 미정의로 빈 상태 유지(Figma 미정의 — 구현 노트 기록). quickstart E 실행 검증(Switch 토글·메뉴 열림/닫힘·데이터 불변)

**Checkpoint**: 모니터링 보조 기능 완성

---

## Phase 8: User Story 6 - 알람 발생 이력 조회 (Priority: P2)

**Goal**: 알람 탭 > 발생 이력 서브탭 — 필터+8컬럼 테이블+확인 버튼 표시 (10:46097)

**Independent Test**: quickstart F — 노드 그룹 알람 탭에서 레벨 칩·필터·컨텍스트 스코프 확인

- [X] T033 [P] [US6] 알람 이력 fixture·술어 추가 — `src/features/resource-explorer/model/fixtures.ts`에 AlarmHistory(레벨 3종 혼합, nodeId는 노드 fixture 참조 — 계약 불변 조건 2)·`model/listFilters.ts`에 `matchesAlarmHistorySearch`
- [X] T034 [US6] 발생 이력 탭 in `src/features/resource-explorer/components/AlarmHistoryTab.tsx` — PillTabs 서브탭 [발생 이력·정책] + 필터 행(레벨 Select·기간 Select 표시만·DateField isRange date 표시만·검색 컬럼 Select+SearchInput·우측 아이콘 2개 시각만 — FR-026)+Table 8컬럼(AlarmLevelBadge·대상 자원/정책명/전송 이력 링크 시각만·확인 Button "미확인"/"확인 완료" no-op — FR-023)+페이지네이션, 레벨+검색 사전 필터링
- [X] T035 [US6] NodeGroupOverview 알람 탭 연결 in `src/features/resource-explorer/components/NodeGroupOverview.tsx` — 그룹 소속 노드 알람만 주입(컨텍스트 종속 — Clarifications), quickstart F 실행 검증(R-12b 칩 색 판정 기록)

**Checkpoint**: 알람 조회 완성

---

## Phase 9: User Story 7 - 알람 정책 목록·대상 자원 모달 (Priority: P3)

**Goal**: 정책 서브탭(버튼·체크·테이블) + 대상 자원 모달 (10:46335·10:46565)

**Independent Test**: quickstart G — 체크 선택·버튼 표시·모달 열림/닫힘·행 수 정합

- [X] T036 [P] [US7] 정책 fixture 추가 in `src/features/resource-explorer/model/fixtures.ts` — AlarmPolicy(+targets 배열, 대상 자원 수=targets.length 정합)·`model/listFilters.ts`에 `matchesAlarmPolicySearch`
- [X] T037 [P] [US7] 대상 자원 모달 in `src/features/resource-explorer/components/PolicyTargetModal.tsx` — Modal(size 720)+Select 120+SearchInput 240+Table 3컬럼(이름·별칭·ID)+취소(subButton)·확인·X 전부 닫기만 (US7-3, 10:46565)
- [X] T038 [US7] 정책 탭 in `src/features/resource-explorer/components/AlarmPolicyTab.tsx` — Button 4종(생성 primary·편집·복제·삭제 — 표시만, FR-027)+검색+IconButton(refresh)+Table(HeaderCheckbox/CellCheckbox+useMultiSelect·정책명 링크 시각만·대상 자원 수 링크→PolicyTargetModal — spec Q1)+페이지네이션. AlarmHistoryTab 서브탭에 연결, quickstart G 실행 검증

**Checkpoint**: 알람 정책 UI 완성

---

## Phase 10: User Story 8 - 역할 요약 조회 (Priority: P3)

**Goal**: 역할 선택 시 카드 8종+빈 차트 카드 2+배포영역 목록 (10:44313)

**Independent Test**: quickstart H — 역할 클릭 시 헤더(탭 없음)·카드·목록 확인

- [X] T039 [P] [US8] RoleSummary fixture 추가 in `src/features/resource-explorer/model/fixtures.ts` — 역할별 집계 8종(노드 수치는 노드 fixture와 모순 없게)
- [X] T040 [US8] 역할 개요 in `src/features/resource-explorer/components/RoleOverview.tsx` — MetricCard 8종(Pending 보라 점)+SectionCard "노드 상태"·"가상머신 상태" 빈 카드 2종(FR-028)+NodeListSection(title "배포영역" 재사용). `src/pages/ResourceExplorerPage.tsx` role 연결, quickstart H 실행 검증

**Checkpoint**: 전 User Story 완성

---

## Phase 11: Polish & Cross-Cutting

- [X] T041 `npm run lint`·`npm run build` 통과 확인 (repo 루트에서 실행 — 실패 시 수정 후 재실행)
- [X] T042 잔존물 검사 — `grep -r "figma.com/api/mcp" src/` 0건(R-10·계약 불변 조건 4), 전 화면 순회 후 브라우저 콘솔 오류·경고 0건, 성공 메시지류 부재(SC-004)
- [X] T043 quickstart.md A~I 전체 재검증 + R-12a~e 판정을 `specs/008-resource-explorer/research.md`에 기록, spec FR 대비 미충족 항목 없음 확인

---

## Dependencies & Execution Order

- **Phase 1 → 2**: T001(asset)은 T013 treeNodeIcon·T008 카드 아이콘의 전제. T002(types) → T003(fixtures) → T004(explorerTree) 순차, T005~T010은 T002 이후 병렬, T011~T012는 T004 이후
- **US1(P3단계)**: Foundational 완료 후 시작 — 이후 모든 스토리의 화면 진입 경로
- **US2(P4)**: US1 완료 후(트리 선택 전환 필요). US3~US8도 동일하게 US1 의존
- **US3~US5**: US1 이후 서로 독립 — 병렬 가능. 단 US5(T032)는 US4의 CpuOverview(T026) 필요
- **US6 → US7**: US7 서브탭 연결(T038)이 US6의 AlarmHistoryTab(T034) 서브탭 구조에 의존
- **US8**: US2의 NodeListSection(T018) 재사용 — US2 이후
- **Polish**: 전 스토리 완료 후

### Parallel Opportunities

- Foundational: T005·T006·T007·T008·T009·T010 (서로 다른 파일)
- US4: T024·T025 → 이후 T027·T028 병렬
- fixture 추가 태스크(T021·T024·T030·T033·T036·T039)는 같은 파일(fixtures.ts)이므로 **스토리 간 병렬 금지** — 순차 수행

## Implementation Strategy

MVP = Phase 1~3(US1 트리 탐색). 이후 P1(US2) → P2(US3·US4·US5·US6) → P3(US7·US8) 순 증분. 각 Checkpoint에서 quickstart 해당 절 실행 후 다음 스토리 진행.
