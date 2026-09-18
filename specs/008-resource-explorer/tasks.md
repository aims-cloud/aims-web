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

---

## Phase 2 (API 연동) — 2026-09-15

**Prerequisites**: Phase 1 T001~T043 완료(009 확장 포함). **기존 ID·완료 체크 보존**, Phase 2는 **T044부터**. 근거: spec Phase 2 절·FR-031~041·Clarify 2026-09-15, plan "Phase 2 Implementation Plan", contracts/api-contract.md·api-query-contract.md, api-ui-differences.md DIFF-001~030, quickstart §B.

**Tests**: 테스트 러너 없음(003에서 vitest 미승인). 사용자가 요구한 필수 테스트 10종은 **브라우저 검증(quickstart §B, `window.fetch` 대체)**로 수행하고, 순수 함수 단위 테스트는 T047 승인 시에만 작성한다. Mock은 **테스트 fixture(`__tests__/fixtures.ts`)로만** 유지하고 운영 fallback으로 쓰지 않는다. 009 vm 계열의 임시 fixture(`fixtures.vm.ts`)는 미연동 화면 표시용이며 API 실패 대체가 아니다(DIFF-030).

**기존 미완료 점검**: Phase 1 T001~T043 전부 `[X]` — 미완료 없음. Phase 2로 **개정 대상**: T013(트리 fixture→API), T016~T019(클라이언트 필터·Top5·목록), T021~T022(노드 fixture), T024·T026~T028(카테고리 fixture), T030~T032(모니터링 표시만), T033~T038(자체 알람 → 010 재사용), T039~T040(역할 fixture). 완료 표시는 유지하고 아래 태스크로 대체 구현한다.

---

## Phase 12: 묶음 1 — API 계약·화면 매핑·차이 기록

**Goal**: 실측으로 계약을 확정하고 문서·선행 조건을 잠근다. **테스트 흐름**: 로그인 후 트리 응답의 식별자 형식이 문서와 일치하는지 확인.

- [x] T044 계약 재확인·실측(quickstart B0) — 로그인 세션에서 `GET /monitoring/resource-explorer/tree` 실응답의 PHYSICAL_HOST·FILE_SYSTEM leaf·GPU_DEVICE `resourceId` 형식과 `node/{nodeId}/summary`·`file-system/mount/info?mountPath`·`gpu/devices/{gpuId}/summary` path 값 대응(A-2), 알람 `histories?areaId=`·`resourceId=` 값 형식(A-1)을 GET만으로 확인(물리 노드 없으면 "미실측" 기록). 결과를 `specs/008-resource-explorer/contracts/api-contract.md` §5·§6, `contracts/api-query-contract.md` §2·§8에 반영하고 `quickstart.md` B0에 1줄 기록. **A-2 미확인 시**: `resourceId`를 식별자로 쓰되 백엔드 확인 항목 B-2로 기록하고, 필드가 비면 `unsupported(missing-identifier)`로 요청을 차단(파싱 fallback 금지). **변경 API 호출 금지**
- [x] T045 [P] 차이 대응표·매트릭스 확정 — `specs/008-resource-explorer/api-ui-differences.md` DIFF-001~030이 T044 결과와 충돌하지 않는지 확인(특히 002 식별자 출처·012 링크 매칭·017 스코프 값), `contracts/api-query-contract.md` §9 주석 매트릭스를 plan Project Structure 파일 목록과 대조해 파일별 남길 ID 확정
- [x] T046 [P] innogrid 상태 스택바 대응 확인 — MCP `list_components`·`search_docs`로 Running/Error/Pending/Stop 비율 바(스택바) 컴포넌트 존재 여부 확인, 결과를 `specs/008-resource-explorer/research.md` R-16 D-44로 기록(부재 시 직접 구현 근거 — 006 IpUsageIndicator 선례)
- [x] T047 테스트 러너 도입 승인 요청 — 003과 동일 근거로 `vitest` devDependency + `"test"` 스크립트 제안(CLAUDE.md 패키지 규칙). 승인 시 `vite.config.ts` `test` 설정 + `src/features/resource-explorer/api/__tests__/` 골격. **미승인 시 T054·T058·T085의 단위 테스트는 `[ ]`로 남기고 quickstart §B로 대체** — **결과(2026-09-15)**: 사용자 결정 "추가하지 않음" → T054·T058·T085 미수행 유지

**Checkpoint**: A-1·A-2 판정(또는 미실측 표기), DIFF 30종 확정, 스택바 컴포넌트 결정

---

## Phase 13: 묶음 2 — 자원 식별 모델·API 서비스·변환 함수 (Foundational)

**Goal**: 트리 노드 → 선택 문맥 → 요청 파라미터 → DTO → 화면 모델 경로를 완성한다(UI 변경 전). **테스트 흐름**: 임의 트리 노드로 selection·key·파라미터가 결정되고 mapper가 null·0을 구분하는지.

- [x] T048 003 위젯 상태 공통 승격 — `src/features/gpu-dashboard/hooks/useWidgetQuery.ts` → `src/shared/hooks/useWidgetQuery.ts`, `src/features/gpu-dashboard/model/widgetStatus.ts` → `src/shared/model/widgetStatus.ts`로 이동(오류 문구는 `errorMessage: (error: unknown) => string` 주입형으로 일반화), 003 import 경로 수정(`components/WidgetStateNotice.tsx`·`GpuDashboardPage.tsx`·`TopRankCard.tsx`). `npx tsc -b`·003 quickstart B14·B15 재확인(회귀 0). 주석 `RESOURCE-EXPLORER-API-UI-DIFF-001`(승격 근거)
- [x] T049 `src/features/resource-explorer/types/explorer.ts` 재정의 — data-model Phase 2 표대로: `NodeStatus`에 `pending` 추가, `ExplorerTreeItem{id,parentId,name,type,resourceId,roleName,mdcId,monitoringStatus}`(deploymentZone·headerTitle·defined 제거), `NodeSummaryViewModel`(ipAddresses[], 사용률 3종 `number|null`, Top용 value·fsFreeGb·fsTotalGb), `NodeDetailViewModel`(metrics nullable·network B/s·info provider/platformType), `MetricSeriesViewModel{metric,unit,series[{name,points[{timestamp,value|null}]}]}`, Cpu/FileSystem/Gpu Item·Detail(계약 필드명), `GpuHealthSummaryViewModel`(level 3종·message·cards HealthCard), `RoleSummaryViewModel`(mdcCount·namespaceCount 분리), 신규 `RootSummaryViewModel`·`RoleAreaItemViewModel`·`RoleListItemViewModel`·`StatusSummaryVM`·`ServiceItemViewModel`. **삭제**: Alarm*·PolicyTarget* 모델. 009 타입은 유지. 주석 DIFF-007·010·012·013·022·028
- [x] T050 [P] `src/features/resource-explorer/model/explorerFormat.ts` 신규 — `displayNumber(v, digits?)`(null→'-', 0→'0'), `formatPercent`, `formatGb`(소수 1), `formatGhz`, `formatBytesPerSec`(B/s→KB/s·MB/s·GB/s 자동), `formatSignedGb`(+/-), `formatDateTime`(ISO→`YYYY-MM-DD HH:mm:ss`), `formatAxisTime(unixSec, interval|range)`(HH:mm / MM.DD), `formatCount`. 컴포넌트·mapper 산술 금지. 주석 DIFF-013·029
- [x] T051 [P] `src/features/resource-explorer/model/period.ts` 신규 — `INTERVAL_OPTIONS`(6종 라벨: 최근 10분·1시간·6시간·24시간·30일·90일, 기본 `LAST_10M`), `TREND_PRESETS`(`today`(기본, from=오늘 00:00 로컬→ISO Z)·`1h`·`6h`·`24h`·`7d`·`custom`), `toTrendRange(now, preset | {from,to})` + `stepFor(durationMs)` 표(≤1h 60s / ≤6h 300s / ≤24h 900s / ≤7d 3600s / 그 외 21600s). 주석 DIFF-019
- [x] T052 `src/features/resource-explorer/api/resourceExplorerApi.ts` 신규 — api-contract §1 DTO(전 필드 optional, 서버 키): `ResourceTreeNodeDto`, `RootSummaryDto`, `RoleListItemDto`, `RoleSummaryDto`, `RoleAreaListItemDto`, `StatusSummaryDto`, `MdcSummaryDto`, `NodeTopDto`, `NodeListItemDto`, `NodeSummaryDto`(+CpuCard·CapacityMetricCard·NetworkTrafficCard·GpuCard), `NodeMetricTrendDto`(+Series·DataPoint), `NodeInfoDto`, `CollectServiceDto`, `CpuSummaryDto`, `CpuDeviceListItemDto`, `CpuMetricTrendDto`, `FileSystemGroupSummaryDto`, `FileSystemMountListItemDto`, `FileSystemMountSummaryDto`, `FileSystemMountInfoDto`, `GpuGroupSummaryDto`, `GpuHealthSummaryDto`(+HealthCard), `GpuDeviceListItemDto`, `GpuDeviceSummaryDto`, `GpuDeviceInfoDto`, 공통 `PageResponse<T>` 재사용. fetch: `fetchTree`, `fetchRootSummary`, `fetchRoles(list)`, `fetchRoleSummary/Areas`, `fetchMdcSummary/Top/Nodes`, `fetchNodeSummary/Trends/Info/Services`, `fetchCpuSummary/Devices/Trend`, `fetchFsSummary/Mounts/MountSummary/MountInfo`, `fetchGpuSummary/Health/Devices/DeviceSummary/DeviceInfo/DeviceHealth`. `toListParams(list)`: **page = pageIndex+1**, `sort="{field},{dir}"`, null·빈 값 생략. 미사용 endpoint(lazy 트리·search·namespace/infra/node-group·vm·usage·vms·memory/network trend·서비스 변경)는 함수 없음(주석). 주석 DIFF-001·003·012·023
- [x] T053 `src/features/resource-explorer/api/resourceExplorerMapper.ts` 신규 — `MappingError(field, reason)`(erasableSyntaxOnly 준수), `flattenTree(root)`(children 재귀 → 평면 배열, id 중복 시 첫 항목 유지 — 방어), `mapStatus`(RUNNING|PENDING|STOP|ERROR → 소문자, 미지 값 원값 보존), `mapRootSummary`, `mapRoleList/Areas`(StatusSummary), `mapRoleSummary`, `mapMdcSummary`, `mapNodeTop`, `mapNodeList`(ipAddresses 배열 보존), `mapNodeSummary`, `mapNodeTrends`(timestamp 정렬·value null 보존·시리즈 빈 배열 허용·보간 금지), `mapNodeInfo`, `mapServices`(status·logStatus 원값), `mapCpu*`, `mapFs*`, `mapGpu*`(HealthCard level·count → 009 `HealthCardViewModel`, `stopped` 미생성), 숫자 아니면 null·0은 0. 주석 DIFF-011·013·022·024·028·029
- [ ] T054 [P] 단위 테스트(T047 승인 시) `src/features/resource-explorer/api/__tests__/resourceExplorerMapper.test.ts`·`model/__tests__/explorerFormat.test.ts`·`period.test.ts` — ① null→'-', 0→'0', 빈 배열→빈 목록 ② `formatBytesPerSec(1536)`='1.5 KB/s', `formatGb`, `formatSignedGb(-3.2)` ③ `mapNodeTrends` 역순 정렬·null 보존·빈 series ④ 미지 status·collectStatus 원값 ⑤ `flattenTree` 중복 id 첫 항목 ⑥ `toTrendRange('1h')` step 60s, today from=00:00 ⑦ 비배열 items → MappingError. fixture는 `__tests__/fixtures.ts`(운영 import 금지)
- [x] T055 `src/features/resource-explorer/model/explorerSelection.ts` 신규(`explorerTree.ts` 대체) — query contract §2: `resolveSelection(treeId, itemsById): ExplorerSelection`(트리 필드 `roleName·mdcId·resourceId`만 사용, 조상 체인 탐색, 결손 시 `{kind:'unsupported', reason:'missing-identifier'}`), `tabsFor(selection): ExplorerTab[]`·`defaultTabFor`, `headerPathFor(selection, itemsById)`(조상 name 체인). **표시 이름·id 문자열 파싱 금지**(주석 명시). 009 vm 계열 type은 `vmScope`로 treeId만 보존. 주석 DIFF-002·005·016·021·027
- [x] T056 `src/features/resource-explorer/api/resourceExplorerQueries.ts` 신규 — query contract §3·§4·§7: `resourceExplorerKeys`(범위 식별자+list+metric+interval+range 전부 포함), `SORT_FIELDS`(컬럼 id→서버 필드: 노드 name|alias|status|cpuUtilization|…, CPU cpuId|socket|…, FS mountPath|…, GPU gpuId|…, 역할 name, 영역 name|kind|nodeCount|vmCount), `CPU_TREND_METRICS`(6종 코드·라벨), `NODE_TREND_TITLES`(6종), `TOP_METRICS`, `AUTO_REFRESH_INTERVAL_MS = 60_000`(Clarify 근거), `shouldRetry`(401·403·404·501·MappingError 미재시도, 그 외 1회), `classifyExplorerError`(forbidden|notFound|unsupported|network|contract|server), `explorerErrorMessage`(501 "구현 전 API입니다", 404 "권한 범위 밖 자원입니다"). 주석 DIFF-011·019·020
- [x] T057 `src/features/resource-explorer/hooks/useResourceExplorerQueries.ts` 신규 — query contract §5: `useTreeQuery`(staleTime 5분), `useRootOverviewQueries`, `useRoleOverviewQueries(roleName, list)`, `useMdcOverviewQueries(sel, top, list)`, `useNodeOverviewQueries(sel, interval)`, `useNodeServicesQuery(sel, list)`, `useCpuOverviewQueries/useFsOverviewQueries/useGpuOverviewQueries(sel, list)`, `useFsMountQueries`, `useGpuDeviceQueries`, `useCpuTrendQuery(sel, metric, range)`. 공통 `retry: shouldRetry`·focus/reconnect off·**`refetchInterval` 미사용**·queryFn에 `signal` 전달·`enabled = kind·tab 일치`. 주석 DIFF-001·019
- [ ] T058 [P] 단위 테스트(T047 승인 시) `src/features/resource-explorer/model/__tests__/explorerSelection.test.ts`·`api/__tests__/resourceExplorerQueries.test.ts` — 같은 이름 다른 노드(`node 01` 2개, 다른 MDC)의 selection·key가 다름 / 다른 Namespace·Infra 하위 같은 이름 VM의 treeId·key 분리 / 필드 결손 시 unsupported / 탭 미지원 → 기본 탭 / `toListParams` page 0→1·sort 문자열 / `shouldRetry` 403·501 false

**Checkpoint**: `npx tsc -b` 통과, UI 무변경 상태에서 계층 완성

---

## Phase 14: 묶음 3 — 트리 조회·펼침·검색·선택 (US1)

**Goal**: 실제 트리로 탐색·URL 복원. **테스트 흐름**: 진입 → 트리 로드 → 검색 → 선택 → URL 새로고침 복원 → 미존재 node 처리.

- [x] T059 [US1] `src/features/resource-explorer/components/ExplorerTreePanel.tsx` 수정 — `useTreeQuery` 데이터(flatten)로 adapter 구성, `type`→아이콘 매핑표(PHYSICAL_ROOT=node-group, MDC=node-group, PHYSICAL_HOST=node, CPU/MEMORY/NETWORK/FILE_SYSTEM/GPU_GROUP/GPU_DEVICE=기존 키, VM_ROOT/NAMESPACE/INFRA/NODE_GROUP/UNCLASSIFIED=vm-group, VIRTUAL_MACHINE=vm, DISK/DISK_IO/PROCESS/SERVICE_STATUS(process-status)/SWAP/SYSTEM=기존, HW_*·기타=기본 아이콘), 라벨 `name`(병기 제거), Tree `isLoading` 로딩, 오류 시 패널 안 오류 문구+다시 시도, 내장 검색 유지(선택 유지·검색 해제 시 원복 — Tree 내장 동작 확인), `expandedIds` 제어로 **선택 노드 조상 자동 펼침**(URL 복원·링크 이동용). 주석 DIFF-002·003·004
- [x] T060 [US1] `src/pages/observability/ResourceExplorerPage.tsx` 수정(선택·URL) — `useSearchParams` `node`·`tab` ↔ `resolveSelection`, 초기(파라미터 없음) = 루트 id(트리 응답 루트 `id`), URL의 node가 트리에 없으면 안내 배너 "선택한 자원을 찾을 수 없습니다" + 루트로 replace, 탭 미지원 시 `defaultTabFor`로 replace, `ContextHeader`에 `headerPathFor` 경로. 지역 `openPanel`(009) 유지·선택 변경 시 닫기. 주석 DIFF-005·021·027
- [x] T061 [US1] quickstart B1·B2·B3·B7·B14·B17 브라우저 검증 — 진입 3건, `?node=` 복원·조상 펼침·선택 강조, 미존재 node 안내+루트, 내장 검색 요청 0·선택 유지, 탭 미지원 → 기본 탭 replace, **같은 이름(예 `GPU 01`·`CPU`)의 서로 다른 노드가 각자 URL·헤더 경로로 구분**, 빠른 A→B 선택 시 A 응답 미표시(fetch 3초 지연 대체), 빈 상태 대상(PHYSICAL_ROOT·Namespace·Infra·미분류·Memory·Network·HW_*) 요청 0건. 결과를 `specs/008-resource-explorer/quickstart.md` §B 기록

**Checkpoint**: 트리 MVP — 모든 노드 선택이 오류 없이 헤더·URL·화면(또는 빈 상태)로 전환

---

## Phase 15: 묶음 4 — 전체 자원·역할·MDC 그룹 개요·목록 (US2·US8)

**Goal**: 그룹 화면 3종을 서버 데이터로. **테스트 흐름**: 루트 → 역할 → MDC 순으로 카드·목록·Top5·서버 페이징.

- [x] T062 [P] [US8] `src/features/resource-explorer/components/StatusStackBar.tsx` 신규(T046 부재 시) — `StatusSummaryVM` → Running/Error/Pending/Stop 비율 바 + 수치 툴팁, total null/0 → "-". 색은 기존 상태 점 토큰(초록·빨강·보라·회색). 주석 DIFF-008
- [x] T063 [US8] `src/features/resource-explorer/components/AreaListSection.tsx` 신규 + `RoleOverview.tsx` 수정 — RoleOverview를 `variant: 'root' | 'role'`로 일반화: 카드(root 8: 역할 수·MDC 수·노드 수·가상머신 수·Running·Error·Pending·Stop / role 9: 멤버 수·MDC 수·Namespace 수·노드 수·가상머신 수·Running·Pending·Stop·Error), 도넛 카드 2 빈 카드 유지(DIFF-009), 섹션 = `AreaListSection`(role: `role/{roleName}/areas` 6컬럼 종류·이름·노드 수·노드 상태 스택바·가상머신 수·가상머신 상태 스택바 / root: `root/roles` 8컬럼 이름·관리자·멤버 수·MDC 수·노드 수·노드 상태·가상머신 수·가상머신 상태), 서버 keyword·sort·page(SearchInput+Table+Pagination, `totalElements`), 행 클릭 → 트리에서 해당 MDC/Namespace/역할 선택(areaId ↔ `mdcId`/`resourceId`, roleName ↔ ROLE 매칭 실패 시 비활성). 위젯 상태(Skeleton·오류·갱신 실패 배지). 주석 DIFF-006·007·008·009
- [x] T064 [US2] `src/features/resource-explorer/components/NodeTopFive.tsx` 수정 — props `{ items: NodeSummaryViewModel[] | undefined, status: WidgetStatus, metric, onChangeMetric, interval, onChangeInterval }`. 우측 드롭다운 = `INTERVAL_OPTIONS` Select(기능화), 지표 탭 전환 → `onChangeMetric`(재조회), 행 값 = `value`(요청 metric 기준), 보조 = 나머지 2지표 %(null → '-'), 5건 미만 → **"-" 빈 행**("미수집" 문구 없음), Skeleton·오류·갱신 실패 배지. 주석 DIFF-011
- [x] T065 [US2] `src/features/resource-explorer/components/NodeListSection.tsx`·`GaugeCell.tsx`·`NodeStatusBadge.tsx` 수정 — 서버 목록: 상태 Select(RUNNING·PENDING·STOP·ERROR) + 검색 컬럼 Select(이름·별칭·IP = `searchField`) + SearchInput(적용 시 page 1) → `ListQuery` 상위 콜백, Table `manualSorting/manualPagination`, `totalElements`, IP = `ipAddresses.join(', ')`, alias null '-', `GaugeCell{percent: number|null}` = % + 바만(null → '-' 바 없음), `NodeStatusBadge` pending=purple. 이름 링크 → `onSelectNode(treeId)`(트리 PHYSICAL_HOST `resourceId` 매칭, 실패 시 텍스트). 클라이언트 필터·정렬 코드 삭제. 주석 DIFF-012·028
- [x] T066 [US2] `src/features/resource-explorer/components/NodeGroupOverview.tsx` 수정 + 페이지 연결 — `useMdcOverviewQueries` 3쿼리, 카드 5(노드 수·Running·Pending·Stop·Error — 서버 값, 클라이언트 집계 삭제), Top5·목록 상태 전달, Tabs [개요·알람](알람은 Phase 18). `src/pages/observability/ResourceExplorerPage.tsx` kind `root`·`role`·`mdc` 분기 연결. 주석 DIFF-010
- [x] T067 [US2] quickstart B1·B4·B5·B6 브라우저 검증 — 루트 카드 8·역할 목록 스택바, 역할 카드 9·영역 목록 서버 검색/정렬/페이지(page 1-based 확인), MDC(대체 응답): 카드 5, Top5 지표 탭 전환 → `metric` 재요청·interval 재요청, **3건 응답 → 3행 + "-" 2행**, 노드 목록 상태/검색/정렬/페이지 변경마다 서버 요청·`totalElements`·null 사용률 '-', 이름 링크 → 트리 선택. **현재 페이지로 카드·총건수를 계산하지 않음**(카드는 summary 요청 값과 일치) 기록

**Checkpoint**: 그룹 3화면 서버 연동

---

## Phase 16: 묶음 5 — 노드 개요 · 하위 자원 개요·목록·상세 (US3·US4)

**Goal**: 노드 드릴다운 전 화면을 서버 데이터로. **테스트 흐름**: 노드 → CPU → FS → /data → GPU → GPU 01.

- [x] T068 [US3] `src/features/resource-explorer/components/NodeOverview.tsx`·`SeriesChart.tsx` 수정 — `useNodeOverviewQueries(sel, interval)`: 카드 6(CPU % + "코어 N", Memory % + Free/Total GB, FS 동일, Network `formatBytesPerSec` 수신/송신 "(초당)", GPU % + "GPU N", VRAM % + Free/Total), "최근 업데이트" `formatDateTime`; 모니터링 요약 드롭다운 = `INTERVAL_OPTIONS`(재조회), 차트 6 = 응답 `metric` 순(NETWORK 2계열 receive/transmit, unit 서버값, x축 `formatAxisTime`, null 끊김, 빈 series 문구); 노드 정보 9필드 + 배지 `provider`·`platformType`(값 있을 때만); 탭 5 = 개요·가상머신(빈 상태)·자원 사용 현황(빈 상태)·알람(Phase 18)·**로그/트레이스**(Phase 18 목록). 위젯별 상태. 주석 DIFF-013·014·015·016
- [x] T069 [P] [US4] `src/features/resource-explorer/components/CpuOverview.tsx` 수정 — `useCpuOverviewQueries`: 카드 4(usedPercent·ioWaitPercent·systemPercent·stealPercent), CPU 목록 서버 sort/page 9컬럼(`baseClockGhz`→`formatGhz`, `lastCollectedAt`→`formatDateTime`, `collectStatus` 원값 Badge neutral), Tabs [개요·모니터링](Phase 17). 주석 DIFF-023
- [x] T070 [P] [US4] `src/features/resource-explorer/components/FileSystemOverview.tsx`·`FileSystemDetail.tsx` 수정 — 그룹: 카드 8(Max 계열 캡션 = `maxUsedPercentMountPath`·`maxUsedGbMountPath`), 목록 7컬럼 서버 sort/page, 마운트 경로 링크 → 트리 leaf `resourceId` 매칭 선택(실패 시 텍스트); 상세: `useFsMountQueries(sel)` 카드 6(`formatSignedGb(growth24hGb)`), 정보 4(`collectStatus` 원값 칩·`formatDateTime`). 모니터링 탭 빈 상태 유지. 주석 DIFF-021·023·024
- [x] T071 [P] [US4] `src/features/resource-explorer/components/GpuOverview.tsx`·`GpuDetail.tsx`·`GpuHealthSummary.tsx` 수정 — 그룹: 카드 4(totalGpuCount·vram %+Used/Total·totalPowerWatts+"Peak N W"·maxTemperatureCelsius), 상태 요약 = `anomalyLevel`→색·`anomalyMessage` 서버 문구·카드 4 `HealthCard{level,count}`(count 0·NORMAL → "정상", 그 외 "N개"+level 색; `stopped` 렌더 경로 제거), 목록 8컬럼 서버 sort/page, GPU 링크 → 트리 GPU_DEVICE 선택; 상세: `useGpuDeviceQueries` 카드 6·상태 요약·정보 10. 009 사이드패널 카드 클릭은 유지(패널 데이터는 009 fixture — DIFF-030 주석). 주석 DIFF-022·023
- [x] T072 [US4] `src/pages/observability/ResourceExplorerPage.tsx` kind `physicalHost`·`nodeCategory`·`fsMount`·`gpuDevice` 분기 연결, `vmScope`는 기존 009 화면(fixture.vm)으로 분기하되 상단에 **"API 미연동 — 표시용 데이터" 배너**(DIFF-030, 사용자 확정 2026-09-15), `unsupported` 빈 상태. quickstart B8·B11 브라우저 검증(대체 응답): 노드 3건 요청·B/s 단위·배지·요약 차트 6·interval 재요청 1건, CPU/FS/GPU 각 summary+목록 `page=1` 요청, GB·GHz·일시·growth 부호, 마운트 링크·GPU 링크 → 트리 선택, `null` 카드 '-'·`0` "0". 결과 기록

**Checkpoint**: 5단계 드릴다운 전 화면 서버 연동

---

## Phase 17: 묶음 6 — 모니터링 차트·기간·새로고침·자동 갱신 (US5)

**Goal**: CPU 모니터링 6차트를 `from/to/step`으로, 60초 자동 갱신. **테스트 흐름**: 프리셋 변경 → 직접 지정 → 새로고침 → 자동 갱신 ON/OFF → 이탈.

- [x] T073 [US5] `src/features/resource-explorer/components/MonitoringTab.tsx` 수정 — props `{ selection, range, onChangeRange, autoRefresh, onChangeAutoRefresh, onRefresh, isRefreshing }`. 기간 Select = `TREND_PRESETS`(기본 today) + DateField(datetime range, `custom`일 때만 적용, 시작>종료 시 적용 차단·문구), 차트 카드 6 = `CPU_TREND_METRICS` 각 `useCpuTrendQuery(sel, metric, range)`(카드별 독립 로딩/오류/다시 시도, unit 서버값, null 끊김, 빈 series 문구), ⋮ 메뉴 유지(FR-022·025), 새로고침 IconButton(`isRefreshing` disabled), 자동 갱신 Switch(60초 연결 — 표시만 문구 제거). 주석 DIFF-019·020
- [x] T074 [US5] `src/pages/observability/ResourceExplorerPage.tsx` 수정(갱신) — `autoRefresh` useState(기본 true) + `useEffect` `setInterval(AUTO_REFRESH_INTERVAL_MS)`: tick에서 `document.visibilityState==='hidden'`이면 생략, 아니면 ① from/to 계열 `range` 재계산(상대 프리셋만; custom은 고정) ② `queryClient.invalidateQueries({ queryKey: 현재 selection 키 prefix, refetchType: 'active' })`. OFF·언마운트 `clearInterval`, 선택·탭 변경 시 재시작(deps). 수동 새로고침 = 같은 함수. `interval` 계열은 invalidate만. 성공 토스트 없음. 주석 DIFF-020
- [x] T075 [US5] quickstart B12·B13·B16 브라우저 검증 — CPU 모니터링 진입 6건(`from/to/step`, today from=00시), 프리셋 1h → step 60s 6건, 직접 지정 → 입력 from/to, 시작>종료 차단, 카드 1개 500 대체 → 해당 카드만 오류+다시 시도(1건), null 결측 끊김·빈 series 문구; 자동 갱신 ON 60초 후 **현재 화면 활성 쿼리만** 재요청(다른 자원·비활성 탭 0), OFF 75초 0건, 자원 전환 후 이전 자원 요청 0(취소), 페이지 이탈 후 0건; Top5·요약 차트에 DateField 없음(interval Select만). 기록

**Checkpoint**: 모니터링·갱신 완성

---

## Phase 18: 묶음 7 — 알람(010 재사용)·로그/트레이스 목록 (US6·US7)

**Goal**: 범위 확정 항목만 연결 — 알람 탭은 010, 로그/트레이스는 서비스 목록 조회. **테스트 흐름**: MDC 알람 탭 → 노드 알람 탭 → 확인 처리 → 로그/트레이스 탭.

- [x] T076 **[선행·010]** `src/features/alarm/api/alarmApi.ts`·`alarmMapper.ts`·`alarmQueries.ts`·`model/alarmQuery.ts` 수정 — `HistoryListParams{level[], roleName?, areaId?, resourceType?, resourceId?, policyId?, searchField?('ALL'|'RESOURCE_NAME'|'POLICY_NAME'), keyword?, from?, to?, page, size, sort?}`, `PolicyListParams{roleName?, areaId?, resourceType?, resourceId?, level?, keyword?, page, size, sort?}`로 계약 교체(`roleId·deploymentId` 제거·연쇄 수정), 응답 DTO에 `resourceType·resourceId·areaId·areaKind·areaName·source·inhibited` 반영. `specs/010-alarm-management/api-ui-differences.md`에 ALARM-API-UI-DIFF 신규 항목(파라미터 계약 변경) 기록. 010 quickstart 목록·필터 핵심 항목 회귀 확인. 주석 `RESOURCE-EXPLORER-API-UI-DIFF-017`(010 측에도 완전 표기)
- [x] T077 **[선행·010]** `src/features/alarm/components/AlarmHistoryPanel.tsx`·`AlarmPolicyPanel.tsx` 수정 — `scope?: { roleName?: string; areaId?: string; resourceType?: 'node'|'vm'|'gpu'; resourceId?: string }` prop 추가: scope 있으면 역할·배포영역 Select 숨김, 적용 쿼리에 병합(query key 포함), 페이지 초기화 시 scope 유지. `AlarmPolicyPanel`의 생성·편집·복제·상세 네비게이션 콜백은 008에서 010 라우트로 연결. 주석 DIFF-017·025
- [x] T078 [US6] `src/features/resource-explorer/components/NodeGroupOverview.tsx`·`NodeOverview.tsx` 알람 탭 연결 — MDC: `<AlarmHistoryPanel scope={{ roleName, areaId: mdcId }} />`·`<AlarmPolicyPanel scope=… onNavigate*={010 라우트 navigate} />`(서브탭 pill 유지 — 008 `PillTabs`), 노드: `scope={{ roleName, resourceType: 'node', resourceId: nodeId }}`. 008 자체 알람 컴포넌트 `AlarmHistoryTab.tsx`·`AlarmPolicyTab.tsx`·`PolicyTargetModal.tsx`·`AlarmLevelBadge.tsx` 삭제, `listFilters.ts` 알람 술어 삭제. 주석 DIFF-017·025·026
- [x] T079 [US3] `src/features/resource-explorer/components/NodeServiceList.tsx` 신규 + `NodeOverview.tsx` 로그/트레이스 탭 연결 — `useNodeServicesQuery(sel, list)`: SectionCard "수집 서비스" + SearchInput(keyword) + Table 5컬럼(서비스명 텍스트·상태 `status` 원값 칩·포트·PID·설명) + 서버 sort/page + 새로고침 IconButton. `logStatus`는 상태 칩 툴팁/보조 텍스트로 구분 표시("설정 저장 ≠ 실제 수집" 주석). **추가·편집·삭제 버튼·서비스명 링크·로그/트레이스 서브탭 미렌더**(FR-039). 주석 DIFF-018
- [x] T080 [US6] quickstart B9·B10 브라우저 검증 — MDC 알람 탭 `histories?areaId=…`(역할·배포영역 Select 없음), 노드 `?resourceType=node&resourceId=…`, 정책 탭 `policies?…resourceId`, 대상 자원 수 → 010 모달, **알람 확인 → 010 모달 → 성공 토스트 1회·목록 재조회·중복 제출 시 버튼 disabled(2회 요청 0)·실패(400 대체) 토스트 1회·상태 불변**, 정책 생성·편집 → 010 라우트 이동; 로그/트레이스 탭 `services?page=1` 1건·5컬럼·버튼/링크 없음·status/logStatus 구분. A-1 값 형식 확인 결과 기록

**Checkpoint**: 알람·로그/트레이스 범위 완료

---

## Phase 19: 묶음 8 — 오류·미수집·미지원 처리 · 정리 · 회귀

**Goal**: 상태 구분 전수, mock 제거, 주석·문서·빌드. **테스트 흐름**: 각 위젯에 401/403/404/501/500·null·0·빈·일부 실패 대체 응답 주입.

- [x] T081 `src/features/resource-explorer/components/WidgetStateNotice.tsx` 신규 + 각 위젯 적용 — `WidgetError`(문구 + 다시 시도; **501은 재시도 버튼 없음** "구현 전 API입니다"), `StaleBadge`(Badge neutral "마지막 갱신 HH:mm · 갱신 실패"), `WidgetMessage`(불러오는 중/표시할 데이터가 없습니다). 카드 행·Top5·목록·차트·정보 표·서비스 목록·트리 패널에 일관 적용. 401·403은 공통 client 결과 문구만(토스트 0), 404 "권한 범위 밖 자원입니다". 주석 DIFF-029
- [x] T082 mock 계층 정리 — `src/features/resource-explorer/model/fixtures.ts` → 009 vm 계열 전용 항목(VM_*·GPU_INSTANCE_*·VM_GPU_GROUP·COLLECT_*·PCIE_*·CLOCKS_*·XID_*)만 `model/fixtures.vm.ts`로 이동(헤더 주석: "009 미연동 화면 표시용 임시 데이터 — API 실패 대체 아님, 009 연동 시 삭제", DIFF-030), 노드 계열 fixture·`EXPLORER_TREE_ITEMS`·`INITIAL_SELECTED_ID`·`listFilters.ts`·`explorerTree.ts` 삭제. `grep -rn "fixtures'\|EXPLORER_TREE_ITEMS\|INITIAL_SELECTED_ID\|listFilters\|explorerTree'" src` 0건(`fixtures.vm` 제외). **API 실패 시 대체 데이터 경로 0건**
- [x] T083 DIFF 주석 전수 확인 — `grep -rn "RESOURCE-EXPLORER-API-UI-DIFF" src`가 `contracts/api-query-contract.md` §9 매트릭스 파일을 모두 포함하고 DIFF-001~030 전부 완전 표기로 존재, 대응표에 없는 ID 없음, 형식 `<화면 요구> ↔ <API 근거> → <결정·제한>` 준수
- [x] T084 quickstart B15·B18 브라우저 검증 — 위젯별 대체 응답: 0 → "0", null → "-", 빈 목록/시리즈 문구, 500 → 오류+다시 시도(해당 위젯만, 나머지 정상), 갱신 실패 → 이전 값+배지, **501 → "구현 전 API입니다" 재시도 없음**, 403 빈 body → 권한 문구·토스트 0, 404 → 권한 범위 문구, **일부 조회 실패**(요약 200·목록 500) 분리 표시; 로그아웃 → 재로그인 시 트리·목록 재조회(이전 계정 캐시 미노출). 기록
- [ ] T085 회귀 단위 테스트(T047 승인 시) `npm test` — T054·T058 + `classifyExplorerError`(403 forbidden·404 notFound·501 unsupported·MappingError contract), `SORT_FIELDS` 매핑 고정, `toListParams` 빈 값 생략, `flattenTree` 대용량(1k 노드) 정합. 미승인 시 `[ ]` 유지
- [x] T086 문서 갱신 — `specs/008-resource-explorer/quickstart.md` §B 실행 기록(B0 포함), `contracts/api-contract.md` §5·§6 실측·해소, `api-ui-differences.md` 구현 반영 확인·잔여(A-1·A-2·B-1·Q-1~5·8·9 기본값), `research.md` R-16 D-44 이후 기록, `spec.md` Status "Phase 2 구현 완료(미검증 병기)"
- [x] T087 빌드·린트·금지 사항 — `npx tsc -b`·`npm run lint`·`npm run build` 0 오류. `grep -rn -E "(^|[^e])fetch\(|axios|https?://|Math\.random|refetchInterval" src/features/resource-explorer src/pages/observability/ResourceExplorerPage.tsx` 0건, `figma.com/api/mcp/asset` 0건. **003 회귀**(useWidgetQuery 승격: 003 quickstart B14·B15) · **010 회귀**(파라미터·scope: 010 목록·필터·확인 모달)
- [x] T088 완료 보고 — 연동한 API·조회 시점, AI가 변경한 화면·규칙과 근거(트리 계층·Pending 카드·Top5 재조회·서버 목록·전체 자원 화면·B/s 단위·010 재사용·서비스 목록), 상태 표시 규칙, 차이 주석 위치, 미검증(물리 노드 부재 항목)·미확정(A-1·A-2·B-1·Q-1~5·8·9)·미승인 테스트를 `quickstart.md` §B·`api-ui-differences.md` 기준으로 정리

---

## Phase 2 Dependencies

- Phase 12 → 13(T044 실측이 T052·T055 식별자 가정에 영향) → 14 → 15 → 16 → 17 → 18 → 19
- T048(003 승격)은 T057·T081 전제 / T049 → T050·T051 병렬 → T052 → T053 → T055 → T056 → T057
- T076·T077(010 선행)은 T078 전제 — Phase 15와 병렬 가능(다른 feature 파일)
- T082(mock 삭제)는 T059~T079 전부 완료 후

### Parallel Opportunities (Phase 2)

- Phase 12: T045 ∥ T046 ∥ T047
- Phase 13: T050 ∥ T051(T049 후), T054 ∥ T058(승인 시)
- Phase 15: T062 ∥ T064 ∥ T065(다른 파일) → T063·T066
- Phase 16: T069 ∥ T070 ∥ T071 → T072
- Phase 18: T076·T077(010) ∥ Phase 15~17 진행

### Implementation Strategy (Phase 2)

MVP = Phase 12~14(트리 실데이터 + URL 복원). 이후 15(그룹) → 16(노드·하위) → 17(모니터링·갱신) → 18(알람·서비스) → 19(정리·회귀). 각 Checkpoint에서 quickstart §B 해당 행 기록 후 진행. 물리 노드 데이터가 없는 항목은 대체 응답으로 검증하고 미실측으로 표기한다.


---

## Phase 3 (API 지원 화면 확장) — 2026-09-15

**Prerequisites**: Phase 2 T044~T088 완료(T054·T058·T085 제외). **기존 ID·체크 보존**, Phase 3는 **T089부터**. 근거: spec "화면 인벤토리 — Phase 3 구분"·FR-042~052·Clarify Session 3, plan "Phase 3 Implementation Plan", [ui-design-decisions.md](./ui-design-decisions.md) DESIGN-001~014, api-ui-differences.md DIFF-031~038, contracts/api-contract.md §7.

**Tests**: 테스트 러너 미도입 유지(T047 결정). 검증은 quickstart §C 브라우저 + `window.fetch` 대체 응답. **변경 API(POST/PUT/DELETE) 실서버 호출 금지(FR-052)**.

**주석 규칙**: 새 화면 코드 상단에 `RESOURCE-EXPLORER-UI-DESIGN-0NN` + 핵심 이유 1줄, Figma/API 차이는 `RESOURCE-EXPLORER-API-UI-DIFF-0NN`.

## Phase 20: 묶음 9 — 계약 확정·식별자 모델·미지원 구분 (Foundational)

- [x] T089 계약 §7 재확인 — Swagger MCP로 C4~C10·D4·D5·E4/E5/E8/E11/E15/E19·F 변경 5종·G 6종의 파라미터·enum·응답 스키마를 `specs/008-resource-explorer/contracts/api-contract.md` §7과 대조, 차이 시 §7·DIFF 갱신. 트리 응답에 `nsId/infraId/nodeGroupId` 필드 존재 여부 실서버 `/tree`로 재확인(B-1)
- [x] T090 `src/features/resource-explorer/api/resourceExplorerApi.ts` 확장 — 트리 DTO optional `nsId·infraId·nodeGroupId`, Namespace/Infra/NodeGroup/VM/NodeVm/DailyUsage/DiscoveredService/CollectServiceRequest·Validation DTO, fetch 함수(C4~C10·D4·D5·E4·E5·E8·E11·E15·E19·G 6종·F 5종). 주석 DIFF-031·037
- [x] T091 `src/features/resource-explorer/model/explorerSelection.ts` 확장 — kind `namespace·infra·nodeGroup(unclassified 포함)·vm·vmCategory·physicalRoot·vmRoot`, 식별자는 트리 필드만(부재 → `unsupported(missing-identifier)`), `tabsFor` 확장(node: overview·vms·usage·alarm·logs 활성 / namespace: overview·alarm / infra·nodeGroup: overview / vm: overview·monitoring / vmCategory·memory·network·fsMount·gpuDevice·fs·gpu: monitoring 포함), `monitoringStatus` 노출. 주석 DESIGN-001·FR-042
- [x] T092 [P] `src/features/resource-explorer/components/UnsupportedNotice.tsx` 신규 — 3종 문구(식별자 미제공 / 구현 전 API / 지원 API 없음) + 아이콘, 재시도 없음. `ResourceExplorerPage.tsx` 미지원 분기 교체. 주석 DESIGN-001·014
- [x] T093 [P] `src/features/resource-explorer/api/resourceExplorerMapper.ts`·`types/explorer.ts` 확장 — 그룹 요약(Namespace 6·Infra 7·NodeGroup 5), Infra/NodeGroup/VM 목록 행, VM 정보 11항목+cspResourceId, NodeVm 행, DailyUsage 행, DiscoveredService·ValidationIssue. null 유지·단위 변환 규칙 Phase 2와 동일
- [x] T094 `src/features/resource-explorer/api/resourceExplorerQueries.ts`·`hooks/useResourceExplorerQueries.ts` 확장 — key(ns/infra/nodeGroup/vm/vmCategory/nodeVms/usage/services·discovered), metric 표(`MEMORY_TREND_METRICS`·`NETWORK_`·`FS_`·`GPU_`·`VM_CPU/MEMORY/NETWORK_`), SORT_FIELDS(infras: name|tumblebugStatus|vmCount, vms: name…, usage: date), 신규 useQuery 훅(enabled·signal)

## Phase 21: 묶음 10 — Namespace·Infra·NodeGroup·VM 연동 (US9 가상머신 계열 탐색)

**Goal**: 트리 VM_ROOT 하위 4계층이 실 API로 표시되고 009 fixture가 사라진다. **Independent Test**: 대체 트리(필드 포함)로 Namespace→Infra→NodeGroup→VM 이동마다 계약 파라미터 요청·화면 표시, 실서버(필드 없음)에서는 식별자 미제공 안내.

- [x] T095 [US9] `components/NamespaceOverview.tsx` 신규 — 카드 6 + `tumblebugUnavailable` 배지 + Infra 서버 목록(이름 링크→INFRA, Tumblebug 원문, VM 수, StatusStackBar) + 알람 탭(010 `areaId`). 주석 DESIGN-002
- [x] T096 [P] [US9] `components/InfraOverview.tsx` 신규 — 카드 7 + Tumblebug 상태 Badge + NodeGroup 배열 목록(미분류 행→UNCLASSIFIED 링크, 정렬·페이지 UI 없음). 주석 DESIGN-003·DIFF-036
- [x] T097 [US9] `components/NodeGroupVmOverview.tsx` 신규(`NodeGroupOverview` 골격) + `VmGroupOverview.tsx` 삭제 — 카드 5·VM Top 5(metric 재조회)·VM 서버 목록(이름 링크→VM, 상태+Tumblebug 툴팁, CSP, IP, 게이지 3, FS Free/Total). 미분류 `@unclassified`. 주석 DESIGN-004·DIFF-032
- [x] T098 [US9] `components/VmOverview.tsx` 수정 — `vm/summary`·`info`·`metrics/trend?interval` 연동, 정보 표 11항목+CSP 자원 ID, `FixtureSeriesChart.tsx` 삭제 → `SeriesChart`. 모니터링 탭 = interval 프리셋만. 주석 DESIGN-005·DIFF-014·037
- [x] T099 [US9] `components/MonitoringTab.tsx` 일반화(1차) — props `metrics[]`·`fetch(metric, range)`·`rangeMode: 'fromTo' | 'interval'`; CPU 기존 동작 회귀 0. VM CPU/Memory/Network 카테고리 연결(9·9·8종, interval)
- [x] T100 [US9] `pages/observability/ResourceExplorerPage.tsx` 수정 — kind 분기(namespace·infra·nodeGroup·vm·vmCategory), `FixtureBanner`·`VmScopeContent` 삭제, `model/fixtures.vm.ts` 삭제, `VmGpuGroupOverview.tsx`·`VmGpuInstanceDetail.tsx`는 fixture 제거 후 501 안내 골격(DESIGN-014·DIFF-030 개정). `grep -rn "fixtures.vm\|FixtureSeriesChart\|FixtureBanner" src` 0건
- [x] T101 [US9] quickstart §C C1~C6 브라우저 검증 — 실서버 식별자 미제공 안내(요청 0) / 대체 트리로 4계층 요청 파라미터·링크·Top5 재조회·VM 정보 표·interval 재요청·VM GPU 501 문구

## Phase 22: 묶음 11 — 노드 가상머신·자원 사용 현황 탭 (US3 확장)

- [x] T102 [P] [US3] `components/NodeVmListTab.tsx` 신규 — 상태 Select·SearchInput(keyword) + Table(이름·별칭·상태·IP·CPU·Memory·Disk 게이지, 링크 없음) 서버 page/sort. 주석 DESIGN-006·DIFF-035
- [x] T103 [P] [US3] `components/NodeUsageTab.tsx` 신규 — 기간 Select(INTERVAL_OPTIONS, 기본 LAST_30D) + Table(일자·최대 CPU/Memory/FS %·최대 VM 수), sort date만 서버. 주석 DESIGN-007
- [x] T104 [US3] `components/NodeOverview.tsx`·`explorerSelection.ts tabsFor` 수정 — vms·usage 탭 활성, URL `tab=vms|usage` 복원. quickstart §C C7·C8 검증(대체 응답)

## Phase 23: 묶음 12 — 모니터링 탭 확장 (US5 확장)

- [x] T105 [US5] `MonitoringTab.tsx` 일반화(2차) + Memory·Network 카테고리 화면(탭 = 모니터링만) — `memory/metrics/trend` 5종(Free=Available 라벨), `network/metrics/trend` 9종(B/s·pps·/s 단위). 주석 DESIGN-008
- [x] T106 [P] [US5] FS 그룹(E8)·마운트(E11)·GPU 그룹(E15, GPU별 다중 시리즈 범례)·GPU 장치(E19) 모니터링 탭 연결 — `FileSystemOverview`·`FileSystemDetail`·`GpuOverview`·`GpuDetail`의 monitoring 분기, metric 표 격리. 주석 DESIGN-009·DIFF-033
- [x] T107 [US5] quickstart §C C9~C11 검증 — 각 화면 metric 수만큼 요청, 표에 없는 metric 카드 미생성, 프리셋·직접 지정·자동 갱신 회귀

## Phase 24: 묶음 13 — 상태 도넛·트리 표식·그룹 루트 (US1·US8 확장)

- [x] T108 [P] [US8] `components/StatusDonutCard.tsx` 신규(innogrid `DonutChart` — MCP props 확인 후) + `RoleOverview.tsx` 빈 카드 2 → 합산 도넛 1 교체(제목 "자원 상태 (노드+가상머신)"). 주석 DESIGN-010·DIFF-038
- [x] T109 [P] [US1] `components/ExplorerTreePanel.tsx` `treeNodeIcon` 상태 점 + 툴팁, `ContextHeader.tsx` monitoringStatus Badge. 주석 DESIGN-011
- [x] T110 [P] [US1] `components/GroupRootNotice.tsx` 신규 — PHYSICAL_ROOT·VM_ROOT 안내 + `AreaListSection`(role/areas 전체 kind). 주석 DESIGN-012
- [x] T111 quickstart §C C12~C14 검증 — 도넛 카운트 합 = 총계, 표식 4값(대체 트리), 그룹 루트 요청 1건·클라이언트 필터 없음

## Phase 25: 묶음 14 — 수집 서비스 추가·편집·삭제 (US3 로그/트레이스 확장)

- [x] T112 [US3] `model/collectServiceDraft.ts` 신규 — draft 타입, 단계 검증(1: 서비스 선택 필수 / 2: 로그·트레이스 중 하나 이상 + 서버 validate), `toCollectServiceRequest`, `issues[].field` → 입력 매핑표(매칭 실패 → 상단 목록)
- [x] T113 [US3] `hooks/useCollectServiceMutations.ts` 신규 — validate(토스트 없음)·create·update·delete(`meta.toast` 성공 "수집 서비스 설정을 저장했습니다"/"삭제했습니다", 실패 서버 message), 성공 시 `services` key invalidate. 주석 DIFF-034·FR-051
- [x] T114 [US3] `components/CollectServiceStepSelect.tsx`·`StepSettings.tsx`·`StepSummary.tsx` 신규 (Figma 10:51885·52004·52243·52184; 010 WizardStep* 선례·FieldLabel) — 로그 경로 다중 입력(+), 트레이스 포트 Select+칩, 오류 상태 표기
- [x] T115 [US3] `pages/observability/CollectServiceWizardPage.tsx` 신규 + `src/app/router.tsx` 라우트 2건(`create`·`:serviceId/edit`) — Stepper 3단계, 2단계 다음 = validate, 생성/저장 = POST/PUT, 성공 시 노드 로그/트레이스 탭으로 복귀(`?node&tab=logs`), 편집은 2단계 시작·1단계 읽기 전용. 주석 DESIGN-013
- [x] T116 [US3] `components/NodeServiceList.tsx` 수정 + `CollectServiceToolbar.tsx`·`CollectServiceDeleteDialog.tsx` 신규 — 행 단일 선택, 추가/편집(1행)/삭제(1행) 버튼(Figma 10:47480), AlertDialog 확인 → DELETE. 주석 DESIGN-013
- [x] T117 [US3] quickstart §C C15~C18 검증(**대체 응답만, 실서버 변경 호출 금지**) — discovered 0건 안내, validate 실패 필드 매핑, 생성·편집·삭제 성공 토스트 1회·목록 재조회, 중복 클릭 차단, 실패 시 입력 유지

## Phase 26: 묶음 15 — 정리·회귀·문서

- [x] T118 DESIGN·DIFF 주석 전수 — `grep -rn "RESOURCE-EXPLORER-UI-DESIGN" src` 14종, DIFF-031~038 존재. 코드 상 "준비 중"·"Figma 미정의" 문구 잔존 0건(API 없음 화면 문구는 "지원하는 조회 API가 없습니다")
- [x] T119 빌드·린트·금지 — `npx tsc -b`·`npm run lint`·`npm run build` 0 오류. `grep -rn -E "fixtures|Math\.random|refetchInterval" src/features/resource-explorer src/pages/observability/ResourceExplorerPage.tsx` 0건
- [x] T120 문서 갱신 — quickstart §C 실행 기록, api-contract §7 실측, api-ui-differences 구현 반영, ui-design-decisions 각 항목 "구현 상태", spec Status, 010·003 회귀 기록
- [x] T121 완료 보고 — 연동 API·설계 결정(DESIGN)·Figma 대비 변경(DIFF)·미지원 3종·수행/미수행 검증

## Phase 3 Dependencies

- Phase 20(T089→T090→T091→T093→T094, T092 병렬) → 21 → 22·23·24 병렬 → 25 → 26
- T099(MonitoringTab 1차)는 T105·T106 전제 / T100(fixture 삭제)은 T095~T098 후
- T112→T113→T114→T115→T116 순, T116은 Phase 2 `NodeServiceList` 기반

### Parallel Opportunities (Phase 3)

- Phase 20: T092 ∥ T093 / Phase 21: T095 ∥ T096 → T097 → T098 / Phase 22~24 서로 병렬(다른 파일) / Phase 24: T108 ∥ T109 ∥ T110

### Implementation Strategy (Phase 3)

MVP = Phase 20~21(가상머신 계열 실 API + fixture 제거). 이후 22·23·24 → 25(변경 작업) → 26. 각 묶음 완료 시 quickstart §C 해당 행 기록. 실서버에 식별자 필드가 없으면 Phase 21은 대체 트리로 검증하고 "필드 제공 대기"로 표기한다.

---

## Phase 27: 재검증 후속 — 게이트 (2026-09-16)

**근거**: plan.md "Phase 4 Implementation Plan" · api-ui-differences.md §J(DIFF-039~046) · ui-design-decisions.md DESIGN-015~018 · contracts/api-contract.md §8 · quickstart.md §D

**중요**: Phase 27의 게이트를 통과하지 못한 항목은 Phase 28~30을 착수하지 않는다. 문서에 endpoint가 있다는 사실만으로 화면을 붙이지 않는다(잘못된 키의 0건이 "이상 없음"으로 읽힘).

**검증 제약**: 이 페이즈의 모든 실측은 **GET만**. 서버 데이터를 생성·수정·삭제하지 않는다. 변경 API 회귀가 필요하면 `window.fetch` 대체 응답으로 한다(Phase 3 선례).

### 기존 완료 항목의 재작업 표시 (ID·완료 이력 보존)

- [~] T108 [US8] **재작업 대상** — `src/features/resource-explorer/components/StatusDonutCard.tsx`·`RoleOverview.tsx`. "분리 카운트 API 없음"(DIFF-038) 전제로 합산 도넛 1장을 만들었으나 `root|role`의 `node-status`·`vm-status` 4 endpoint가 실재한다(DIFF-040). **해소(2026-09-16)**: T203~T204에서 2도넛으로 교체 완료. Phase 3 완료 이력은 보존
- [~] T101 [US5] **부분 재작업 대상** — VM 카테고리 화면. `vm/cpu/summary`·`devices`를 "빈 스키마"(DIFF-037)로 판단해 모니터링 탭만 두었으나 두 endpoint에 실제 스키마가 있다(DIFF-039) → **해소(2026-09-16)**: Phase 29에서 개요 탭 추가 완료
- [~] T104 [US5] **부분 재작업 대상** — `src/pages/observability/ResourceExplorerPage.tsx`의 `vmCategory` 분기가 `['monitoring']` 고정. **해소(2026-09-16)**: T214~T215에서 CPU만 `['overview','monitoring']`로 확장 완료
- [x] T120 완료 유지 — 문서 기재 오류(vm GPU 6→8종, DIFF-037·038 정정)는 2026-09-16 갱신에 반영 완료

### 게이트 작업

- [X] T130 G1 실측 **완료(2026-09-16 로그인 세션, GET만)** — 6종 전부 200, 응답 필드가 §8-1과 일치. 기록: api-contract §10 — 로그인 세션에서 **GET만** 호출해 `root/node-status`·`root/vm-status`·`role/{roleName}/node-status`·`role/{roleName}/vm-status`·`vm/cpu/summary`·`vm/cpu/devices` 6종의 상태코드·응답 필드가 `specs/008-resource-explorer/contracts/api-contract.md` §8-1과 일치하는지 확인하고 결과를 같은 파일 §5 실측 표에 추가
- [X] T131 [P] G1 실측 **완료** — vm/gpu 8 operation **전부 403(빈 본문)**, 문서의 501 표기와 불일치. 화면 문구 정정(T230). 기록: api-contract §10 — 같은 세션에서 `vm/gpu/summary`·`vm/gpu/metrics/trend`·`vm/gpu/instances`·`instances/{id}/summary`·`/allocation`·`/info`·`/metrics/trend` 8 operation의 **실제 상태코드(501 vs 403)** 를 확인하고 `specs/008-resource-explorer/contracts/api-contract.md` §8-4 A-9에 기록
- [ ] T132 [P] G2 확인(A-10) — 알람 `resourceType=gpu`의 `resourceId` 값 규칙을 백엔드에 질의. **추정 호출로 대체 금지**. 답변을 `specs/008-resource-explorer/contracts/api-contract.md` §8-4에 기록
- [ ] T133 [P] G3 확인(B-4) — 트리 `HW_*`(HARDWARE·HW_TEMPERATURE·HW_FAN·HW_POWER·HW_VOLTAGE·HW_HEALTH·HW_EVENTS) ↔ 020 물리 자산 `serverId`(`/api/v1/monitoring/physical/{serverId}`) 대응 규칙 유무를 백엔드에 질의하고 `specs/008-resource-explorer/contracts/api-contract.md` §8-4에 기록
- [ ] T134 G4 확인(Q-7) — 로그/트레이스 서브탭·상세(API 12종·Figma 10:47347)의 008 편입 여부를 사용자에게 확인하고 `specs/008-resource-explorer/api-ui-differences.md` §J에 결정 기록. **결정 전 착수 금지**, 편입 시 DESIGN-019~ 설계 후 별도 태스크 생성

**Checkpoint**: T130 통과분만 Phase 28~30 착수. 미통과 endpoint는 현행 미지원 안내를 그대로 유지한다.

---

## Phase 28: 노드/가상머신 상태 도넛 분리 (US8, Priority: P3)

**Goal**: 전체 자원·역할 화면의 합산 도넛 1장을 Figma 원안대로 "노드 상태"·"가상머신 상태" 2도넛으로 복원한다(DESIGN-016·DIFF-040).

**Independent Test**: 루트·역할 선택 시 status 요청이 각각 2건 나가고, 각 도넛의 범례 카운트 합이 중앙 총계와 일치하며, 캡션에 집계 대상(하이퍼바이저 수 / 물리 호스트 수 / 1세부 가상자원+Tumblebug VM)이 표기된다.

**선행**: T130

- [X] T200 [P] [US8] `src/features/resource-explorer/types/explorer.ts`에 `ResourceStatusDistribution` DTO·ViewModel 타입 추가(`resourceKind`·`totalCount`·`statusCounts[{status,count}]`, `status`는 `RUNNING|ERROR|PENDING|STOP` 유니언) — data-model.md 2026-09-16 절 기준
- [X] T201 [US8] `src/features/resource-explorer/api/resourceExplorerApi.ts`에 `fetchRootNodeStatus`·`fetchRootVmStatus`·`fetchRoleNodeStatus(roleName)`·`fetchRoleVmStatus(roleName)` 추가 + `src/features/resource-explorer/api/resourceExplorerMapper.ts`에 분포 매퍼 추가(서버 버킷 그대로, 응답에 없는 상태를 0으로 만들지 않음)
- [X] T202 [US8] `src/features/resource-explorer/api/resourceExplorerQueries.ts`에 query key 추가 + `src/features/resource-explorer/hooks/useResourceExplorerQueries.ts`에 `useRootStatusQuery`·`useRoleStatusQuery`(kind: node|vm) 추가 — 기존 `useWidgetQuery`·`widgetStatus` 패턴 준수
- [X] T203 [US8] `src/features/resource-explorer/components/StatusDonutCard.tsx` 일반화 — props를 `{title, caption, totalCount, statusCounts, status}`로 교체하고 내부 합산 재계산과 "자원 상태 (노드 + 가상머신 합산)" 하드코딩 제목 제거. 색 매핑(Running 초록·Pending 보라·Stop 회색·Error 빨강)은 유지
- [X] T204 [US8] `src/features/resource-explorer/components/RoleOverview.tsx` — 도넛 1장을 2장으로 교체(root variant는 `root/*-status`, role variant는 `role/{roleName}/*-status`). 총계 캡션은 서버 설명 그대로, `role/summary` 합산 4상태 카드는 그대로 둔다
- [X] T205 [US8] **placeholder·주석 정리** — `src/features/resource-explorer/components/StatusDonutCard.tsx`·`RoleOverview.tsx`의 `RESOURCE-EXPLORER-API-UI-DIFF-009·038`("합산만 제공 → 도넛 1장") 주석을 `DESIGN-016·DIFF-040`으로 교체하고 "분리 API 제공 시 2장으로 복원" 문구 삭제
- [X] T206 [US8] 브라우저 검증(quickstart §D D2) — 루트·역할 각각 status 요청 2건, 범례 합 = 중앙 총계, `totalCount=0` → 빈 도넛 + "집계된 자원이 없습니다", 카드별 독립 오류·재시도 동작. 결과를 `specs/008-resource-explorer/quickstart.md` §D D2에 기록

**Checkpoint**: US8 역할·전체 자원 화면이 2도넛으로 독립 동작. 다른 스토리 영향 없음.

---

## Phase 29: VM CPU 카테고리 개요 탭 (US4, Priority: P2)

**Goal**: VM 하위 CPU 카테고리에 개요 탭(카드 4 + CPU 목록)을 추가한다(DESIGN-015·DIFF-039).

**Independent Test**: 트리에서 VM > CPU 선택 시 탭이 [개요·모니터링]으로 나오고, 개요 진입 요청이 `vm/cpu/summary`·`vm/cpu/devices` 2건이며, 목록 정렬·페이지 변경이 서버 요청으로 나간다.

**선행**: T130 · 트리 `nsId`·`infraId` 필드(B-1) — 미제공 시 대체 응답으로만 검증

- [X] T210 [P] [US4] `src/features/resource-explorer/types/explorer.ts`에 `VmCpuItemViewModel`(`socket`·`vendor`·`model`·`coreCount`·`threadCount`·`collectStatus`) 추가 — `cpuId`·`baseClockGhz`·`lastCollectedAt`은 **응답에 없으므로 만들지 않는다**
- [X] T211 [US4] `src/features/resource-explorer/api/resourceExplorerApi.ts`에 `fetchVmCpuSummary`·`fetchVmCpuDevices`(`roleName? nsId* infraId* nodeId*` + `page`(1-based)·`size`·`sort`) 추가 + `resourceExplorerMapper.ts` 매퍼. 정렬 필드 매핑표 `socket|vendor|model|coreCount|threadCount`를 `resourceExplorerQueries.ts`의 `SORT_FIELDS.vmCpu`에 추가
- [X] T212 [US4] `src/features/resource-explorer/hooks/useResourceExplorerQueries.ts`에 `useVmCpuSummaryQuery`·`useVmCpuDevicesQuery` 추가 — query key에 vm 스코프(`nsId`·`infraId`·`vmId`) 포함
- [X] T213 [US4] `src/features/resource-explorer/components/CpuOverview.tsx` 일반화 — 스코프 prop(`node` | `vm`)으로 쿼리·컬럼 세트 분기. **신규 컴포넌트 생성 금지**(constitution III). VM 컬럼은 소켓·벤더·모델·코어 수·스레드 수·수집 상태 6종, 카드 4종은 기존 `card-cpu-used/io-wait/system/steal.svg` 재사용
- [X] T214 [US4] `src/features/resource-explorer/model/explorerSelection.ts`의 `tabsFor` — `vmCategory` 중 `category === 'cpu'`만 `['overview','monitoring']`, memory·network는 `['monitoring']` 유지
- [X] T215 [US4] `src/pages/observability/ResourceExplorerPage.tsx`의 `vmCategory` 분기 — CPU는 `CpuOverview`(vm 스코프)로 렌더, 그 외는 현행 `MonitoringTab` 유지
- [X] T216 [US4] **placeholder·주석 정리** — `src/features/resource-explorer/api/resourceExplorerApi.ts`의 "RESOURCE-EXPLORER-API-UI-DIFF-037: vm/cpu/summary·devices 빈 스키마 → 미사용"(G 섹션 주석)을 `DIFF-039·DESIGN-015`로 교체하고, 같은 파일 헤더의 범위 주석도 갱신
- [X] T217 [US4] 브라우저 검증(quickstart §D D1) — 개요 진입 2건, 정렬·페이지 서버 요청, `vendor`/`model` null → "-", 0건 빈 문구, 모니터링 탭 회귀 없음. 식별자 필드 미제공 서버에서는 요청 0건 + "식별자 미제공" 유지(DESIGN-001). 결과를 `quickstart.md` §D D1에 기록

**Checkpoint**: US4 VM CPU 개요가 노드 CPU 개요와 동일 골격으로 동작.

---

## Phase 30: 개별 가상머신 알람 탭 (US6, Priority: P2)

**Goal**: VM 선택 화면에 알람 탭을 추가한다(DESIGN-017·DIFF-041). 008은 알람 API를 직접 호출하지 않고 010 패널을 재사용한다(DIFF-017 유지).

**Independent Test**: VM 선택 후 알람 탭에서 010 패널 요청이 `resourceType=vm&resourceId={트리 resourceId}`로 나가고 200이며, URL `tab=alarm`이 복원된다.

**선행**: T130 + T220(실값 검증). 미확인 상태로 탭을 노출하지 않는다.

- [X] T220 [US6] VM `resourceId` 실값 검증 **완료** — 실알람 1건 조회, 존재하지 않는 id는 0건 → 필터 동작 확인 — 로그인 세션에서 `GET /api/v1/monitoring/alarms/histories?roleName=…&resourceType=vm&resourceId={트리 VIRTUAL_MACHINE resourceId}` 200 및 필터 동작 확인 후 `specs/008-resource-explorer/contracts/api-contract.md` §5에 기록. **실패 시 T221~T223 착수 금지**
- [X] T221 [US6] `src/features/resource-explorer/model/explorerSelection.ts`의 `tabsFor` — `vm` kind를 `['overview','monitoring','alarm']`으로 확장
- [X] T222 [US6] `src/pages/observability/ResourceExplorerPage.tsx`의 `vm` 분기 — `AlarmHistoryPanel` scope `{roleName, resourceType:'vm', resourceId: selection.vmId}` 연결, 노드 알람 탭과 동일 배치. 주석 `RESOURCE-EXPLORER-UI-DESIGN-017 · RESOURCE-EXPLORER-API-UI-DIFF-041`
- [X] T223 [US6] 브라우저 검증(quickstart §D D3) — 탭 진입 시 010 패널 요청 파라미터 확인, 0건 시 010 기본 빈 문구, URL `tab=alarm` 복원, 개요·모니터링 탭 회귀 없음. 결과를 `quickstart.md` §D D3에 기록

**Checkpoint**: US6 알람 스코프가 노드·MDC·Namespace·VM 4종으로 확장.

---

## Phase 31: 미지원 안내 정정 · 문서 · 품질 게이트

**Purpose**: 게이트 결과를 화면 문구와 문서에 반영하고 회귀를 확인한다.

- [X] T230 [US4]  `src/features/resource-explorer/components/UnsupportedNotice.tsx`·`src/pages/observability/ResourceExplorerPage.tsx` — T131 결과 반영. `vm/gpu/*`가 **403이면** "구현 전 API입니다" 대신 권한 문구로 교체(원인 오표기 금지), **501이면** 현행 유지. `detail` 문자열의 endpoint 목록을 6종 → 8종으로 정정
- [ ] T231 [P] [US1] T133(B-4) 결과 반영 — 대응 규칙이 없으면 `src/features/resource-explorer/model/explorerSelection.ts`의 `HW_*` → `unsupported('no-api')` 판정에 "물리 자산 식별자 대응 미정의(B-4 확정)" 주석을 남기고 현행 안내 유지. 규칙이 있으면 별도 설계 태스크를 생성한다
- [ ] T232 [P] T132(A-10) 결과 반영 — `resourceId` 규칙이 확정되면 `specs/008-resource-explorer/ui-design-decisions.md` DESIGN-018 보류를 해제하고 GPU 장치 알람 탭 태스크를 추가 생성. 미확정이면 보류 근거를 갱신
- [X] T233 주석 전수 확인 — `grep -rn "DIFF-037\|DIFF-038" src` 0건, `grep -rn "RESOURCE-EXPLORER-UI-DESIGN-01[5-8]" src`로 신규 주석 존재 확인, 코드 내 "빈 스키마"·"분리 API 없음"·"합산만" 잔존 문구 0건
- [X] T234 품질 게이트 — `npx tsc -b`·`npm run lint`·`npm run build` 0 오류(package.json에 실제 존재하는 스크립트만 실행). 자동화 테스트는 이 feature에 미요청 — 검증은 quickstart 수동 절차로 대체한다
- [X] T235 문서 갱신  — `quickstart.md` §D에 D1~D4 실행 결과, `contracts/api-contract.md` §5·§8에 실측, `api-ui-differences.md` §J 판정을 "확정"으로, `ui-design-decisions.md` "구현 상태" 표를 갱신하고 Phase 27의 재작업 표시(T108·T101·T104)를 해소 처리
- [ ] T237 [P] 단위 테스트(T047 승인 시) `src/features/resource-explorer/model/__tests__/explorerSelection.test.ts`·`api/__tests__/resourceExplorerMapper.test.ts` 확장 — `tabsFor`가 vmCategory(cpu)=[overview,monitoring]·(memory|network)=[monitoring]·vm=[overview,monitoring,alarm]를 반환, 상태 분포 매퍼가 응답에 없는 상태 버킷을 생성하지 않음, VM CPU 목록 매퍼가 null vendor/model을 보존. **T047 미승인 시 [ ] 유지**
- [X] T236 완료 보고 — 연동한 endpoint, 정정한 판정(DIFF-039·040·041), 실제 미지원으로 확정된 항목, 미해소로 남은 확인 항목(A-9/A-10/B-4/Q-7 중 잔여)을 구분해 보고

---

## Phase 27~31 Dependencies

- **T130(G1)** → Phase 28·29 전체 / **T130 + T220** → Phase 30 / **T131** → T230 / **T133** → T231 / **T132** → T232 / **T134** → 로그/트레이스 작업 전체(현재 미생성)
- Phase 28 내부: T200 → T201 → T202 → T203 → T204 → T205 → T206
- Phase 29 내부: T210 → T211 → T212 → T213 → T214 → T215 → T216 → T217
- Phase 30 내부: T220 → T221 → T222 → T223
- Phase 31은 Phase 28~30 완료 후(T233·T234는 마지막)

### Parallel Opportunities (Phase 27~31)

- Phase 27: T131 ∥ T132 ∥ T133 (T130 이후, 서로 다른 확인 경로)
- Phase 28 ∥ Phase 29 (다른 파일·다른 스토리). Phase 30은 `explorerSelection.ts`·`ResourceExplorerPage.tsx`를 Phase 29와 공유하므로 **순차**
- T200 ∥ T210 은 같은 파일(`types/explorer.ts`)이라 편집 충돌 주의 — 한쪽 완료 후 진행 권장
- Phase 31: T231 ∥ T232

### Implementation Strategy (Phase 27~31)

MVP = **Phase 27(게이트) + Phase 28**(도넛 2장). Phase 28은 트리 식별자 필드(B-1)에 종속되지 않는 유일한 항목이라 실서버에서 즉시 검증할 수 있다. 이후 Phase 29 → 30 순으로 진행하되, 트리 `nsId`·`infraId` 미제공 상태에서는 대체 응답 검증까지만 하고 "필드 제공 대기"로 표기한다. Phase 31은 게이트 결과가 모두 확정된 뒤 한 번에 처리한다.

---

## Phase 32: Foundational — 트리 `id` 파싱 모듈 (블로킹)

**Purpose**: 가상머신 계열 화면 전체의 차단 사유(조회 식별자 미제공)를 푸는 공통 기반. **이 페이즈가 끝나기 전에는 Phase 33을 시작하지 않는다.**

**근거**: plan.md "Phase 5" · research.md D-57~D-59 · ui-design-decisions.md DESIGN-019 · contracts/api-contract.md §12 · data-model.md "Phase 5"

**검증 제약**: 실측은 **GET만**. 서버 데이터를 생성·수정·삭제하지 않는다.

- [X] T300 **C-2 실측(차단 선행)** — 로그인 세션에서 파싱 값 `nodeGroupId=openstack-nodegroup-01` 로 `GET /api/v1/monitoring/resource-explorer/node-group/summary`·`/top`·`/vms` 호출해 200 확인. `resourceId` 쪽 형태인 `@openstack-nodegroup-01` 도 함께 호출해 어느 쪽을 수용하는지 비교하고, 결과를 `specs/008-resource-explorer/contracts/api-contract.md` §12 "미확인" 표에 기록. **두 형태 모두 실패하면 T303의 NodeGroup 분기를 보류하고 사용자에게 보고**
- [X] T301 `src/features/resource-explorer/model/explorerIdentity.ts` 신규 — `parseTreeId(id): VmTreeIdentity | null`. 접두사(`role`·`vmroot`·`ns`·`infra`·`ng`·`tbvm`·`cat`)와 **세그먼트 수를 함께 검증**하고, 불일치·빈 세그먼트는 `null`. 카테고리는 알려진 트리 `type` enum 접미사만 떼어 부모 id 복원. 파일 상단에 DESIGN-019·api-contract §12 주석과 "계약 외 서버 내부 표현 — 이 파일 밖에서 `id.split(':')` 금지" 명시
- [X] T302 [P] `src/features/resource-explorer/types/explorer.ts` — `VmTreeIdentity`·`IdentitySource`(`'field' | 'parsed'`) 타입 추가 (data-model.md "Phase 5" 기준)
- [X] T303 `src/features/resource-explorer/model/explorerSelection.ts` — 가상머신 계열 식별자 해석을 **필드 우선·파싱 대체**로 교체(`nsNode.nsId ?? parseTreeId(nsNode.id)?.nsId ?? 미지원`). `namespace`·`infra`·`nodeGroup`·`vm`·`vmCategory` variant에 `identitySource` 추가. **물리 노드 계열 분기는 수정하지 않는다**(C-3). 주석 DESIGN-019·D-58
- [X] T304 `src/features/resource-explorer/components/UnsupportedNotice.tsx` — `missing-identifier` 문구에 "트리 `id` 형식이 예상과 달라 식별자를 얻지 못했다"는 경우를 반영(파싱까지 실패한 상태임을 구분). 주석 DESIGN-019
- [~] T305 [P] 단위 테스트 — **T047에서 테스트 러너 미도입 확정** → 파일 미작성. 대신 dev 서버에서 `explorerIdentity` 모듈을 직접 import해 13케이스 검증(quickstart §E E7). 원안: 단위 테스트(T047 승인 시) `src/features/resource-explorer/model/__tests__/explorerIdentity.test.ts` — ① 정상 6종(`role`·`vmroot`·`ns`·`infra`·`ng`·`tbvm`) ② 세그먼트 수 부족/초과 → `null` ③ 빈 세그먼트(`ns:ADMIN:`) → `null` ④ 값에 `:` 포함 시 **틀린 값 대신 `null`** ⑤ 카테고리 중첩(`cat:tbvm:…:CPU`) 부모 복원 ⑥ 알 수 없는 접두사 → `null`. **T047 미승인 시 `[ ]` 유지**

**Checkpoint**: 파싱 모듈이 안전 실패까지 포함해 동작. 화면 변화는 아직 없을 수 있음(실서버 트리 형식에 따라 Phase 33에서 드러남).

---

## Phase 33: 가상머신 계열 화면 개통 (US1 · US2 · US4 · US6)

**Goal**: Phase 3~4에서 구현했으나 "식별자 미제공"으로 대기 중이던 6화면이 실서버 데이터를 실제로 렌더한다.

**Independent Test**: 트리에서 Namespace → Infra → NodeGroup → VM → CPU 순으로 내려가며 각 화면이 계약대로 요청을 보내고 데이터를 표시한다. 종전 "식별자 미제공" 안내가 사라진다.

**선행**: Phase 32 전체 (T300 포함)

- [X] T306 [US1] 트리 선택 문맥 검증 — `src/pages/observability/ResourceExplorerPage.tsx` 경로로 Namespace·Infra·NodeGroup·VM·VM 카테고리를 차례로 선택해 `identitySource='parsed'`로 해석되는지, 헤더 경로·URL(`?node&tab`) 복원이 종전과 같은지 확인(quickstart §E E1~E5 공통 전제)
- [X] T307 [P] [US2] Namespace·Infra 개요 개통 확인 — `namespace/summary`·`namespace/infras`(`nsId`), `infra/summary`·`infra/node-groups`(`nsId`·`infraId`) 요청 발신·카드·목록 렌더. 링크 이동(Infra → NodeGroup) 동작. quickstart §E E1·E2 기록. 주석 대상 `NamespaceOverview.tsx`·`InfraOverview.tsx`
- [X] T308 [US2] NodeGroup 개요 개통 확인 — `node-group/summary`·`top`·`vms` 3건(T300에서 확정한 `nodeGroupId` 형태 사용), 지표 탭 전환 재요청, 상태 필터·검색·정렬·페이지 서버 요청. 미분류(`UNCLASSIFIED`) 항목이 실서버에 나타나면 `id` 형태를 §12 C-1에 기록. quickstart §E E3. 대상 `NodeGroupVmOverview.tsx`
- [X] T309 [P] [US3] VM 개요·모니터링 개통 확인 — `vm/summary`·`vm/info`·`vm/metrics/trend` 3건, interval 변경 시 trend 재요청 1건, 정보 표 11항목. quickstart §E E4. 대상 `VmOverview.tsx`
- [X] T310 [P] [US4] VM CPU 개요 개통 확인 — `vm/cpu/summary`·`vm/cpu/devices` 2건, 카드 4·목록 6컬럼, 정렬(`sort=coreCount,asc`)·페이지 서버 요청, `vendor`/`model` null → "-". Memory·Network는 모니터링 탭만 유지(회귀). quickstart §E E5. 대상 `CpuOverview.tsx`
- [X] T311 [P] [US6] VM 알람 탭 개통 확인 — 010 `AlarmHistoryPanel` 요청이 `resourceType=vm&resourceId={트리 resourceId}` 로 나가고 **실알람이 표시**되는지(§10 실측에서 1건 존재 확인). quickstart §E E6. 대상 `ResourceExplorerPage.tsx` vm 분기

**Checkpoint**: 가상머신 계열 6화면이 실데이터로 동작. 물리 노드 계열·전체 자원·역할 화면은 무변화.

---

## Phase 34: 안전성·회귀·문서

**Purpose**: 파싱이 실패할 때 잘못된 값으로 요청하지 않는지 확인하고, 계약 외 의존 사실을 문서에 남긴다.

- [X] T312 [US1] **안전 실패 검증** — `window.fetch` 대체 응답으로 형식이 어긋난 트리(`ns:ADMIN` 처럼 세그먼트 부족, 값에 `:` 포함, 알 수 없는 접두사)를 주입해 **요청 0건 + "식별자 미제공"** 유지 확인. 부분 파싱 값으로 요청이 나가지 않는지 네트워크 탭으로 확인. quickstart §E E7
- [X] T313 [P] 회귀 검증 — 전체 자원·역할(상태 도넛 2장)·물리 노드 계열 화면의 요청 수·표시 불변, `HW_*`·VM Disk 등 "조회 API 없음" 안내 유지, vm GPU "구현 전 API" 안내 유지. quickstart §E E8
- [X] T314 [P] 파싱 격리 확인 — `grep -rn "split(':')" src/features/resource-explorer src/pages/observability` 결과가 `model/explorerIdentity.ts` 1건인지 확인. 다른 파일에 있으면 모듈로 이동
- [X] T315 품질 게이트 — `npx tsc -b`·`npm run lint`·`npm run build` 0 오류(package.json에 실제 존재하는 스크립트만 실행)
- [X] T316 문서 갱신 — `quickstart.md` §E에 E0~E8 실행 결과 기록, `contracts/api-contract.md` §12의 C-1·C-2를 실측 결과로 확정, `ui-design-decisions.md` DESIGN-019 "구현 상태" 갱신, **B-1 백엔드 요청은 철회하지 않고 "필드 제공 시 파싱 제거" 주석과 함께 유지**
- [X] T317 완료 보고 — 개통된 화면, 파싱으로 얻은 식별자와 서버 필드로 얻은 식별자 구분(`identitySource`), 남은 미확인(C-1·C-3), B-1 유지 사유

---

## Phase 32~34 Dependencies

- **T300(C-2 실측)** → T303의 NodeGroup 분기 → T308. T300 실패 시 NodeGroup만 보류하고 나머지 진행
- T301 → T303 → Phase 33 전체 / T302는 T301·T303과 병렬 가능(다른 파일이나 `types/explorer.ts` 편집 충돌 주의)
- T304는 T303 이후(파싱 실패 경로가 생긴 뒤)
- Phase 33 완료 → Phase 34. T315·T316·T317은 마지막

### Parallel Opportunities (Phase 32~34)

- Phase 32: T302 ∥ T305 (T301 이후)
- Phase 33: T307 ∥ T309 ∥ T310 ∥ T311 (서로 다른 화면·파일). T306은 공통 전제라 먼저, T308은 T300 결과에 종속
- Phase 34: T313 ∥ T314

### Implementation Strategy (Phase 32~34)

**MVP = Phase 32 + T307(Namespace·Infra)**. 파싱 모듈이 동작하는지 가장 얕은 계층(`ns:` 3세그먼트, `infra:` 4세그먼트)에서 먼저 확인한 뒤 깊은 계층으로 내려간다. T300 결과에 따라 NodeGroup(T308)만 분리 보류할 수 있으며, 그 경우에도 VM·VM CPU·VM 알람(T309~T311)은 `tbvm:` 파싱만으로 진행 가능하다.

**중단 조건**: 실서버 트리 `id`가 §12 표와 다른 형태로 오면 파싱을 강행하지 말고 T316에 기록한 뒤 사용자에게 보고한다 — 틀린 식별자로 만든 화면은 "데이터 없음"과 구분되지 않는다.

---

# Phase 6 태스크 (2026-09-17 재조사 → 2026-09-18 분해, **미착수**)

**입력**: [plan.md Phase 6](./plan.md) · [spec.md Phase 6](./spec.md) FR-053~077 · SC-007~012 ·
[contracts/api-contract.md §14](./contracts/api-contract.md) · [contracts/api-query-contract.md §11](./contracts/api-query-contract.md) ·
[ui-design-decisions.md Phase 6](./ui-design-decisions.md) DESIGN-020~031 · [data-model.md Phase 6](./data-model.md) · [quickstart.md §F](./quickstart.md)

**ID 보존**: T001~T317(Phase 1~34)은 완료분이며 **변경하지 않는다**. Phase 6은 **T318부터** 이어 붙인다.
기존 DIFF·DESIGN·A·B·D·Q ID도 폐기 대신 §K-7의 갱신 표에 기록된 방식으로만 개정한다.

**작업 구분 표기**
- **[재작업]** — 이미 구현된 코드가 최신 계약과 어긋나 고치는 것. 동작하던 화면이 대상이므로 **회귀 검증이 반드시 따른다**.
- **[신규]** — 이번 재조사로 처음 생긴 API·화면·필드.

**검증 방식 (2026-09-18 사용자 결정)**: 이 저장소에는 테스트 러너가 없다(`package.json` scripts = `dev`·`build`·`lint`·`preview`, devDependencies에 vitest/jest/testing-library 없음).
**신규 패키지를 추가하지 않고**(헌법 III) Phase 2~5와 동일하게 **quickstart 시나리오 + Chrome MCP 브라우저 검증**으로 수행하며,
순수 함수 단위 확인은 **브라우저 콘솔 직접 호출**로 한다(Phase 5 E7에서 `parseTreeId` 13케이스를 이 방식으로 검증한 선례).

**각 작업의 구성**: 모든 구현 태스크는 ① 근거 문서 ② 타입 변경 ③ 호출부 ④ 담당 검증 태스크를 명시한다.

## 필수 검증 항목 ↔ 태스크 대응 (사용자 지정 9종)

| # | 필수 검증 항목 | 담당 태스크 | quickstart |
|---|---|---|---|
| 1 | 변경 대상 GET 요청이 `nodeId`가 아닌 `vmId`를 전달하는지 | **T324** | F1-1 |
| 2 | `vmId`에 **실제 VM 식별자**가 전달되는지 | **T330** | F0-2·F0-3·F1-3 |
| 3 | 여전히 `nodeId`를 요구하는 API의 회귀 | **T324** | F1-2 |
| 4 | 같은 ID·이름을 가진 **물리/가상 자원의 캐시 분리** | **T352** | F2-8·F2-9·F2-11 |
| 5 | 그룹 → 목록 → 개별 자원 → VM 카테고리 **탐색 흐름** | **T352** | F2-3·F2-5 |
| 6 | 신규 VM 카테고리의 **개요·상세·차트** | **T344** | F3-1~F3-11 |
| 7 | 빠른 그룹·자원·탭 전환 시 **응답 역전** | **T354** | F5-3~F5-6 |
| 8 | 빈 그룹 · 미수집 · 권한 오류 · **부분 실패** | **T355** | F5-1·F5-2·F2-10·F3-8 |
| 9 | 기존 **미지원 안내·요청 차단 로직의 제거** 여부 | **T353** | F4-6~F4-8 |

---

## Phase 35: 계약 정합 (Foundational — 블로킹) ⚠️

**목적**: 현재 코드가 계약에 없는 metric 코드·기간 파라미터로 요청하고 있다. 이를 두고 신규 화면을 붙이면 같은 결함이 11벌 복제된다.

**⚠️ 이 Phase 완료 전에는 어떤 화면 작업도 시작하지 않는다.**

- [X] T318 [재작업] `vmParams()`를 `{roleName, nsId, infraId, vmId}`로 개명. **타입**: `VmScope.vmId` 주석을 `RESOURCE-EXPLORER-API-UI-DIFF-047`로 갱신(값은 순수 id — `resourceId` 원형 아님). **호출부**: `vm/*` 27 GET이 전부 이 함수를 경유하므로 개별 fetch 함수 수정 없음. **`nodePath()` 이하·타 feature·GET 이외는 건드리지 않는다**(FR-054) in `src/features/resource-explorer/api/resourceExplorerApi.ts` (FR-053; 검증 T324)
- [X] T319 [P] [재작업] `CPU_TREND_METRICS`를 계약 9종(`CPU_USED·CPU_IDLE·CPU_USER·CPU_SYSTEM·CPU_IO_WAIT·CPU_NICE·CPU_IRQ·CPU_SOFT_IRQ·CPU_STEAL`)으로 교체하고 `VM_CPU_TREND_METRICS`와 **단일 상수로 통합**. **문서**: DIFF-019 주석을 `RESOURCE-EXPLORER-API-UI-DIFF-049`로 교체 in `src/features/resource-explorer/api/resourceExplorerQueries.ts` (FR-058; D-63; 검증 T324)
- [X] T320 [재작업] **타입**: `TrendPeriod` 판별 유니언(`{mode:'interval'; interval}` / `{mode:'range'; from; to; step}`) 신설하고 기간→`step` 고정표를 **노드 GPU 전용**으로 축소 in `src/features/resource-explorer/model/period.ts` (FR-059; DIFF-050, D-64; 검증 T324)
- [X] T321 [재작업] 노드 trend 5함수(`fetchCpuTrend`·`fetchMemoryTrend`·`fetchNetworkTrend`·`fetchFsTrend`·`fetchFsMountTrend`)를 `interval`로 전환. **`fetchGpuTrend`·`fetchGpuDeviceTrend`는 `from/to/step` 유지**(계약상 유일한 range 모드). **호출부**: `useResourceExplorerQueries`의 해당 훅 시그니처 동반 수정 in `src/features/resource-explorer/api/resourceExplorerApi.ts`·`hooks/useResourceExplorerQueries.ts` (depends on T320; FR-059; 검증 T324)
- [X] T322 [재작업] `MonitoringTab` 기간 UI를 `TrendPeriod.mode`로 분기 — DateField 직접 지정은 `range`(노드 GPU)에서만 렌더하고 `interval`에서는 프리셋 Select만. **동작하지 않는 UI를 노출하지 않는다** in `src/features/resource-explorer/components/MonitoringTab.tsx` (depends on T320; FR-060; 검증 T324)
- [X] T323 [재작업] Query Key에서 노드 카테고리 trend의 `from,to,step`을 `interval`로 교체(노드 GPU만 `from,to,step` 유지). **캐시 무효화**: `invalidateKeyFor`의 노드 카테고리 prefix 불변 확인 in `src/features/resource-explorer/api/resourceExplorerQueries.ts` (depends on T320; api-query-contract §11-4; 검증 T324)
- [X] T324 **[검증 1·3]** 브라우저 — quickstart F1-1·F1-2·F4-1~F4-5. **SC-007**: `vm/*` 요청 query에 `vmId=` 존재·**`nodeId=` 0건**. **SC-009**: 노드 CPU 차트 9장 + 요청에 `from/to/step` **없음**, 노드 GPU 차트에는 **있음**. **회귀(항목 3)**: `…/node/{nodeId}/**` 요청 경로 불변, 노드 Memory·Network·FS 모니터링 정상. 기간 UI가 대상별로 다르게 렌더되는지 확인. **FR-055 확인**: `resourceExplorerMapper.ts` diff 0줄(응답 DTO·ViewModel 무변경) (depends on T318~T323)

**체크포인트**: 기존 화면이 최신 계약으로 정상 동작한다. 이후 Phase는 병렬 가능.

---

## Phase 36: User Story 1 — 식별자 필드 반영과 트리 연결 (Priority: P1)

**목표**: 트리 신규 `vmId` 필드로 VM 식별자 취득을 필드 우선으로 통일하고, 지금까지 성립하지 않던 **목록 행 → 트리 VM 노드** 이동을 연다.

**독립 검증**: VM을 선택하면 실제 VM 식별자로 200이 오고, NodeGroup·노드 목록에서 VM 이름을 눌러 상세로 이동한다.

- [X] T325 [P] [US1] [신규] **타입**: 트리 DTO에 `vmId: string | null` 추가(`nsId`·`infraId`·`nodeGroupId`는 기존 optional 선언 유지). **호출부**: mapper의 트리 항목 변환에 필드 매핑 추가. **문서**: `RESOURCE-EXPLORER-API-UI-DIFF-048` 주석 + 값 형식 미확인(A-12) 명시 in `src/features/resource-explorer/types/explorer.ts`·`api/resourceExplorerMapper.ts` (FR-056; 검증 T330)
- [X] T326 [US1] [재작업] `resolveSelection`의 VM id 취득을 **필드 우선**으로 통일 — `item.vmId ?? parseTreeId(item.id)?.vmId ?? unsupported('missing-identifier')`. 현재의 "VM만 파싱 1순위" 예외(DESIGN-019 보강)를 해소한다. **`vmResourceId`(알람 스코프용 `resourceId` 원형)는 그대로 유지**(DIFF-041) in `src/features/resource-explorer/model/explorerSelection.ts` (depends on T325; FR-056; DESIGN-030; 검증 T330). **선행 권고: T359의 A-12 실측** — 필드값이 `resourceId` 원형이면 이 전환을 중단한다(plan 중단 조건)
- [X] T327 [US1] [재작업] `explorerIdentity.ts` 주석 갱신 — "B-1 충족으로 fallback 전락, **A-12 해소 시 삭제**"와 삭제 조건을 명시. **파일·로직은 삭제하지 않는다**(FR-057) in `src/features/resource-explorer/model/explorerIdentity.ts` (depends on T326; DESIGN-030, D-62)
- [X] T328 [US1] [재작업] `findVmTreeId`의 VM 분기를 **`item.vmId === match.vmId`**로 교체 — 현재 `item.resourceId`(트리 원형)와 목록 `vmId`(순수 id)를 비교해 대응이 어긋난다. **NodeGroup·Infra 분기와 `findTreeIdByResource`(물리 계열)는 변경하지 않는다** in `src/features/resource-explorer/model/explorerSelection.ts` (depends on T325; **선행 권고 T359의 A-12** — 필드값 형식이 다르면 매칭이 실패해 링크가 조용히 사라진다(G1); plan §1.3; DIFF-048; 검증 T330)
- [X] T329 [US1] [신규] 노드 `가상머신` 탭 이름 링크 추가 — `resolveTreeId`를 연결하고 "`vmId` ↔ 트리 `resourceId` 대응이 계약에 없다"는 기존 주석(`NodeVmListTab.tsx:30`)을 DIFF-048 근거로 교체. 매칭 실패 시 링크 대신 텍스트(DIFF-012 규칙) in `src/features/resource-explorer/components/NodeVmListTab.tsx` (depends on T328; **선행 권고 T359의 A-12**(G1); plan §1.3; 검증 T330)
- [X] T330 **[검증 2]** 브라우저 — quickstart F0-2·F0-3·F1-3~F1-7. **실제 VM 식별자 전달**: 트리 `vmId` 필드값이 그대로 요청에 실려 **200**이 오는지(404면 값 체계 불일치). `identitySource === 'field'` 관측. **콘솔 단위 확인**: `parseTreeId` 13케이스 회귀(E7 절차 재사용) + `findVmTreeId`가 `vmId` 기준으로 매칭되는지 직접 호출. **링크(실패 조건)**: NodeGroup VM 목록·노드 가상머신 탭에서 이름이 **링크로 렌더되고 실제로 이동**해야 한다. 텍스트로 떨어지면 **통과가 아니라 A-12 불일치**로 판정하고 T328을 되돌린다. **URL**: `?node={treeId}` 형태 불변 + F5 새로고침 복원 (depends on T325~T329)

**체크포인트**: US1 독립 동작. VM 계열 전 화면이 필드 기반 식별자로 렌더된다.

---

## Phase 37: Foundational — 카테고리 스코프 일반화 (블로킹) ⚠️

**목적**: 노드·VM 응답 스키마가 동형(DIFF-055)이므로 화면을 공유한다. 이 Phase 없이 Phase 38을 시작하면 카테고리 화면을 노드/VM 이중으로 쓰게 된다.

- [X] T331 [신규] **타입**: `CategoryScope` 판별 유니언(`{kind:'node'; nodeId}` / `{kind:'vm'; roleName; nsId; infraId; vmId}`)과 `categoryRequest(scope, category, suffix)` 어댑터 신설 — 카테고리 URL·파라미터를 만드는 **유일한 지점**. **문서**: DESIGN-020 주석 in `src/features/resource-explorer/api/resourceExplorerApi.ts` (FR-063; D-65; 검증 T344)
- [X] T332 [신규] **타입**: `NodeCategory`에 `diskIo·process·serviceStatus·swap·system` 5종, `VmCategoryKind`에 `diskIo·fileSystem·process·serviceStatus·swap·system` 6종, 신규 kind `vmFsMount` 추가. **호출부**: `CATEGORY_BY_TYPE`·`VM_CATEGORY_BY_TYPE` 매핑 확장. **VM 분기에도 마운트 탐지 추가** — 현재 `parentId.type === 'FILE_SYSTEM'` 검사(`explorerSelection.ts:195`)는 물리 분기 안에 있어 VM 경로에서 도달하지 못한다(M2). **`DISK` 단독과 `HW_*` 7종만 `no-api`로 남기고 사유 주석을 DIFF-054로 갱신**(FR-077). ⚠️ **이 태스크만 단독 머지하지 말 것** — 페이지 렌더 분기가 `if/else` + catch-all 구조라, 유니언만 넓히면 신규 카테고리가 오류 없이 **Memory·Network 차트로 조용히 오염된다**(예: Swap 화면에 `VM_NETWORK_TREND_METRICS`). **T345와 같은 커밋으로 처리한다** in `src/features/resource-explorer/model/explorerSelection.ts` (FR-061·062·077; DIFF-051·052·054; 검증 T344·T353)
- [X] T333 [신규] `tabsFor` 확장 — 신규 카테고리 11종·`vmFsMount`는 `['overview','monitoring']`, **Memory·Network는 `['monitoring']` 유지**(요약 API 여전히 없음 — DESIGN-008). 그룹 루트는 T351에서 처리. ⚠️ **`tabsFor` 확장만으로는 화면에 반영되지 않는다** — `vmCategory`는 페이지가 `tabs={['monitoring']}`을 하드코딩해 이 함수를 우회한다(H1). T345에서 `tabs={tabsFor(selection)}`으로 바꿔야 효력이 생긴다 in `src/features/resource-explorer/model/explorerSelection.ts` (depends on T332; api-query-contract §11-3; 검증 T344)
- [X] T334 [P] [신규] **타입**: 신규 카테고리 DTO 13종(`DiskIoSummary`·`DiskIoDeviceListItem`·`Swap*`·`System*`·`SystemInfo*`·`Process*`(+`StateCount`)·`ServiceStatusSummary*`·`ServiceUnitListItem*`) 전 필드 optional + mapper null 보존. **노드·VM 공유**(DIFF-055) in `src/features/resource-explorer/api/resourceExplorerApi.ts`·`api/resourceExplorerMapper.ts` (data-model Phase 6 §3; 검증 T344)
- [X] T335 [P] [신규] 신규 metric 표 5종(Disk I/O 7 · Process 5 · Service Status 3 · Swap 6 · System 5)과 정렬 필드표(계약 description 열거분만) 추가. **정렬 필드를 추측하지 않는다** in `src/features/resource-explorer/api/resourceExplorerQueries.ts` (FR-064; api-contract §14-6; 검증 T344)
- [X] T336 [P] [신규] `formatUptime(seconds)` 추가(`N일 N시간`) — 노드 정보의 `uptimeDays` 포맷과 **공유하지 않는다**(다른 필드·다른 단위) in `src/features/resource-explorer/model/explorerFormat.ts` (DESIGN-023; 검증 T344)
- [X] T337 [신규] 신규 카테고리 API 함수 19종(VM) + 13종(노드)을 `categoryRequest` 경유로 작성. **신규 함수는 처음부터 `vmId`로 작성**(개명 대상 아님). 공통 `apiClient` 사용 — 인증 헤더·401 refresh·`NO_RETRY`(401·403·404·501)는 기존 규약 그대로 in `src/features/resource-explorer/api/resourceExplorerApi.ts` (depends on T331·T334; api-contract §14-1·§14-2; 검증 T344)

**체크포인트**: 카테고리 화면을 스코프 무관하게 작성할 수 있다.

---

## Phase 38: User Story 4·5 — 신규 카테고리 화면 (Priority: P2)

**목표**: 노드 5 + VM 6 = 11 카테고리를 신규 컴포넌트 **5개**로 덮는다(VM File system은 재사용으로 0개).

**독립 검증**: 각 카테고리 선택 시 "조회 API 없음" 안내가 사라지고 개요 카드·목록·차트가 실데이터로 렌더된다.

- [X] T338 [P] [US4] [신규] Disk I/O 화면 — 카드 8(B/s 자동 단위 변환은 DIFF-013 재사용, **지연 `null`→`-`**(0 아님)) + 장치 목록(서버 정렬·페이징, 사용률만 `GaugeCell`) + 모니터링 7 metric + **`device` Select**(기본 "전체 합산" = 파라미터 생략, 합산 방식 보조 문구). **타입**: `CategoryScope` prop만 받는다  **로딩**: 카드 값은 `Skeleton`(기존 `value(text, pending)` 헬퍼 재사용), 목록은 `Table` 로딩, 위젯 단위 독립(DESIGN 공통 로딩 규칙). in `src/features/resource-explorer/components/DiskIoOverview.tsx` (depends on T331·T334·T335; FR-061·062·065·066; DESIGN-021; 검증 T344)
- [X] T339 [P] [US4] [신규] Swap 화면 — 카드 6 + 모니터링 6 metric. `totalGb===0 && usedPercent===null` → `Badge(neutral)` "스왑 미구성" + 사용률 `-`  **로딩**: 카드 값은 `Skeleton`(기존 `value(text, pending)` 헬퍼 재사용), 목록은 `Table` 로딩, 위젯 단위 독립(DESIGN 공통 로딩 규칙). in `src/features/resource-explorer/components/SwapOverview.tsx` (depends on T331·T334; FR-066; DESIGN-022; 검증 T344·T355)
- [X] T340 [P] [US4] [신규] System 화면 — 카드 7(`formatUptime`) + 시스템 정보 표 8행(`collectStatus==='UNAVAILABLE'` → `Badge(warning)` + `-`) + 모니터링 5 metric. **VM에서 이 표와 `vm/info`를 합치지 않는다**(게스트 OS 실측 ↔ Tumblebug 메타)  **로딩**: 카드 값은 `Skeleton`(기존 `value(text, pending)` 헬퍼 재사용), 목록은 `Table` 로딩, 위젯 단위 독립(DESIGN 공통 로딩 규칙). in `src/features/resource-explorer/components/SystemOverview.tsx` (depends on T336; DESIGN-023; 검증 T344)
- [X] T341 [P] [US4] [신규] Process 화면 — 카드 5 + 상태별 칩 목록(**서버 코드 원값** R/S/D/Z/T…, 한글 매핑 금지) + 콜렉터 미탑재 배지(`processCount`·`threadCount` `null` 시) + 모니터링 5 metric. **`StatusStackBar` 재사용 금지**(4버킷 전용, 의미가 다름)  **로딩**: 카드 값은 `Skeleton`(기존 `value(text, pending)` 헬퍼 재사용), 목록은 `Table` 로딩, 위젯 단위 독립(DESIGN 공통 로딩 규칙). in `src/features/resource-explorer/components/ProcessOverview.tsx` (depends on T331·T334; FR-066·067; DESIGN-024, D-67·D-68; 검증 T344·T355)
- [X] T342 [P] [US4] [신규] Service Status 화면 — 카드 6(전 필드 `null` → "systemd 수집 미탑재" 배지 + `-`, `failedCount>0` → `Badge(error)`) + 유닛 목록(서버 `state` Select 5종·`keyword` 검색·정렬 3필드, 상태 `Badge` **원값**) + 모니터링 3 metric  **로딩**: 카드 값은 `Skeleton`(기존 `value(text, pending)` 헬퍼 재사용), 목록은 `Table` 로딩, 위젯 단위 독립(DESIGN 공통 로딩 규칙). in `src/features/resource-explorer/components/ServiceStatusOverview.tsx` (depends on T331·T334·T335; FR-065·067; DESIGN-025; 검증 T344·T355)
- [X] T343 [US4] [재작업] VM File system 재사용 — `FileSystemOverview`·`FileSystemDetail`에 `CategoryScope` 주입, **새 컴포넌트를 만들지 않는다**. 마운트 `mount/summary`·`mount/info`의 **404를 "표본 없음" 빈 상태로 처리**(오류 토스트 없음). 기간이 노드도 `interval`이 되어 FS의 `from/to/step` 분기 소멸 in `src/features/resource-explorer/components/FileSystemOverview.tsx`·`FileSystemDetail.tsx` (depends on T331; FR-063·068; DESIGN-026, D-66; 검증 T344·T355)
- [X] T345 [US4] [재작업] `ResourceExplorerPage` 렌더 분기 — 신규 `nodeCategory`·`vmCategory`·`vmFsMount` 배선. **`case 'nodeCategory'`·`case 'vmCategory'`의 if/else 체인을 `switch (selection.category)` + exhaustive check(`never`)로 교체**하고 `default`는 `UnsupportedNotice`로 떨어뜨린다 — 현재 구조는 미배선 카테고리를 Memory·Network 차트로 **조용히 오염**시킨다(C2). **탭은 `tabs={tabsFor(selection)}`로 교체** — 현재 `tabs={['monitoring']}` 하드코딩이 `tabsFor()`를 우회한다(H1). **`vmGpu` 안내 문구의 "8종"을 7 operation으로 정정**하되 안내 자체는 유지(여전히 501) in `src/pages/observability/ResourceExplorerPage.tsx` (depends on T338~T343; FR-076; DIFF-053; api-query-contract §11-2-1; 검증 T344·T353)
- [X] T344 **[검증 6]** 브라우저 — quickstart F3-1~F3-12. 신규 11 카테고리 각각: **개요** 카드 수가 계약과 일치(Disk I/O 8·Swap 6·System 7·Process 5·Service Status 6·FS 8), **상세/목록** 서버 정렬·페이징·필터가 요청으로 나감(`page` 1-based), **차트** 수 = metric enum 수. **각 카테고리의 차트 제목이 해당 metric enum과 일치하는지 대조** — Swap 화면에 Network 지표가 뜨면 fallback 오염이다(C2). **탭 구성이 `tabsFor()` 결과와 일치**(Memory·Network만 모니터링 단독). **로딩**: 카드 틀 즉시 렌더 + 값만 `Skeleton`, 레이아웃 점프 없음(F3-12). Disk I/O `device` Select 전환 시 `device=` 동반 재요청. Process 상태 칩·systemd 상태가 **서버 원값**. System 가동 시간이 `N일 N시간` (depends on T345)

**체크포인트**: US4·US5 독립 동작.

---

## Phase 39: User Story 8 — 물리 노드 그룹 · 가상머신 그룹 (Priority: P3)

**목표**: `PHYSICAL_ROOT`·`VM_ROOT`에 전용 화면을 붙이고 DESIGN-012(안내 + 역할 목록 재표시)를 폐지한다.

**독립 검증**: 두 그룹을 연속 선택해도 KPI·도넛·목록이 섞이지 않고, 그룹 → 목록 → 개별 자원으로 이동한다.

**Phase 35~38과 독립** — 병렬 진행 가능(그룹 루트는 카테고리·식별자와 무관).

- [X] T346 [US8] [신규] 그룹 루트 API 6종 + **타입** DTO 4종(`PhysicalRootSummary`·`PhysicalRootMdcListItem`·`VmRootSummary`·`VmRootNamespaceListItem`, `ResourceStatusSummary` 포함) — `fetchPhysicalRootSummary`·`NodeStatus`·`Mdcs` / `fetchVmRootSummary`·`VmStatus`·`Namespaces`. 공통 `apiClient`·`PageResponse` 사용 in `src/features/resource-explorer/api/resourceExplorerApi.ts`·`api/resourceExplorerMapper.ts` (DIFF-056·057; api-contract §14-3; 검증 T352)
- [X] T347 [US8] [신규] **캐시 분리** — Query Key에 `physicalRoot`·`vmRoot` 추가하되 **`physical-root`/`vm-root` 계층 리터럴을 필수**로 넣는다. `invalidateKeyFor`에 두 kind 분기 추가 — **`['resource-explorer','role',roleName]`을 반환하면 안 된다**(역할·물리·가상 3화면이 함께 재요청). 두 그룹은 `roleName`만으로 식별되므로 리터럴이 유일한 구분자다 in `src/features/resource-explorer/api/resourceExplorerQueries.ts` (depends on T346; FR-072; DESIGN-031, D-71; 검증 T352)
- [X] T348 [P] [US8] [신규] 물리 노드 그룹 화면 — KPI 3(MDC 수·물리 호스트 수·**"가상자원" 수**) + 상태 카드 4(Pending 보라) + `StatusDonutCard`(노드 상태, 총계=물리 호스트 수) + MDC 목록(`StatusStackBar` 스택바, 이름 → 트리 `MDC` 이동, `keyword`·정렬 3필드·페이징 서버 위임). **라벨 "가상자원"** — Tumblebug VM과 모수가 다르다  **로딩**: 카드 값은 `Skeleton`(기존 `value(text, pending)` 헬퍼 재사용), 목록은 `Table` 로딩, 위젯 단위 독립(DESIGN 공통 로딩 규칙). in `src/features/resource-explorer/components/PhysicalRootOverview.tsx` (depends on T346·T347; FR-069·071; DESIGN-027, D-72; 검증 T352)
- [X] T349 [P] [US8] [신규] 가상머신 그룹 화면 — KPI 3(Namespace 수·Infra 수·**"가상머신" 수**) + 상태 카드 4 + `StatusDonutCard`(총계 = **Tumblebug VM 수**, 부제에 모수 명시) + Namespace 목록(이름 → 트리 `NAMESPACE` 이동, `keyword`는 **이름·nsId 양쪽**, 정렬 3필드)  **로딩**: 카드 값은 `Skeleton`(기존 `value(text, pending)` 헬퍼 재사용), 목록은 `Table` 로딩, 위젯 단위 독립(DESIGN 공통 로딩 규칙). in `src/features/resource-explorer/components/VmRootOverview.tsx` (depends on T346·T347; FR-070·071; DESIGN-028, D-72; 검증 T352)
- [X] T350 [US8] [신규] `tumblebugUnavailable` **부분 성공 경고** — 요약은 KPI 카드 그룹 위 `Badge(warning)`, 목록은 **행 단위** 배지. **값을 숨기거나 오류 상태로 바꾸거나 재시도 버튼을 붙이지 않는다**(요청은 성공했다) in `src/features/resource-explorer/components/VmRootOverview.tsx`·`NamespaceOverview.tsx` (depends on T349; FR-073; DESIGN-029, D-69; 검증 T355)
- [X] T351 [US8] [재작업] `tabsFor`에 `physicalRoot`·`vmRoot` = `['overview']` 반영, `ResourceExplorerPage`의 `GroupRootNotice` 분기를 신규 화면으로 교체, **`GroupRootNotice.tsx` 파일 삭제**(DESIGN-012 폐지). 그룹 루트 404(토큰 역할 불일치)는 **"역할 범위 밖"** 문구로 처리하고 재시도 버튼 없음 — **권한을 단정하지 않는다**(Q-12 미해소) in `src/features/resource-explorer/model/explorerSelection.ts`·`components/GroupRootNotice.tsx`(삭제)·`pages/observability/ResourceExplorerPage.tsx`·`api/resourceExplorerQueries.ts` (depends on T348·T349; FR-069·070·074·075; DIFF-059; 검증 T352·T353·T355)
- [X] T352 **[검증 4·5 · SC-010]** 브라우저 — quickstart F2-1~F2-11. **캐시 분리(항목 4)**: `PHYSICAL_ROOT` → `VM_ROOT` → `PHYSICAL_ROOT` 연속 선택 시 KPI·도넛·목록 섞임 없음, 역할 화면이 그룹 값으로 덮이지 않음, 60초 자동 갱신에서 현재 계층만 재요청. **탐색 흐름(항목 5)**: 그룹 → MDC/Namespace 목록 행 클릭 → 개별 자원 → VM 카테고리까지 연속 이동. 목록 정렬·검색·페이지가 서버 요청으로 나감 (depends on T346~T351)

**체크포인트**: US8 독립 동작. 기존 역할·MDC·Namespace·Infra·NodeGroup 화면은 **대체되지 않고 그대로**(FR-074).

---

## Phase 40: 검증 · 회귀 · 실측 (Polish & Cross-Cutting)

- [X] T353 **[검증 9 · SC-008]** 브라우저 — quickstart F4-6~F4-8. **미지원 안내·요청 차단 제거 확인**: 신규 11 카테고리에서 "조회 API 없음" 안내가 **사라지고** 요청이 나간다. **잔존해야 하는 것**: 트리 `DISK` 단독·`HW_*` 7종은 요청 0건 + "조회 API 없음" 유지, VM `GPU_GROUP`/`GPU_DEVICE`는 요청 0건 + "구현 전 API"(문구의 operation 수 **7**). `GroupRootNotice`가 더는 렌더되지 않음 (depends on T345·T351)
- [X] T354 **[검증 7]** 브라우저 — quickstart F5-3~F5-6. **응답 역전**: VM A 선택 직후 곧바로 VM B 선택 시 B 데이터만 표시(이전 요청 abort + 키 분리), Disk I/O `device` 필터 빠른 연속 전환 시 마지막 선택 장치 데이터, 목록 정렬·페이지 연속 전환 시 이전 응답으로 되돌아가지 않음, 그룹↔자원↔탭 빠른 전환. **비활성 탭 요청 0건**(활성 자원·탭 중심 조회). **`placeholderData`/`keepPreviousData`가 어디에도 추가되지 않았는지 코드 확인** (depends on T344·T352)
- [X] T355 **[검증 8]** 브라우저 — quickstart F5-1·F5-2·F2-10·F3-8·F3-9. **빈 그룹**: 자원 0건 그룹에서 스택바 0/0/0/0·목록 빈 상태(오류 아님). **미수집**: `null`→`-` / 콜렉터 미탑재→배지+`-` / 값 0→`0` / 빈 시리즈→차트 유지+"수집 데이터 없음" **네 가지가 서로 다르게 보임**(SC-011). **권한 오류**: 타 역할 그룹 404 → "역할 범위 밖"(권한 단정 없음). **부분 실패**: `window.fetch` 대체 응답으로 한 위젯만 실패시켜 **그 위젯만** 오류+재시도, 나머지 정상 / `tumblebugUnavailable:true` 주입 시 **값 유지 + 경고 배지**, 오류 화면·재시도 버튼 없음 (depends on T344·T350·T351)
- [X] T356 **[회귀]** 브라우저 — [quickstart.md](./quickstart.md) §F F4-9·F4-10. 기존 화면 무결: 전체 자원·역할·MDC·개별 노드·Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람 10화면이 종전대로 동작, 상태 도넛 2장(루트·역할) 유지, 수집 서비스 목록 유지. **표본 없어 미수행한 항목은 "표본 없음 — 미수행"으로 기록**하고 미지원으로 적지 않는다 (depends on T324·T330·T344·T352)
- [X] T357 TypeScript · ESLint · production build — `package.json` 실제 scripts만 사용(`npm run lint`·`npm run build`). **존재하지 않는 `npm test`를 실행하지 않는다** (depends on T318~T352)
- [X] T358 **[SC-012]** 주석 ID 전수 확인 — `grep -rn "RESOURCE-EXPLORER-API-UI-DIFF-0\(4[7-9]\|5[0-9]\|60\)" src` · `grep -rn "RESOURCE-EXPLORER-UI-DESIGN-0\(2[0-9]\|3[01]\)" src`. api-query-contract §11-7의 지정 위치와 대조해 누락 파일이 없는지 확인 (depends on T318~T352)
- [X] T359 **[실측]** 로그인 세션 GET만(서버 변경 0) — quickstart F0 + api-contract §14-7 순서: **A-12**(트리 `vmId`·`nsId`·`infraId`·`nodeGroupId` 값 형식) → **A-11**(신규 25 endpoint 실응답 200) → **B-6**(노드 CPU 구 metric·구 기간 파라미터 과도기 호환) → **DIFF-059/Q-12**(그룹 404) → **A-13**(vm GPU 501 여부). **T326보다 먼저 수행 권고** — 결과가 전환 방향을 바꾼다
- [X] T360 T359 결과를 문서에 기록 — [contracts/api-contract.md](./contracts/api-contract.md) §14 "실측" 열, [api-ui-differences.md](./api-ui-differences.md) §K-6(A-11~13·B-6·Q-12), [quickstart.md](./quickstart.md) §F 실행 기록 절 추가 (depends on T359)
- [X] T361 → **Phase 41로 이관·세분화**. T359 실측으로 A-12가 해소돼(트리 `vmId` = 순수 id) 조건이 충족됐고, 삭제 작업을 T361~T365로 분해했다 — 아래 Phase 41 참조

---

## Phase 35~40 Dependencies

### Phase 의존

- **Phase 35(T318~T324)는 블로킹** — 현재 코드가 계약과 어긋나 있어, 이를 두고 신규 화면을 붙이면 같은 오류가 11벌 복제된다.
- **Phase 37(T331~T337)은 Phase 38의 전제** — 스코프 어댑터·유니언·DTO가 없으면 카테고리 화면을 노드/VM 이중으로 쓰게 된다.
- **Phase 36(US1)과 Phase 39(US8)는 서로 독립**이며 Phase 35 이후 병렬 가능.
- **Phase 39는 Phase 36~38과도 독립** — 그룹 루트는 식별자·카테고리와 무관하다.
- **T359(실측)는 다른 모든 태스크와 독립적으로 가장 먼저** 수행하는 편이 낫다 — A-12 결과가 T326의 전환 방향을 바꾼다.

### User Story 의존

- **US1(Phase 36, P1)**: Phase 35 완료 후 시작. 다른 스토리에 의존하지 않는다.
- **US4·US5(Phase 38, P2)**: Phase 35 + Phase 37 완료 후 시작. US1과 독립적으로 검증 가능(물리 노드 카테고리는 식별자 변경과 무관).
- **US8(Phase 39, P3)**: Phase 35 완료 후 시작. **US1·US4와 완전 독립**.

### 병렬 기회

- Phase 35: T319(metric 표)는 T318·T320과 다른 관심사라 `[P]`.
- Phase 36: T325는 `[P]`(타입·mapper 단독). T326~T329는 같은 파일을 만져 순차.
- Phase 37: T334·T335·T336이 서로 다른 파일이라 `[P]`.
- Phase 38: **T338~T342 5개 화면이 전부 `[P]`** — 서로 다른 파일, 의존 없음. 가장 큰 병렬 구간.
- **Phase 38 순서 주의**: 5개 화면 → **T345(페이지 배선)** → **T344(검증)**. 배선 없이는 화면이 렌더되지 않아 검증이 불가능하다. T332(유니언 확장)는 T345와 같은 커밋이어야 한다(C2).
- Phase 39: T348·T349가 `[P]`.

### 병렬 실행 예시 (Phase 38)

```
# Phase 37 완료 후 5개 카테고리 화면을 동시에:
T338 DiskIoOverview.tsx
T339 SwapOverview.tsx
T340 SystemOverview.tsx
T341 ProcessOverview.tsx
T342 ServiceStatusOverview.tsx
```

---

## 구현 전략

### MVP = Phase 35 + Phase 39

계약 드리프트 수정(**기존 화면 복구**)과 그룹 루트 2화면이 가장 작고 서로 독립적인 가치 단위다.
Phase 35만으로도 "노드 CPU 모니터링이 계약에 없는 코드로 요청하던" 문제가 해소되므로 **단독 배포 가치가 있다**.

### 증분 전달

1. **T359 실측** → A-12 확인 (방향 결정)
2. **Phase 35** → 기존 화면 계약 정합 → T324 검증 → 배포 가능
3. **Phase 39** → 그룹 루트 2화면 → T352 검증 → 배포 가능 (Phase 36~38과 무관)
4. **Phase 36** → 식별자·링크 → T330 검증 → 배포 가능
5. **Phase 37 + 38** → 신규 카테고리 11종 → T344 검증 → 배포 가능
6. **Phase 40** → 교차 검증(T353~T356) + 정리(T357~T361)

### 중단 조건

- **T359에서 트리 `vmId`가 `resourceId` 원형으로 확인되면 T326의 "필드 우선" 전환을 중단**하고 파싱 1순위를 유지한 채 보고한다 — 틀린 식별자로 만든 화면은 "데이터 없음"과 구분되지 않는다(Phase 5 중단 조건 승계).
- **T359에서 신규 endpoint가 403이면** 미매핑·권한 거부·미구현을 구분할 수 없으므로(§11) 화면을 "구현 전"으로 단정하지 말고 백엔드에 확인한다.
- 물리 노드 표본이 없어 수행 못 한 검증은 **"표본 없음 — 미수행"**으로 기록하고 **미지원으로 적지 않는다**.

## 주의

- `[P]` = 서로 다른 파일, 의존 없음. `[USn]` = spec.md User Story 대응.
- **T001~T317은 완료분이므로 수정하지 않는다.** Phase 6에서 기존 코드를 고치는 것은 `[재작업]` 표기된 태스크뿐이며, 그 대상은 전부 계약 변경에 따른 것이다.
- 모든 구현 태스크의 주석에 관련 ID를 **완전 표기**로 남긴다(`RESOURCE-EXPLORER-API-UI-DIFF-0NN` / `RESOURCE-EXPLORER-UI-DESIGN-0NN`) — 위치는 api-query-contract §11-7.
- 이번 범위는 **GET 전용**이라 변경 토스트(`mutationToast`) 대상이 없다. 공통 토스트 계약은 건드리지 않는다.
- 신규 패키지 0 · 신규 innogrid 컴포넌트 0(전부 기존 사용 실적 있는 `Table`·`Select`·`Badge`·`LineChart`).

---

# Phase 41~44 태스크 (2026-09-18 실측 후속)

**입력**: [plan.md Phase 7](./plan.md) · [quickstart.md §F 실측 기록](./quickstart.md) · [api-ui-differences.md §K-8](./api-ui-differences.md)

**ID 보존**: T001~T360은 완료분이며 변경하지 않는다. `T361`은 plan·quickstart에서 "파싱 모듈 제거"로 참조되므로 **그 의미를 유지**한다.

**전제**: Phase 6 게이트 G1~G3가 실측으로 해소됐고 **되돌릴 구현은 없다**(중단 조건 미발생).
남은 것은 ① 잠금 해제된 정리 작업 1묶음 ② 외부 조건 대기 검증 ③ 범위 밖 인계다.

**검증 방식**: 2026-09-18 사용자 결정대로 테스트 러너를 추가하지 않고 **quickstart 시나리오 + Chrome MCP**로 수행한다.
순수 함수는 브라우저 콘솔 직접 호출(Phase 5 E7 선례).

---

## Phase 41: User Story 1 — 트리 식별자 파싱 제거 (Priority: P1) 🎯 지금 가능

**목표**: A-12 해소로 존재 이유를 잃은 `parseTreeId` fallback과 `identitySource` 추적을 제거해, 계약에 없는 트리 `id` 문법 의존을 끊는다.

**독립 검증**: VM 계열 6화면(Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람)이 `identitySource` 없이 실데이터로 동작한다.

**⚠️ 안전망 제거이므로 사용자 승인 후 착수한다.** 근거: 실측 트리에서 `NAMESPACE.nsId`·`INFRA.infraId`·`NODE_GROUP.nodeGroupId`·`VIRTUAL_MACHINE.vmId`가 전부 순수 id로 제공됨(quickstart §F A-12).

- [X] T361 [US1] 식별자 취득을 **필드 단독**으로 전환 — `resolveSelection`의 `pick()`·`sources`·`identityOf()`·`source()` 제거하고 `nsNode.nsId`·`infraNode.infraId`·`item.nodeGroupId`·`vmNode.vmId`를 직접 읽는다. 필드 부재 시 종전대로 `unsupported('missing-identifier')`(방어 유지). **`vmResourceId`(알람 스코프용 `resourceId` 원형)는 그대로 둔다** — 이원화는 폐지 대상이 아니다(DIFF-041) in `src/features/resource-explorer/model/explorerSelection.ts` (depends on 사용자 승인; DESIGN-030, quickstart §F A-12; 검증 T365)
- [X] T362 [US1] `parseTreeId` 파싱 모듈 삭제 — 파일 제거 후 참조 0건 확인(`grep -rn "parseTreeId\|explorerIdentity" src`) in `src/features/resource-explorer/model/explorerIdentity.ts`(삭제) (depends on T361; 검증 T365)
- [X] T363 [P] [US1] `IdentitySource` 타입과 `ExplorerSelection` 5 kind(`namespace`·`infra`·`nodeGroup`·`vm`·`vmCategory`)의 `identitySource` 필드 제거 in `src/features/resource-explorer/types/explorer.ts`·`src/features/resource-explorer/model/explorerSelection.ts` (depends on T361; 검증 T365)
- [X] T364 [P] [US1] 문서 갱신 — [ui-design-decisions.md](./ui-design-decisions.md) DESIGN-019·030 상태를 "해소(모듈 삭제)"로, [contracts/api-contract.md](./contracts/api-contract.md) §12(트리 `id` 문법)에 "구현 의존 없음 — 참고용 기록" 명시, [api-ui-differences.md](./api-ui-differences.md) §K-2의 DIFF-031·DESIGN-019 행을 "해소"로 갱신 (depends on T361)
- [X] T365 [US1] 검증 — 콘솔에서 `resolveSelection`이 VM 계열 6 kind를 필드만으로 해석하는지 확인(`identitySource` 키 부재) + 브라우저에서 Namespace·Infra·NodeGroup·VM·VM CPU·VM 알람 6화면 실데이터 렌더 + `grep -rn "identitySource" src` 0건. TypeScript·ESLint·build 통과 per [quickstart.md](./quickstart.md) §F (depends on T361~T364)

**체크포인트**: 계약에 없는 트리 `id` 문법에 대한 코드 의존이 0이 된다.

---

## Phase 42: 물리 노드 계열 검증 (표본 대기) ⏸

**목표**: 구현은 끝났으나 **트리에 물리 노드가 0건**이어서 실데이터로 확인하지 못한 화면을 검증한다.

**대기 조건**: 트리에 `PHYSICAL_ROOT`·`MDC`·`PHYSICAL_HOST`가 1건 이상 나타날 것. 현재 `physical-root/summary`가 `mdcCount:0, nodeCount:0`이다.

**현재 확보한 근거**: 노드 5종 신규 카테고리 라우트는 404(`"노드를 찾을 수 없습니다"`)로 **매핑 확인됨** — 구현이 틀렸을 가능성은 낮다.

- [ ] T366 [US3] 노드 하위 카테고리 10종 개요·목록 실데이터 — CPU·Memory·Network·File system·GPU + 신규 Disk I/O·Process·Service Status·Swap·System. 카드 수·목록 컬럼이 계약과 일치하는지, 미수집(`-`)·값 0·콜렉터 미탑재 배지가 구분되는지 per [quickstart.md](./quickstart.md) §F F3-1~F3-11 (표본 대기)
- [ ] T367 [US5] 노드 CPU 모니터링 9차트 + 기간 `interval` — 요청에 `from`/`to`/`step`이 없고 DateField가 렌더되지 않는지. 구 metric(`CPU_USAGE`)이 403임은 확인됨 per [quickstart.md](./quickstart.md) §F F4-1·F4-3 (표본 대기)
- [X] T368 [US5] 노드 GPU 모니터링 — `from/to/step` 전송 + **DateField 렌더**(유일한 `range` 모드). **2026-09-18 대체 응답으로 검증 완료**(quickstart §F-2): 그룹·개별 모두 `?from,metric,step,to` + DateField 렌더, 차트 6종·상태 패널·GPU 목록 정상. Phase 6 `interval` 전환에 휩쓸리지 않음 확인. **실서버 실데이터는 GPU 장착 노드 표본 대기**(T366과 함께) per [quickstart.md](./quickstart.md) §F-2
- [ ] T369 [US2] MDC 화면 실데이터 — KPI 5·Top 5 지표 탭 전환 재조회·노드 목록 서버 필터/검색/정렬 per [quickstart.md](./quickstart.md) §B (표본 대기)
- [ ] T370 [US8] 물리 노드 그룹 화면 실데이터 — KPI 3(**"가상자원" 라벨**)·상태 카드 4·노드 도넛·MDC 목록 스택바·이름 클릭 → 트리 `MDC` 이동 per [quickstart.md](./quickstart.md) §F F2-1~F2-4 (표본 대기)
- [ ] T371 [US3] **A-2 확정** — 노드 조회 식별자가 트리 `PHYSICAL_HOST.resourceId`인지 실측. 마운트 `resourceId`=mountPath, GPU `resourceId`=gpuId 가정도 함께 확인하고 결과를 [contracts/api-contract.md](./contracts/api-contract.md) §6에 기록 (표본 대기)

**체크포인트**: Phase 6 구현의 물리 노드 측 공백이 닫힌다. 표본이 없으면 "표본 없음 — 미수행"으로 기록하고 미지원으로 적지 않는다.

---

## Phase 43: 잔여 확인 (외부 조건 대기) ⏸

- [ ] T372 [US8] **Q-12 잔여** — 단일 역할 계정으로 "토큰 역할이 아닌 역할"의 그룹 루트 404 재현. 2026-09-18 토큰은 `ADMIN,USER`를 모두 보유해 재현 불가였고, 미존재 역할 404 + 서버 message(`역할을 찾을 수 없습니다: NOPE`)는 확인 완료. 결과를 [api-ui-differences.md](./api-ui-differences.md) §K-8에 기록 (단일 역할 계정 대기)
- [ ] T373 [US4] **`vmFsMount` 경로 검증** — VM `FILE_SYSTEM`에 마운트 자식이 있는 표본에서 마운트 선택 → 노드 FS 화면 재사용 동작 + 표본 없는 마운트의 404가 "표본 없음" 빈 상태로 처리되는지. 2026-09-18 표본의 `FILE_SYSTEM`은 자식이 없었다 per [quickstart.md](./quickstart.md) §F F3-10 (표본 대기)
- [ ] T374 **Q-13 레이아웃 사후 승인** — 신규 13화면(카테고리 11 + 그룹 루트 2)의 카드 구성·라벨·빈 상태를 사용자가 검토하고, 변경 요청이 있으면 [ui-design-decisions.md](./ui-design-decisions.md) DESIGN-021~028에 반영 (사용자 검토 대기)

---

## Phase 44: 범위 밖 인계

- [ ] T375 **003 GPU 대시보드 신규 endpoint 3종 인계** — `GET /api/v1/dashboards/gpu/filter-options` · `GET|PUT /api/v1/dashboards/gpu/thresholds`. 2026-09-17→18 사이 Swagger에 추가됐고 **008 범위가 아니라 연동하지 않았다**. `PUT`이 있어 변경 작업 토스트 계약(`meta.toast`, specs/025) 검토가 필요하다 — 003 담당에게 전달하고 [api-ui-differences.md](./api-ui-differences.md) §K-8 하단에 인계 기록 (008 완료 조건 아님). **2026-09-18 재조사에서 이 태그가 `vmId` 필터를 받아 VM GPU 대안 API가 될 수 있음이 드러났다**(§K-9) — 인계 시 함께 전달한다
- [ ] T376 [US4] **A-14 확정** — `dashboards/gpu/filter-options`의 `vms[].id`가 트리 `VIRTUAL_MACHINE.vmId`와 같은 식별 체계인지 대조. 2026-09-18 실측에서 이 환경에 GPU 장착 VM이 0건(`vms:[]`, `compute/gpu` 전 지표 0.0)이라 판정 불가였다. 결과를 [api-ui-differences.md](./api-ui-differences.md) §K-9에 기록 (**GPU 장착 VM 표본 대기**)
- [X] T377 **Q-14 결정 = 옵션 1(차용) — 구현 완료(2026-09-18)** — VM `GPU_GROUP`에 `dashboards/gpu` 집계 API를 차용해 개요(카드 6 + GPU 할당 단위 목록) + 모니터링(metric 4종) 화면을 신설했다. 003 DTO·fetch 재사용, 출처·한계 배너 상시 표시, query key `gpu-aggregate` 분리. `GPU_DEVICE`는 안내 유지 in `src/features/resource-explorer/api/vmGpuAggregateApi.ts`·`components/VmGpuAggregateOverview.tsx` (DESIGN-032; A-14 미검증은 배너로 노출)

---

## Phase 41~44 Dependencies

### Phase 의존

- **Phase 41만 지금 착수 가능**하다(사용자 승인 필요). Phase 42~43은 전부 외부 조건(표본·계정·사용자) 대기다.
- Phase 41 내부: T361 → T362 (파일 삭제는 참조 제거 후) · T363·T364는 T361 이후 `[P]` · T365는 전부 완료 후.
- **Phase 42~44는 Phase 41과 독립**이다. 물리 노드 표본이 먼저 들어오면 Phase 41 없이 Phase 42를 먼저 해도 된다.
- T366~T371은 서로 **독립 병렬**(표본만 확보되면 동시 수행 가능).

### User Story 의존

- **US1(Phase 41, P1)**: 다른 스토리에 의존하지 않는다. VM 계열 식별자 경로만 건드린다.
- **US2·US3·US5·US8(Phase 42)**: 서로 독립. 같은 표본을 공유할 뿐이다.
- **US4(T373)**: US1과 독립(마운트 경로는 카테고리 해석과 별개).

### 병렬 기회

- Phase 41: T363·T364가 `[P]`(서로 다른 파일·문서).
- Phase 42: T366~T371 **6개 전부 병렬** — 표본 확보 시 가장 큰 병렬 구간.

---

## 구현 전략

### 지금 할 수 있는 것 = Phase 41 뿐

승인만 있으면 T361~T365를 한 번에 끝낼 수 있다(파일 3개 수정 + 1개 삭제 + 문서 3개 + 검증).
**되돌림 비용이 낮다** — A-12가 실측으로 확정돼 fallback이 도달하지 않음을 알고 있고, 문제가 생기면 커밋 하나를 되돌리면 된다.

### 대기 중인 것

| 대기 조건 | 풀리면 수행 |
|---|---|
| 물리 노드 표본 1건 | T366·T367·T369·T370·T371 (5개 병렬) |
| GPU 장착 노드 | T368 |
| 단일 역할 계정 | T372 |
| 마운트 자식 있는 트리 | T373 |
| 사용자 검토 | T374 |
| 003 담당 전달 | T375 |

### 중단 조건

- T361 착수 후 VM 계열 화면에서 `missing-identifier`가 나타나면 **즉시 되돌린다.** 실측에서 모든 필드가 확인됐으므로 이 경우는 트리 응답 변경을 뜻하며, 파싱 복원이 아니라 **백엔드 확인**이 먼저다.
- T366~T371에서 표본이 여전히 없으면 **"표본 없음 — 미수행"**으로 기록하고 미지원으로 적지 않는다(§11 판정 규칙).

---

## Phase 6 이전 미완료 태스크 (이월 — 이번 분해 범위 밖)

아래는 Phase 4~5에서 넘어온 항목으로, 이번 실측과 무관하게 남아 있다.

| 태스크 | 내용 | 상태 |
|---|---|---|
| T054 · T058 · T085 · T237 | 단위 테스트(T047 승인 시) | **2026-09-18 사용자 결정으로 브라우저 검증 채택** — 테스트 러너 미도입. T047 재승인 없이는 착수하지 않는다 |
| T132 · T232 | A-10 — GPU 장치 알람 `resourceType=gpu`의 `resourceId` 값 규칙 | 미해소(백엔드 확인) |
| T133 · T231 | B-4 — 트리 `HW_*` ↔ 020 물리 자산 `serverId` 대응 | 미해소(백엔드 확인). 물리 노드 표본 없어 판단 불가도 겹친다 |
| T134 | Q-7 — 로그/트레이스 서브탭·상세(API 12종·Figma 정의됨) | 사용자 범위 결정 대기 |

## 주의

- `[P]` = 서로 다른 파일, 의존 없음. `[USn]` = spec.md User Story 대응.
- **T001~T360은 완료분이므로 수정하지 않는다.** Phase 41의 `[재작업]`은 T361·T363(기존 코드 정리)뿐이다.
- 신규 패키지·신규 innogrid 컴포넌트 도입 없음. 이번 범위는 **삭제와 검증**이다.
