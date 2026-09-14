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

---

# Phase 2 Tasks: API 연동 (2026-09-14)

**Input**: [plan.md](./plan.md) Phase 2 · [spec.md](./spec.md) Phase 2 · [data-model.md](./data-model.md) P2-1~P2-4 · [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md) · [api-ui-differences.md](./api-ui-differences.md) · [research.md](./research.md) R-5~R-9 · [quickstart.md](./quickstart.md) §B

**Prerequisites**: Phase 1 태스크 T001~T023 완료(fixture UI). **기존 ID와 완료 체크는 그대로 보존**하고 Phase 2는 **T024부터** 부여한다.

**Tests**: 테스트 러너 미구성 — 자동 테스트 태스크 없음. 검증은 quickstart §B 수동 시나리오 + lint/build + 금지 사항 grep.

**Organization**: 사용자 지정 순서(1 계약·기반 확인 → 2 DTO·mapper → 3 호스트 query → 4 검색·분류·정렬·페이지 → 5 lazy VM query → 6 펼침 상태 → 7 새로고침·캐시 → 8 주석·문서 → 9 검증)를 Phase 8~14로 배치한다. 스토리 라벨은 Phase 1과 동일(US1 목록 · US2 필터·검색 · US3 펼침 · US4 정렬·페이지·새로고침).

**경로**: `src/features/virtual-assets/{types,api,hooks,model,components}/`, `src/pages/asset/VirtualAssetPage.tsx`

---

## Phase 8: Setup — 계약·공통 기반 확인 (코드 변경 없음)

**Purpose**: 구현 직전에 계약이 조사 시점과 같은지 재확인한다. 달라졌으면 코드보다 계약·차이 대응표를 먼저 고친다.

- [X] T024 착수 직전 계약 재확인(quickstart B0) — `/v3/api-docs`를 직접 재조회해 `GET /api/v1/assets/virtual/hosts`(파라미터 없음)·`GET /api/v1/assets/virtual/hosts/{hostId}/vms`(path `hostId`)의 파라미터·`HostSummary`/`HostVm` 필드·`ApiResponseList*` envelope가 `specs/021-virtual-assets/contracts/api-contract.md` §1~§3과 같은지 확인한다. 로그인 세션으로 두 endpoint를 GET 실측(호스트 1회 + 호스트 1건의 VM 1회)해 null 필드·`status` 값·`vmCount` 분포가 §7과 같은지 대조하고, 결과를 `specs/021-virtual-assets/quickstart.md` §B 상단에 1줄 기록한다. 차이가 있으면 api-contract·api-ui-differences를 먼저 갱신한다. **조회(GET) 외 요청은 하지 않는다**
- [X] T025 [P] 공통 기반 확인 — `src/shared/api/index.ts`(`apiClient.get`·`ApiError`)·`src/shared/api/types.ts`(`RequestOptions`·`auth`·`retryOnAuthFailure`), 선례 `src/features/ip-address/api/ipAddressQueries.ts`·`src/features/diagnostics-scheduler/api/schedulerQueries.ts`(key factory·`shouldRetry`·`classify*Error`)와 `hooks/use*Queries.ts`를 열람해 승계할 형태를 확정한다. `node_modules/@innogrid/ui/dist/components/button/Button.d.ts`에서 펼침 오류 재시도 버튼용 props(`color`·`onClick`·`size`)를 확인한다(코드 수정 없음)
- [X] T026 [P] 차이 대응표 대조 — `specs/021-virtual-assets/api-ui-differences.md` DIFF-001~019와 `contracts/api-query-contract.md` §8(주석 위치 매트릭스)을 읽고, 구현할 파일별로 남길 DIFF ID 목록을 확정한다(대응표에 없는 ID를 코드에 만들지 않는다)

**Checkpoint**: 계약 동일 확인 기록 완료. 변경 발견 시 문서 갱신 후 Phase 9 시작.

---

## Phase 9: Foundational — 타입 · API · mapper · query · 표시 헬퍼

**⚠️ CRITICAL**: 이 Phase 완료 전 UI 태스크 시작 금지. fixture·repository는 Phase 14(T045)에서 삭제하므로 이 단계에서는 **공존**한다(빌드 유지).

- [X] T027 `src/features/virtual-assets/types/virtualAsset.ts` 수정 — data-model §P2-2 그대로: `VirtualizationAsset { hostId: string; provider: string | null; deployZone: string | null; hostName: string | null; alias: string | null; serialNumber: string | null; vmCount: number | null; datastoreCount: number | null; vCore: number | null; allocatedCore: number | null }`, `VirtualServer { rowKey: string; vmId: string | null; name: string | null; alias: string | null; statusRaw: string | null; ipAddresses: string[] | null; cluster: string | null; datastores: string[] | null }`. `id`·`category`·`deploymentDomain`·`virtualServers`·`VirtualizationAssetCategory`·`VirtualServerSystemStatus` 삭제. **타입 이름은 유지**(R-9g). `null`과 `string[]`(빈 배열 포함)의 의미 차이를 주석으로 남긴다(DIFF-002·005·011 주석)
- [X] T028 `src/features/virtual-assets/api/virtualAssetApi.ts` 신규 — data-model §P2-1 DTO(`HostSummaryDto`·`HostVmDto`, 전 필드 optional, **서버 키 `vcore` 소문자 유지**, 메모리 3필드는 선언만 하고 미사용 주석) + `fetchVirtualHosts(signal?)` = `apiClient.get<HostSummaryDto[]>('/api/v1/assets/virtual/hosts', { signal })`, `fetchHostVms(hostId, signal?)` = `apiClient.get<HostVmDto[]>('/api/v1/assets/virtual/hosts/' + encodeURIComponent(hostId) + '/vms', { signal })`. 쿼리 파라미터를 추가하지 않는다. 헤더에 DIFF-001·006·007·012·016·019 주석
- [X] T029 `src/features/virtual-assets/api/virtualAssetMapper.ts` 신규 — api-query-contract §4: `MappingError(field)`; `mapHosts(raw: unknown)`(배열 아니면 `MappingError('data')`, 항목의 `hostId`가 비어 있으면 `MappingError('hostId')`, 그 외 필드는 `null` 보존, `vcore`→`vCore`); `mapVms(raw: unknown, hostId: string)`(`rowKey = vmId ?? hostId + '#' + index`, `status`→`statusRaw` 원값 보존, `ipAddresses`·`datastores`는 `string[] | null` 그대로 — 빈 배열을 `null`로 바꾸지 않음). 숫자 `0`을 `null`로 바꾸지 않는다. 메모리 필드로 다른 값을 계산하지 않는다. DIFF-002·004·005·006·007·011 주석
- [X] T030 `src/features/virtual-assets/api/virtualAssetQueries.ts` 신규 — api-query-contract §2·§6: `virtualAssetKeys { all, hosts(), vmsAll(), vms(hostId) }`(vms를 hosts 하위에 두지 않는다), `shouldRetry`(401·403·`MappingError` 미재시도, 그 외 1회), `classifyVirtualAssetError`(403 forbidden / status 0 network / `MappingError` contract / 그 외 server), `virtualAssetErrorMessage(error, fallback?)`. **404 분기를 만들지 않는다**(서버가 200 빈 배열 — DIFF-017). DIFF-002·015 주석
- [X] T031 `src/features/virtual-assets/hooks/useVirtualAssetQueries.ts` 신규 — api-query-contract §3: `useVirtualHostsQuery()`(key `hosts()`, `fetchVirtualHosts`→`mapHosts`, `staleTime: 0`), `useHostVmsQuery(hostId: string)`(key `vms(hostId)`, `fetchHostVms`→`mapVms`, `enabled: hostId !== ''`, **`staleTime: Infinity`**). 공통 옵션 `retry: shouldRetry`, `refetchOnWindowFocus: false`, `refetchOnReconnect: false`. `refetchInterval`·prefetch·`useQueries` 일괄 조회를 두지 않는다. DIFF-008·009·019 주석
- [X] T032 [P] `src/features/virtual-assets/model/virtualAssetPresentation.ts` 신규 — data-model §P2-3: `displayText(string | null)`(null·공백 → `-`), `displayNumber(number | null)`(null → `-`, **0 → `0`**), `displayList(string[] | null)`(null·빈 배열 → `-`, 그 외 `join(', ')`), `PROVIDER_LABELS`·`providerLabel(code)`(매핑 없으면 원값), `VM_STATUS_TONES`·`statusTone(raw)`(대문자 비교, 매핑 밖·null → `neutral`). **미지 상태를 정상(녹색)으로 만들지 않는다.** DIFF-003·005·011·018 주석

**Checkpoint**: `npx tsc -b` 통과(신규 모듈은 아직 미사용).

---

## Phase 10: User Story 1 — 목록 조회 (P1)

**Goal**: `/asset/virtual` 진입 시 호스트 목록을 실서버에서 1회 조회해 8컬럼으로 표시하고 로딩·오류·빈 상태를 구분한다.

**Independent Test**: quickstart B1·B10·B11 — 진입 시 `GET /hosts` 1건·VM 요청 0건, null은 `-`·0은 `0`, 403·네트워크 오류 시 이전 행 미표시.

- [X] T033 [US1] `src/features/virtual-assets/model/virtualAssetColumns.tsx` 수정 — 상위 8컬럼 accessor를 새 필드로 교체(`deployZone`·`hostName`·`alias`·`serialNumber`·`vmCount`·`datastoreCount`·`vCore`·`allocatedCore`)하고 문자열 컬럼은 `displayText`, 숫자 컬럼은 `displayNumber`(가상서버 수 `0`은 `0`)로 표시한다. 하위 6컬럼은 `name`(`text-status-positive` 유지)·`alias`(displayText)·`statusRaw`(`<Badge color={statusTone(raw)}>{raw ?? '-'}</Badge>`, `meta.enableTooltip: false`)·`ipAddresses`(`displayList`, `size: 360`)·`cluster`(displayText)·`datastores`(`displayList`, `size: 360`). `SYSTEM_STATUS_LABELS`·`SYSTEM_STATUS_COLORS` 삭제. 컬럼 구성·순서·헤더 문구·size는 Figma 그대로 유지. DIFF-005·009·011 주석
- [X] T034 [US1] `src/features/virtual-assets/components/VirtualAssetTable.tsx` 수정 — props를 `{ hosts: VirtualizationAsset[]; filterApplied: boolean; pageResetKey: number; isLoading?: boolean; isError?: boolean; errorMessage?: string }`로 교체(`assets` → `hosts`). `getRowId={(row) => row.hostId}`, `data={isError ? [] : hosts}`, `totalCount={isError ? 0 : hosts.length}`, Table에 `isLoading`·`isError`·`errorMessage` 전달. `useClientPagination`·`useTableSort`·`useTablePagination`·단일 펼침(`customState.expanded`)·`pageResetKey` 처리는 유지. DIFF-012·015 주석(확장 조건·renderSubComponent 교체는 T039·T040)
- [X] T035 [US1] `src/pages/asset/VirtualAssetPage.tsx` 수정 — `fixtureVirtualAssetRepository`·`VirtualAssetRepository`·`useSyncExternalStore` 제거 → `const hostsQuery = useVirtualHostsQuery()`. `hosts = hostsQuery.isError ? [] : (hostsQuery.data ?? [])`, Table에 `isLoading={hostsQuery.isPending}`·`isError`·`errorMessage={virtualAssetErrorMessage(hostsQuery.error)}` 전달. 페이지 루트 레이아웃·표 래퍼 높이(`grid h-[746px] shrink-0`)는 유지. 헤더에 DIFF-001·019 주석

**Checkpoint**: quickstart B1·B11 통과. 이 시점에는 펼침이 아직 fixture 기준이 아니라 **비어 있음**(T039에서 연결).

---

## Phase 11: User Story 2 — 분류(provider) 필터 · 검색 (P1)

**Goal**: 분류 Select가 provider를 필터하고, 검색 대상 3종이 유지되며, 값이 없는 필드 검색은 0건으로 표시된다.

**Independent Test**: quickstart B2·B3 — 옵션 `전체`+`OpenStack`, 별칭·시리얼 검색 0건 + "검색 결과가 없습니다.", 필터·검색 중 요청 0건.

- [X] T036 [US2] `src/features/virtual-assets/model/virtualAssetFilters.ts` 수정 — `CategoryFilter`·`CATEGORY_LABELS`·`categoryOptions`·`filterVirtualAssets` 제거 → `ProviderFilter = 'all' | string`, `PROVIDER_ALL_OPTION`, `providerOptions(hosts)`(`전체` + 등장 순서 provider 고유값, 라벨은 `providerLabel`), `filterVirtualHosts(hosts, provider, field, keyword)`(provider 코드 비교, 검색은 `value?.toLowerCase().includes(q) ?? false` — **`null`은 미매칭**, AND 결합). `SearchField`·`SEARCH_FIELD_OPTIONS` 3종은 **고정 유지**(데이터에 따라 숨기거나 비활성화하지 않음). DIFF-003·012·013 주석
- [X] T037 [US2] `src/features/virtual-assets/components/VirtualAssetToolbar.tsx` 수정 — props `category`→`provider`, `categoryOptions`→`providerOptions`, `onChangeCategory`→`onChangeProvider`로 교체하고 `isRefreshing?: boolean`을 추가해 새로고침 `IconButton`에 `disabled`로 연결한다. Select 라벨("분류")·너비(160/140/280)·구분선·placeholder는 Figma 그대로 유지. DIFF-003 주석
- [X] T038 [US2] `src/pages/asset/VirtualAssetPage.tsx` 수정 — 상태 `category`→`provider: ProviderFilter`, 핸들러 `handleChangeProvider`(+pageResetKey), `filteredHosts = useMemo(() => filterVirtualHosts(hosts, provider, searchField, keyword), [...])`(참조 고정), `filterApplied = provider !== 'all' || keyword.trim() !== ''`, `providerOpts = useMemo(() => providerOptions(hosts), [hosts])`. 툴바에 `isRefreshing={hostsQuery.isFetching}` 전달. DIFF-003·012 주석

**Checkpoint**: quickstart B2·B3·B4 통과.

---

## Phase 12: User Story 3 — 펼침 · hostId 기반 lazy VM 조회 (P1)

**Goal**: 펼친 호스트에 대해서만 VM을 조회하고, 펼침 영역이 loading·empty·error·retry를 구분하며, 하위 실패가 상위 목록에 영향을 주지 않는다.

**Independent Test**: quickstart B5~B9 전항목.

- [X] T039 [US3] `src/features/virtual-assets/components/VirtualServerSubTable.tsx` 수정 — props를 `{ hostId: string }`로 교체(`servers` 제거)하고 내부에서 `const vmsQuery = useHostVmsQuery(hostId)` 호출. `bg-gray-10 p-4` 패널 안에서 상태 분기: `isPending` → 로딩 표시, `isError` → 오류 문구(`virtualAssetErrorMessage(error, '가상서버 목록을 불러오지 못했습니다.')`) + innogrid `Button`("다시 시도", `onClick={() => void vmsQuery.refetch()}`), 성공·0건 → Table `emptyMessage="가상서버가 없습니다."`. Table props는 `columns={VIRTUAL_SERVER_COLUMNS} data={vmsQuery.data ?? []} totalCount={...} getRowId={(row) => row.rowKey} sorting setSorting usePagination={false}` 유지. 토스트를 호출하지 않는다. DIFF-008·015·017 주석
- [X] T040 [US3] `src/features/virtual-assets/components/VirtualAssetTable.tsx` 수정 — `getRowCanExpand={() => true}`(모든 호스트 확장 가능 — `vmCount=0`도 조회 가능), `renderSubComponent={(row) => <VirtualServerSubTable key={row.original.hostId} hostId={row.original.hostId} />}`. **`hostName`·행 index를 전달하지 않는다.** 단일 펼침(`customState.expanded`)·페이지 변경 시 `expandedId` 초기화는 유지한다. DIFF-008·010 주석
- [X] T041 [US3] 펼침 동작 브라우저 검증(quickstart B5~B9) — (a) 최초 진입 시 VM 요청 **0건**, (b) 펼침 시 요청 1건이고 path의 식별자가 해당 행의 `hostId`와 일치, (c) 접었다 다시 펼치면 요청 0건, (d) 호스트를 빠르게 전환할 때 **이전 호스트 VM이 화면에 남지 않음**, (e) `vmCount=0` 호스트도 펼쳐서 조회되고 "가상서버가 없습니다." 표시, (f) fetch 대체로 `vmCount`와 목록 길이를 다르게 만들어도 컬럼 값이 서버 `vmCount` 유지, (g) 하위 조회 실패 시 패널 안에만 오류·재시도가 보이고 **상위 표는 행을 유지**. 결과를 `specs/021-virtual-assets/quickstart.md` §B 실행 기록 표에 기록한다

**Checkpoint**: quickstart B5~B9 통과.

---

## Phase 13: User Story 4 — 정렬 · 페이지네이션 · 새로고침 (P2)

**Goal**: 정렬·페이지는 클라이언트로 유지되고, 새로고침이 UI 초기화 + 호스트 재조회 + 하위 캐시 폐기를 함께 수행한다.

**Independent Test**: quickstart B4·B14·B15.

- [X] T042 [US4] `src/features/virtual-assets/components/VirtualAssetTable.tsx` 확인·보정 — 8개 데이터 컬럼 정렬과 `useClientPagination`이 **필터된 전체 결과** 기준으로 동작하고 서버 파라미터 요청이 발생하지 않는지 확인한다(서버/클라이언트 페이지네이션 중복 금지). 숫자 컬럼 정렬이 수치 비교인지 확인하고, 필요한 경우에만 `sortingFn`을 지정한다. DIFF-012 주석
- [X] T043 [US4] `src/pages/asset/VirtualAssetPage.tsx` 수정 — `handleRefresh`를 api-query-contract §5 순서로 구현: ① `setProvider('all')`·`setSearchField('hostName')`·`setKeyword('')`·`setRefreshKey(k => k + 1)`(툴바·표 재마운트 → 펼침 닫힘) → ② `queryClient.removeQueries({ queryKey: virtualAssetKeys.vmsAll() })` → ③ `void hostsQuery.refetch()`. `useQueryClient()`를 사용하고 **순서를 주석으로 고정**한다(펼침이 먼저 닫혀야 비활성 VM 쿼리가 즉시 재조회되지 않음). DIFF-014 주석
- [X] T044 [US4] 새로고침·자동 재조회 브라우저 검증(quickstart B14·B15) — 새로고침 시 `GET /hosts` 1건 + **VM 요청 0건**, 이후 같은 호스트를 펼치면 VM 요청 1건(캐시 폐기 확인), 조건·정렬·페이지·펼침이 초기값 복귀. 탭 전환·포커스 복귀·5분 대기 후 추가 요청 0건. 결과를 `specs/021-virtual-assets/quickstart.md` §B 실행 기록 표에 기록한다

**Checkpoint**: quickstart B4·B14·B15 통과.

---

## Phase 14: Polish & Cross-Cutting Concerns

- [X] T045 fixture·repository 제거 — `src/features/virtual-assets/repository/virtualAssetRepository.ts`·`fixtureVirtualAssetRepository.ts` 삭제 후 `grep -rn "fixtureVirtualAssetRepository\|VirtualAssetRepository\|useSyncExternalStore" src` 0건 확인(DIFF-001). **API 실패 시 대체 데이터를 제공하는 코드가 없어야 한다**
- [X] T046 DIFF 주석 전수 확인 — `src/features/virtual-assets`·`src/pages/asset/VirtualAssetPage.tsx` 대상 `grep -rn "VIRTUAL-ASSET-API-UI-DIFF" src`가 `specs/021-virtual-assets/contracts/api-query-contract.md` §8 매트릭스의 파일을 모두 포함하고 형식 `<화면 요구> ↔ <API 근거> → <결정·제한>`을 따르는지, 대응표에 없는 ID가 코드에 없는지 확인한다
- [X] T047 문서 갱신 — `specs/021-virtual-assets/quickstart.md` §B 실행 기록 채우기(B0 계약 확인 1줄 포함), `specs/021-virtual-assets/contracts/api-contract.md` §7에 T024 실측값 추기, `specs/021-virtual-assets/research.md` R-8a~e 판정 기록, `specs/021-virtual-assets/spec.md` Status를 "Phase 2 구현 완료"로 갱신(미검증 항목이 있으면 병기), `specs/021-virtual-assets/checklists/requirements.md` 재평가
- [X] T048 빌드·린트·금지 사항 검사 — `npx tsc -b`, `npm run lint`, `npm run build` 0 오류. `grep -rn -E "(^|[^e])fetch\(|axios|https?://|Math\.random|localStorage|useSyncExternalStore|refetchInterval" src/features/virtual-assets src/pages/asset/VirtualAssetPage.tsx` 0건, `repository/` 디렉터리 부재 확인
- [X] T049 quickstart §B 조회·표시 검증 — B1(호스트 1건·VM 0건)·B2(provider 옵션)·B3(검색 3종·값 없는 필드 0건)·B4(클라이언트 정렬·페이지)·B10(403·네트워크 오류 시 이전 행 미표시)·B11(null `-` / 0 `0`)·B12(status 원값·미지 값 중립색)·B13(복수 IP 쉼표·빈 배열 `-`)을 브라우저에서 확인하고 결과를 `specs/021-virtual-assets/quickstart.md` §B 표에 기록한다. **미검증 항목은 `[ ]`로 남긴다**
- [X] T050 quickstart §B 알림·정적 검증 — B16(조회 성공·실패 토스트 없음, mutation 0건)·B17(lint·build·금지 grep·DIFF 주석 매트릭스 대조)을 확인하고 `specs/021-virtual-assets/quickstart.md` §B 표에 기록한다
- [X] T051 완료 보고 — 연동한 기능과 API, AI가 변경한 화면·규칙과 판단 근거(분류=provider, 확장 조건, status 원값, vmCount 비보정), 캐시·새로고침 정책, 차이 주석 파일 위치, 미지원·미확정 항목(Q-1~Q-4, R-8a~e), 검증 결과와 미검증 항목을 정리한다(근거: `specs/021-virtual-assets/api-ui-differences.md`·`quickstart.md` §B)

---

## Dependencies & Execution Order (Phase 2)

- **Phase 8** T024(백엔드 접속 필요) → T025 ∥ T026. T024가 계약 변경을 발견하면 문서 갱신 후 Phase 9 시작
- **Phase 9** T027 → T028 → T029 → T030 → T031 / T032는 T027 후 병행 가능
- **Phase 10** T033(T032 후) → T034(T033 후) → T035(T031·T034 후)
- **Phase 11** T036(T032 후) → T037(T036 후) → T038(T035·T037 후)
- **Phase 12** T039(T031·T033 후) → T040(T034·T039 후) → T041(브라우저)
- **Phase 13** T042(T040 후) → T043(T038·T040 후) → T044(브라우저)
- **Phase 14** T045(T035·T038 후 — 마지막 참조 제거) → T046 → T047 → T048 → T049 → T050 → T051

**같은 파일 순차 수정 주의**: `VirtualAssetTable.tsx`(T034·T040·T042), `VirtualAssetPage.tsx`(T035·T038·T043)는 병행 금지.

### Parallel Opportunities

- Phase 8: T025 ∥ T026
- Phase 9: T032 ∥ (T028→T029→T030→T031) — T027 완료 후
- Phase 11의 T036은 Phase 10의 T033·T034와 파일이 겹치지 않아 병행 가능

---

## Implementation Strategy (Phase 2)

**MVP(API) = Phase 8~10 (T024~T035)**: 계약 확인 + DTO·mapper·query + 실서버 호스트 목록 표시. 이 시점에 실데이터 목록 데모가 가능하다(펼침은 비어 있음).

**증분 순서**: 목록(T033~T035) → 분류·검색(T036~T038) → lazy VM 펼침(T039~T041) → 새로고침·캐시(T042~T044) → 정리·검증(T045~T051).

### 주의

- **미지원·미검증 항목은 완료 처리하지 않는다** — 브라우저에서 확인하지 못한 시나리오는 quickstart `[ ]`와 해당 태스크 `[ ]`를 유지하고 완료 보고에 명시한다.
- 계약에 없는 파라미터(검색·정렬·페이지)를 요청에 추가하지 않는다.
- 하위 조회 실패를 상위 목록 오류로 승격시키지 않는다.
- `vmCount`를 조회 결과 길이로 덮어쓰지 않는다.
- `null`과 `0`, `null`과 빈 배열을 구분한다.
- API 실패 시 fixture·더미 데이터로 대체하지 않는다.

---

## Notes (Phase 2)

- 추가 28 태스크(T024~T051): Setup 3 · Foundational 6 · US1 3 · US2 3 · US3 3 · US4 3 · Polish 7
- [P] 3건: T025, T026, T032
- Phase 1 태스크 T001~T023과 완료 체크는 변경하지 않는다(이력 보존)

## Phase 2 실행 기록 (2026-09-14, /speckit-implement)

- T024: `/v3/api-docs` 재조회 — 두 endpoint 파라미터(hosts 없음 / vms path `hostId`)·`HostSummary` 13필드·`HostVm` 7필드·envelope(`success/data/message`)·required 없음 모두 조사 시점과 동일. 실서버 실측(7호스트, VM 71건)도 §7과 일치.
- T029: `MappingError`는 tsconfig `erasableSyntaxOnly` 때문에 생성자 파라미터 프로퍼티 대신 명시 필드로 선언.
- T039: 중첩 Table의 내장 empty·skeleton은 높이가 정해지지 않은 펼침 패널 안에서 잘려 보여(구현 검증에서 확인) 로딩·0건을 **문구**로 표시하도록 조정("가상서버 목록을 불러오는 중입니다." / "가상서버가 없습니다."). 데이터가 있을 때만 Table을 렌더한다.
- T044: B15의 "5분 대기"는 실시간 대기 대신 `focus`·`visibilitychange`·`online` 이벤트 디스패치 후 요청 0건 + 코드에 `refetchInterval` 부재로 판정.
- T048: 금지 패턴 grep에서 `fetch\(`가 `refetch(`에 매칭되어 패턴을 `(^|[^e])fetch\(`로 정정.
- T049: B10 네트워크 오류 문구는 MCP 탭 `visibilityState=hidden`에서 TanStack 재시도가 멈춰 최종 상태를 관찰하지 못함 → 403(재시도 없음) 경로로 오류 표시·이전 행 미표시를 확인. B9 하위 오류는 계약 위반(`MappingError`, 재시도 없음) 경로로 확인.
- 분석(/speckit-analyze) 지적 F1~F9·D1·D2·B1은 T047에서 함께 정정.
