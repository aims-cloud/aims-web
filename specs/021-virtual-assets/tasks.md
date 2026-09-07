# Tasks: 가상화 자산 UI (021-virtual-assets)

**Input**: Design documents from `/specs/021-virtual-assets/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/virtual-asset-repository.md, contracts/ui-contract.md, quickstart.md

**Tests**: 테스트 러너 미구성 — 자동 테스트 태스크 없음. 검증은 quickstart 수동 시나리오 + lint/build + 금지 사항 grep.

**Organization**: 사용자 스토리별 Phase. 파일은 한 번 생성 후 후속 스토리에서 확장한다(같은 파일 태스크는 [P] 불가).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 서로 다른 파일 + 미완료 태스크에 의존 없음
- **[Story]**: US1 목록 조회 · US2 분류 필터·검색 · US3 상위 행 펼침 · US4 정렬·페이지네이션·새로고침
- 모든 경로는 저장소 루트 기준

## Path Conventions

- `src/features/virtual-assets/{types,model,repository,components}/`, `src/pages/`, `src/app/router.tsx`
- 참조 패턴: `src/features/physical-assets/**`, `src/pages/PhysicalAssetPage.tsx` (읽기 전용, 수정 금지)

---

## Phase 1: Setup (조사 확인)

**Purpose**: research.md의 판정을 구현 직전에 재확인한다. 새 조사가 아닌 확인 작업.

- [X] T001 research.md R-1(Figma 13:165788 판독)과 R-2(innogrid-ui 검증 표)를 읽고, `node_modules/@innogrid/ui/dist/components/table/type.d.ts`에서 `customState`·`getRowCanExpand`·`renderSubComponent`·`emptyMessage`, `dist/components/table/components/**/ExpandCellButton.d.ts`의 `onClick?: (row) => void`, `dist/components/badge/Badge.d.ts`의 color union이 research와 일치함을 확인한다. 불일치 시 research.md를 먼저 갱신한다(코드 작성 전).
- [X] T002 [P] `src/features/physical-assets/components/PhysicalAssetTable.tsx`(expandedId·customState·pageResetKey 처리), `PhysicalAssetSubTable.tsx`, `PhysicalAssetToolbar.tsx`, `src/pages/PhysicalAssetPage.tsx`를 읽어 승계할 패턴을 확인한다(수정 없음).

---

## Phase 2: Foundational (모든 스토리의 선행 조건)

**Purpose**: 타입·데이터 접근·순수 함수·컬럼 정의. UI 없음.

**⚠️ CRITICAL**: 이 Phase 완료 전 스토리 작업 시작 금지

- [X] T003 `src/features/virtual-assets/types/virtualAsset.ts` 생성 — data-model.md §1~3 그대로: `VirtualizationAssetCategory = 'server' | 'desktop'`, `VirtualServerSystemStatus = 'active' | 'inactive' | 'error'`, `VirtualServer { id, name, alias, systemStatus, ipAddresses: string[], cluster, datastores: string[] }`, `VirtualizationAsset { id, category, deploymentDomain, hostName, alias, serialNumber, virtualServerCount, datastoreCount, vCore, allocatedCore, virtualServers: VirtualServer[] }`. export type만. (의존: T001)
- [X] T004 `src/features/virtual-assets/model/virtualAssetFilters.ts` 생성 — contracts/ui-contract.md §5: `SearchField`, `SEARCH_FIELD_OPTIONS`(호스트명·별칭·시리얼 넘버, 기본 hostName), `CategoryFilter = 'all' | VirtualizationAssetCategory`, `CATEGORY_LABELS: Record<VirtualizationAssetCategory, string>`(server→'서버 가상화', desktop→'데스크톱 가상화'), `CATEGORY_ALL_OPTION`, `categoryOptions(assets)`(전체 + 등장 순서 고유 category), `filterVirtualAssets(assets, category, field, keyword)`(trim·toLowerCase·includes, 상위 필드만, AND). React import 없음. (의존: T003)
- [X] T005 [P] `src/features/virtual-assets/repository/virtualAssetRepository.ts` 생성 — contracts/virtual-asset-repository.md C-1: `export interface VirtualAssetRepository { list(): VirtualizationAsset[]; subscribe(listener: () => void): () => void }`. (의존: T003)
- [X] T006 `src/features/virtual-assets/repository/fixtureVirtualAssetRepository.ts` 생성 — C-2 + data-model.md §6: 헬퍼 `asset(input: Omit<VirtualizationAsset, 'virtualServerCount'>)`가 `virtualServerCount: input.virtualServers.length`를 파생. 상위 12건(`vasset-01`~`vasset-12`; server 8·desktop 4; vCenter/OpenStack 혼합; 자식 0건 행 ≥3; 자식 1~5건 행 ≥6), 하위 id `vs-<nn>-<mm>`, 상태 active 다수 + inactive·error 각 ≥1, IPv4+IPv6 2개 IP 행 ≥1, 데이터스토어 2개 이상 행 ≥1, 별칭·시리얼에만 있는 고유 검색 토큰 포함. `export const fixtureVirtualAssetRepository: VirtualAssetRepository = { list: () => VIRTUAL_ASSETS, subscribe: () => () => {} }`. 배열 자체는 export하지 않음. Math.random·Date·URL 금지. (의존: T005)
- [X] T007 [P] `src/features/virtual-assets/model/virtualAssetColumns.ts` 생성 — research R-3h·ui-contract §3·§4: `VIRTUAL_ASSET_COLUMNS: ColDef<VirtualizationAsset>[]` 8개(accessorKey deploymentDomain/hostName/alias/serialNumber/virtualServerCount/datastoreCount/vCore/allocatedCore, header 문자열; 확장 컬럼은 여기 두지 않음). `SYSTEM_STATUS_LABELS`(Active/Inactive/Error), `SYSTEM_STATUS_COLORS: Record<VirtualServerSystemStatus, BadgeProps['color']>`(important/neutral/error). `VIRTUAL_SERVER_COLUMNS: ColDef<VirtualServer>[]` 6개: name(cell `<span className="text-status-positive">`), alias, systemStatus(cell `<Badge>`, `meta: { enableTooltip: false }`), ipAddresses(accessorFn `join(', ')`, `size: 360`), cluster, datastores(accessorFn `join(', ')`, `size: 360`). cell 콜백 파라미터는 `({ row }: { row: TableRow<T> })` 명시. 파일 확장자는 JSX 포함이므로 `.tsx`로 생성하고 plan의 파일명은 `virtualAssetColumns.tsx`로 읽는다. (의존: T003)

**Checkpoint**: `npm run build` 통과(미사용 export 경고는 lint 단계에서 확인).

---

## Phase 3: User Story 1 - 목록 조회 (Priority: P1) 🎯 MVP

**Goal**: `/asset/virtual` 진입 시 툴바 골격 + 8컬럼 상위 표 + 페이저가 Figma 구조대로 표시된다.

**Independent Test**: quickstart S1 — breadcrumb·타이틀·툴바 5요소·표 10행·"전체 12" 페이저. 자식 없는 행에 chevron이 없다(FR-014, 이 단계에서는 확장 컬럼 헤더 빈칸만 존재하고 셀은 US3에서 채움 → 이 단계 통과 기준은 "확장 컬럼 자리 44px 존재").

### Implementation for User Story 1

- [X] T008 [P] [US1] `src/features/virtual-assets/components/VirtualAssetToolbar.tsx` 생성 — ui-contract §2 마크업 전체: 루트 `flex items-center justify-between`, 좌 그룹 `flex items-center gap-3`: `Select label="분류" options={categoryOptions} value={현재 옵션 객체} onChange customSize={{ width: 160 }}` · `<div className="h-7 w-px bg-gray-75" />` · `flex items-center gap-1.5`: `Select options={SEARCH_FIELD_OPTIONS} value onChange customSize={{ width: 140 }}` + `SearchInput value={keyword} onChange={(e) => setKeyword(e.target.value)} onSearch={onSearch} placeholder="검색어를 입력해주세요." customSize={{ width: 280 }}`; 우측 `IconButton icon="refresh" tooltip="새로고침" onClick={onClickRefresh}`. Props: `category, categoryOptions, searchField, onChangeCategory, onChangeSearchField, onSearch, onClickRefresh`. 내부 state는 입력 중 keyword만. 콜백 배선은 US2/US4에서 페이지가 연결한다. (의존: T004)
- [X] T009 [P] [US1] `src/features/virtual-assets/components/VirtualAssetTable.tsx` 생성(기본형) — Props `assets: VirtualizationAsset[]`, `filterApplied: boolean`, `pageResetKey: number`. `columns = useMemo(() => [EXPAND_COLUMN_PLACEHOLDER, ...VIRTUAL_ASSET_COLUMNS], [])`에서 첫 컬럼은 `{ id: 'expand', header: '', size: 44, enableSorting: false, meta: { enableTooltip: false }, cell: () => null }`(US3에서 ExpandCellButton으로 교체). `<Table columns data={assets} totalCount={assets.length} getRowId={(row) => row.id} useClientPagination pagination setPagination emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '등록된 가상화 자산이 없습니다.'} />`, `useTablePagination({ initialState: { pageIndex: 0, pageSize: 10 } })`. 정렬·펼침은 후속 스토리. (의존: T007)
- [X] T010 [US1] `src/pages/VirtualAssetPage.tsx` 생성(기본형) — 상단 `const virtualAssetRepository: VirtualAssetRepository = fixtureVirtualAssetRepository`(C-3 단일 주입). `assets = useSyncExternalStore(repo.subscribe, repo.list)`. state: `category('all')`, `searchField('hostName')`, `keyword('')`, `pageResetKey(0)`, `refreshKey(0)`. `filteredAssets = useMemo(filterVirtualAssets(...))`, `filterApplied = category !== 'all' || keyword.trim() !== ''`, `options = useMemo(categoryOptions(assets))`. 루트 `<div className="flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6">` → `<VirtualAssetToolbar key={`toolbar-${refreshKey}`} .../>` + `<div className="grid h-[560px] shrink-0"><VirtualAssetTable key={`table-${refreshKey}`} assets={filteredAssets} filterApplied pageResetKey /></div>`. 이 단계 콜백은 상태 setter 직접 연결(no-op 아님) — 리셋 로직은 US2/US4. components/model은 repository를 import하지 않는다. (의존: T006, T008, T009)
- [X] T011 [US1] `src/app/router.tsx` 수정(3줄) — `import VirtualAssetPage from '../pages/VirtualAssetPage'`; `pageElements`에 `'/asset/virtual': <VirtualAssetPage />`; `pageHandles`에 `'/asset/virtual': { breadcrumb: ['CMP', '자산 관리', '가상화 자산'], title: '가상화 자산' }`. `/asset/physical` 항목 바로 아래에 추가. menuTree.ts는 수정하지 않는다. (의존: T010)

**Checkpoint**: `npm run dev` → `/asset/virtual` quickstart S1 통과. 자식 여부와 무관하게 chevron이 아직 없음(정상).

---

## Phase 4: User Story 2 - 분류 필터·검색 (Priority: P1)

**Goal**: 분류 Select·검색 대상 Select·검색어(Enter)로 상위 자산이 AND 필터링되고, 조건 변경 시 1페이지·펼침 닫힘으로 돌아간다. 빈 결과 문구가 구분된다.

**Independent Test**: quickstart S2·S3 — 분류 4건, 별칭 전용 토큰 검색 0건 후 검색 대상을 별칭으로 바꾸면 즉시 매칭, 검색어 지우고 Enter 시 복귀, 입력만으로는 미변경.

### Implementation for User Story 2

- [X] T012 [US2] `src/pages/VirtualAssetPage.tsx` 수정 — 핸들러 추가: `handleChangeCategory(next)` = setCategory + `setPageResetKey(k => k + 1)`; `handleChangeSearchField(next)` = setSearchField + pageResetKey +1(현재 keyword로 즉시 재필터는 useMemo 의존성으로 자동); `handleSearch(nextKeyword)` = setKeyword + pageResetKey +1. 툴바 props에 연결. (의존: T011)
- [X] T013 [US2] `src/features/virtual-assets/components/VirtualAssetTable.tsx` 수정 — 020 L49-58 패턴: `const [prevResetKey, setPrevResetKey] = useState(pageResetKey); if (prevResetKey !== pageResetKey) { setPrevResetKey(pageResetKey) }` + `useEffect(() => setPagination(prev => ({ ...prev, pageIndex: 0 })), [pageResetKey, setPagination])`. (expandedId null 처리는 US3 T015에서 같은 분기에 추가.) (의존: T012)
- [X] T014 [US2] 빈 상태 검증 — `fixtureVirtualAssetRepository.ts`의 배열을 일시적으로 `[]`로 바꿔 '등록된 가상화 자산이 없습니다.' 표시를 확인하고 되돌린다(커밋 금지). 검색 0건 시 '검색 결과가 없습니다.' 확인. 결과를 quickstart S3 체크에 기록. (의존: T013)

**Checkpoint**: quickstart S2·S3 통과.

---

## Phase 5: User Story 3 - 상위 행 펼침 (Priority: P1)

**Goal**: 자식 있는 행만 chevron, 클릭 시 회색 패널 안 6컬럼 중첩 표, 단일 펼침, 행 클릭 이벤트와 분리, 조건·페이지 변경 시 닫힘.

**Independent Test**: quickstart S4 전항목.

### Implementation for User Story 3

- [X] T015 [P] [US3] `src/features/virtual-assets/components/VirtualServerSubTable.tsx` 생성 — Props `servers: VirtualServer[]`. `<div className="bg-gray-10 p-4"><Table columns={VIRTUAL_SERVER_COLUMNS} data={servers} totalCount={servers.length} getRowId={(row) => row.id} sorting setSorting usePagination={false} /></div>`, `useTableSort()` 자체 보유. 확장·선택·페이지네이션 없음(usePagination false 필수 — 008 크래시 교훈). (의존: T007)
- [X] T016 [US3] `src/features/virtual-assets/components/VirtualAssetTable.tsx` 수정 — `const [expandedId, setExpandedId] = useState<string | null>(null)`. 확장 컬럼 cell을 `({ row }: { row: TableRow<VirtualizationAsset> }) => <ExpandCellButton row={row} onClick={(clicked) => setExpandedId(prev => (prev === clicked.id ? null : clicked.id))} />`로 교체. Table에 `useExpand`, `customState={{ expanded: expandedId === null ? {} : { [expandedId]: true } }}`, `getRowCanExpand={(row) => row.original.virtualServers.length > 0}`, `renderSubComponent={(row) => <VirtualServerSubTable servers={row.original.virtualServers} />}` 추가. T013의 `prevResetKey !== pageResetKey` 분기에 `setExpandedId(null)` 추가. `setPagination` 래퍼 `handleSetPagination`을 만들어 pageIndex가 바뀌면 `setExpandedId(null)`(research D-10). `onClickRow`는 두지 않는다. (의존: T013, T015)

**Checkpoint**: quickstart S4 통과 — chevron 유무, 단일 펼침, 재클릭 닫힘, 다중 IP 쉼표, Badge 색, 파란 가상서버명 클릭 무반응, 조건·페이지 변경 시 닫힘.

---

## Phase 6: User Story 4 - 정렬·페이지네이션·새로고침 (Priority: P2)

**Goal**: 8개 데이터 컬럼 헤더 정렬(전체 결과 기준), 2페이지 이동, 새로고침으로 모든 상태 초기화.

**Independent Test**: quickstart S5·S6.

### Implementation for User Story 4

- [X] T017 [US4] `src/features/virtual-assets/components/VirtualAssetTable.tsx` 수정 — `const { sorting, setSorting } = useTableSort()` 추가 후 Table에 `sorting setSorting` 전달. 확장 컬럼은 `enableSorting: false` 유지. 숫자 컬럼 정렬이 수치 비교인지 확인(accessorKey가 number면 tanstack 기본 처리). (의존: T016)
- [X] T018 [US4] `src/pages/VirtualAssetPage.tsx` 수정 — `handleRefresh` = `setCategory('all')`, `setSearchField('hostName')`, `setKeyword('')`, `setRefreshKey(k => k + 1)`(툴바 입력 중 keyword·정렬·페이지·펼침은 key 재마운트로 초기화, `list()` 재호출은 useSyncExternalStore가 재마운트 시 수행). 툴바 `onClickRefresh`에 연결. (의존: T017)

**Checkpoint**: quickstart S5·S6 통과.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T019 [P] `specs/021-virtual-assets/spec.md` Out of Scope 수정 — "하위 가상서버 필드 기준 검색, 중첩 Table의 정렬·페이지네이션·확장" → "하위 가상서버 필드 기준 검색, 중첩 Table의 페이지네이션·확장"(research R-3d: Figma 중첩 표 헤더에 정렬 아이콘 존재). 다른 문구는 변경하지 않는다.
- [X] T020 기능 검증(quickstart S1~S6 전체 재실행, 브라우저 1920x1080) — 다음을 각각 확인하고 quickstart 체크박스를 채운다: (a) 자식 없는 행에 확장 버튼 미표시, (b) 확장 버튼 클릭 시 행에 다른 반응 없음(선택 하이라이트·콘솔 오류 없음), (c) 한 번에 한 행만 펼침, (d) 분류·검색 대상·검색어 변경 시 1페이지 + 닫힘, (e) 각 상위 행의 "가상서버 수" 값 = 펼친 중첩 표 행 수(fixture 12건 전수), (f) 검색 0건 문구와 빈 repository 문구가 다름(T014 결과 참조), (g) 정렬이 페이지 전체에 적용, (h) 새로고침 후 초기 진입 화면과 동일. (의존: T018)
- [X] T021 Figma 시각 비교 + 접근성 — Figma MCP `get_screenshot 13:165788`(1920)과 실제 화면을 나란히 비교: ui-contract §6 체크리스트 7항(툴바 너비 160/140/280·구분선 28·표 첫 컬럼 44·행 42·패널 배경 #f9f9f9·중첩 표 360 컬럼·Badge 녹색·페이저). 접근성: Tab 키로 분류 Select → 검색 대상 Select → SearchInput → 새로고침 → 표 헤더/확장 버튼 순 포커스 이동, Select는 방향키·Enter로 선택, SearchInput은 Enter로 검색, 확장 버튼은 Enter/Space로 토글하고 `aria-expanded`가 바뀐다, 새로고침 버튼에 aria-label(tooltip) 존재. 불일치는 Tailwind 간격 보정으로만 수정(컴포넌트 스타일 재작성 금지). (의존: T020)
- [X] T022 빌드·린트·금지 사항 검사 — `npm run lint`, `npm run build` 통과. `grep -rn -E "fetch\(|axios|Math\.random|localStorage|https?://" src/features/virtual-assets src/pages/VirtualAssetPage.tsx` 결과 0건. `grep -rn "fixtureVirtualAssetRepository" src/features/virtual-assets/components src/features/virtual-assets/model` 결과 0건(FR-020). 실패 시 수정 후 재실행. (의존: T021)
- [X] T023 [P] 메모리 갱신 — 구현 중 새로 검증된 innogrid-ui 사실(예: emptySearchMessage 동작, Select label 렌더, customState 페이지 이동 시 동작)이 있으면 `~/.claude/projects/.../memory/innogrid-ui-verified-constraints.md`에 "가상화 자산 구현(021)" 절로 추가. 없으면 생략. (의존: T022)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: 즉시 시작. T001·T002 병행 가능.
- **Foundational (Phase 2)**: T003 → {T004, T005, T007 병행} → T006(T005 후). 모든 스토리를 차단.
- **US1 (Phase 3)**: Phase 2 완료 후. T008·T009 병행 → T010 → T011.
- **US2 (Phase 4)**: US1 완료 후(같은 파일 Page/Table 수정). T012 → T013 → T014.
- **US3 (Phase 5)**: T015는 Phase 2 직후 병행 가능. T016은 T013·T015 후.
- **US4 (Phase 6)**: T017(T016 후) → T018.
- **Polish (Phase 7)**: T019는 언제든. T020 → T021 → T022 → T023.

### User Story Dependencies

- US1: Foundational만 의존 — 단독 MVP.
- US2: US1의 Page/Table 파일을 수정하므로 US1 후 순차.
- US3: SubTable(T015)은 독립 파일로 병행 가능, Table 수정(T016)은 US2의 pageResetKey 분기(T013) 위에 쌓인다.
- US4: US3 후 순차(같은 Table/Page 파일).

### Parallel Opportunities

- Phase 1: T001 ∥ T002
- Phase 2: T004 ∥ T005 ∥ T007 (T003 후)
- Phase 3: T008 ∥ T009 (Phase 2 후); T015(US3)도 이 시점에 병행 가능
- Phase 7: T019 ∥ 나머지 흐름, T023 ∥ 없음(마지막)

---

## Parallel Example: Foundational + US1

```bash
# Phase 2 (T003 완료 후 동시 실행)
Task: "T004 virtualAssetFilters.ts 생성"
Task: "T005 virtualAssetRepository.ts 생성"
Task: "T007 virtualAssetColumns.tsx 생성"

# Phase 3 시작 시 동시 실행
Task: "T008 VirtualAssetToolbar.tsx 생성"
Task: "T009 VirtualAssetTable.tsx 기본형 생성"
Task: "T015 VirtualServerSubTable.tsx 생성"   # US3 파일이지만 의존이 T007만이라 선행 가능
```

---

## Implementation Strategy

### MVP First (US1)

1. Phase 1~2 완료 → 2. Phase 3(T008~T011) → 3. `/asset/virtual`에서 quickstart S1 확인 → MVP.

### Incremental Delivery

1. US1: 목록·페이저 골격 (S1)
2. US2: 필터·검색·빈 문구 (S2·S3)
3. US3: 펼침·중첩 표·단일 펼침 (S4)
4. US4: 정렬·새로고침 (S5·S6)
5. Polish: spec 정정, 시각·접근성 대조, lint/build/grep

### 주의

- 같은 파일(VirtualAssetTable.tsx, VirtualAssetPage.tsx)을 여러 스토리가 순차 수정한다 — 병행 금지.
- 020 코드는 참조만, 수정·import 금지(cross-feature import 관례).
- Tailwind는 레이아웃 래퍼(`flex/gap/grid/h-*/w-px/bg-gray-*`)와 색 토큰 `text-status-positive`에만 사용. innogrid 컴포넌트 시각 재구현 금지.
- 신규 파일의 새 Tailwind 클래스가 dev 서버에 반영되지 않으면 서버 재시작(Tailwind 4 스캔 이슈).

---

## Notes

- 총 23 태스크: Setup 2 · Foundational 5 · US1 4 · US2 3 · US3 2 · US4 2 · Polish 5
- [P] 8건: T002, T005, T007, T008, T009, T015, T019, T023
- T007은 JSX 포함으로 `.tsx` — plan.md의 `virtualAssetColumns.ts` 표기는 `.tsx`로 읽는다.
