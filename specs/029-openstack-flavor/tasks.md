# Tasks: Openstack 컴퓨트 > 사양 UI

**Input**: Design documents from `/specs/029-openstack-flavor/`

**Prerequisites**: plan.md(D-1~D-12, 구현 순서 6단계), spec.md(US1~US5, FR-001~063), research.md(R-01~R-17), data-model.md(§1~§7), contracts/(ui-contract §1~§9 · repository-contract C-1~C-7), quickstart.md(V-01~V-25, Figma 대조 체크), figma-screens/01~04

**Tests**: 저장소 러너는 `node --test "tests/**/*.test.ts"`(순수 함수만, React 렌더 불가). 사용자가 요구한 세 회귀 — (a) 목록·상세 값 불일치, (b) 다른 행 선택 후 이전 상세 잔존, (c) 검색·페이지 전환 후 잘못된 행 강조 — 는 순수 함수 단위 테스트(화면 모델 셀렉터·선택 정리 규칙·포맷 동일성)와 quickstart 브라우저 검증(V-03·V-04·V-11·V-23~V-25)으로 나누어 포함한다. 선택 정리 규칙은 테스트 가능하도록 순수 함수 `reconcileSelection`으로 분리한다.

**Organization**: 사용자가 지정한 7개 항목을 phase에 대응시켰다. ① 인벤토리·매핑 → Phase 1 / ② fixture·이력 빈 상태 → Phase 2 / ③ 목록·검색·정렬·페이지네이션 → Phase 3(US1) / ④ 행 선택·하단 상세·행위 이력 탭 → Phase 4(US2)·Phase 5(US3) / ⑤ 상세 경로·직접 진입 + ⑥ 빈 상태·잘못된 ID → Phase 6(US4) / 화면 전환 → Phase 7(US5) / ⑦ 시각 비교·접근성·라우트 회귀 → Phase 8.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일·미완료 의존 없음 → 병렬 가능
- **[Story]**: US1~US5(스토리 phase만)

---

## Phase 1: Setup — Figma 인벤토리·innogrid 매핑 확정 (사용자 항목 ①)

**Purpose**: specify·plan 단계 조사 결과를 구현 직전에 재확인하고 계약 문서에 고정한다. 코드 수정 없음.

- [X] T001 `specs/029-openstack-flavor/figma-screens/01~04` 4장을 `spec.md` 「Figma 화면 상태 인벤토리」·`contracts/ui-contract.md` §2·§3과 다시 대조해 툴바 요소 수(목록 7: 생성·삭제·액션·구분선·검색·엑셀·새로고침 / 상세 2: 삭제·액션), 9컬럼 라벨·순서, 탭 라벨(상세·행위 이력), 상세 10항목 좌우 배치가 일치함을 확인하고 차이가 있으면 ui-contract.md를 수정한다
- [X] T002 [P] `node_modules/@innogrid/ui/dist/*.d.ts`에서 `TableProps`(`rowSelection`·`setRowSelection`·`useMultiSelect`·`emptyMessage`·`useClientPagination`)·`TabsProps`(`labels`·`components`)·`IconButtonProps.icon`에 `excel`·`refresh`·`SearchInputProps.onSearch`·`customSize`가 028 사용 형태 그대로 존재하는지 확인하고 `research.md` R-16 아래에 "설치본 재확인 2026-10-02" 한 줄을 기록한다(헌장 I: MCP·설치본 미검증 API 사용 금지)
- [X] T003 [P] `src/pages/openstack/OpenstackVirtualServerPage.tsx`·`src/features/openstack-virtual-server/components/{OpenstackServerTable,OpenstackServerDetailPanel,OpenstackServerTabTable,OpenstackServerTabToolbar}.tsx`·`components/tabs/useTabTableState.ts`를 읽어 복제할 관례(`setRowSelectionKeepingCurrent`, `pageResetKey`, `refreshKey`, `grid h-[520px]`, `grid h-[300px]`, 절대 배치 "상세 보기", 탭 콘텐츠 `key={id}`)가 `plan.md` D-2~D-6과 일치하는지 확인하고 다르면 plan을 갱신한다. 028 파일은 수정하지 않는다
- [X] T004 [P] `src/shared/components/{KeyValueTable,ContentCard,EmptyTabContent}.tsx`의 props(`items`·`fullWidthLastRow` / `title` / `message`)를 확인해 `data-model.md` §2(10항목·짝수 → `fullWidthLastRow` 불필요)와 맞는지 검증한다

---

## Phase 2: Foundational — 타입·fixture·repository·화면 모델 (사용자 항목 ②, 모든 스토리 선행)

**Purpose**: 모든 화면이 공유하는 데이터 경계·포맷·화면 모델·선택 규칙. 이 phase 완료 전에는 어떤 스토리도 시작하지 않는다.

- [X] T005 [P] `src/features/openstack-flavor/types/openstackFlavor.ts` — `OsFlavor`(id·deploymentZone·name·vcpus·memoryMb·rootDiskGb·ephemeralDiskGb·swapDiskGb·rxTxFactor·isPublic), `OsFlavorHistory`(id·flavorId·user·clientIp·operation·content·result·description|null·createdAt·completedAt|null), `OsFlavorDetailTabId = 'detail'|'history'`, `OsFlavorDetailTabDefinition = 'defined'|'headerOnly'`를 data-model.md §1 그대로 정의. 028 `Os*`·CMP 타입을 import하지 않는다
- [X] T006 [P] `src/features/openstack-flavor/repository/openstackFlavorRepository.ts` — repository-contract.md 인터페이스 3메서드(`listFlavors`·`getFlavor`·`listHistories`), `readonly` 반환, 쓰기·subscribe 없음(C-2). JSDoc에 C-7("빈 배열은 미제공을 뜻함") 명시
- [X] T007 `src/features/openstack-flavor/mocks/openstackFlavorFixtures.ts` — data-model.md §3 분포대로 사양 26건: ID `00000000-0000-4000-8000-0000000000NN`(01~26), 배포영역 `Openstack-A팜` 14·`Openstack-B팜` 12, 사양명 접두어 `m1.`(tiny·small·medium·large·xlarge)·`c2.`·`r2.`·`g1.`·`custom-`로 `"m1"` 5건·`"large"` 4건 이상 매칭, vCores 1·2·4·8·16·32·64 분포(동률 포함), memoryMb 512·1024·1536·2048·4096·8192·16384·32768·65536, rootDiskGb 0인 레코드 1건, ephemeralDiskGb 0·swapDiskGb 0 다수, rxTxFactor 1 대부분·1.5·2 일부, isPublic false 5건, 배열 순서는 vCores 비정렬. Figma 수치 조합(4/12288/40, 2/4/10) 미포함. `satisfies readonly OsFlavor[]`. `Math.random`·`Date.now` 금지. `EMPTY_HISTORIES: readonly OsFlavorHistory[] = []` 상수 export(R-04)
- [X] T008 `src/features/openstack-flavor/repository/fixtureOpenstackFlavorRepository.ts` — 모듈 로드 시 `Map<string, OsFlavor>` 1회 생성, `listFlavors()`는 시드 배열 동일 참조, `getFlavor(id)`는 Map 조회(미존재 `undefined`, throw 없음), `listHistories()`는 항상 `EMPTY_HISTORIES` 동일 참조(C-3·C-4·C-7). `export const fixtureOpenstackFlavorRepository: OpenstackFlavorRepository`
- [X] T009 [P] `src/features/openstack-flavor/model/openstackFlavorPresentation.ts` — `formatMemory(mb)`(1024 배수 → `"N GB"`, 아니면 `"N MB"`), `gb(n)` → `"N GB"`(0 포함), `yesNo(b)`, `textOrDash(v)`, 고정 문구 상수(ui-contract §6: `SELECT_HINT_MESSAGE`="사양을 선택하면 상세 정보가 표시됩니다.", `EMPTY_LIST_MESSAGE`, `EMPTY_SEARCH_MESSAGE`, `EMPTY_HISTORY_MESSAGE`="행위 이력이 없습니다.", `FLAVOR_NOT_FOUND_MESSAGE`="존재하지 않는 사양입니다.", `SEARCH_PLACEHOLDER`, `DISABLED_TITLE_UNDEFINED`)
- [X] T010 [P] `src/features/openstack-flavor/model/openstackFlavorSearch.ts` — `normalizeKeyword(k)`(trim·소문자), `matchesFlavorSearch(flavor, keyword)`(사양명 부분 일치만, 빈 keyword true — R-05), `matchesByField<T>(row, keyword, pick)`(행위 이력 탭용)
- [X] T011 [P] `src/features/openstack-flavor/model/detailTabs.ts` — `OsFlavorDetailTab {id,label,definition,figmaNode}`, `LIST_PANEL_TABS = [detail('상세','defined','609:11586'), history('행위 이력','headerOnly','609:12655')]`, `DETAIL_PAGE_TABS = LIST_PANEL_TABS.filter(id !== 'detail')`(1개), `HISTORY_COLUMN_LABELS = ['사용자','접속 IP','작업','내용','결과','설명','생성 일시','완료 일시','상세보기'] as const`(FR-043)
- [X] T012 `src/features/openstack-flavor/model/flavorDetailItems.ts` — `buildFlavorDetailItems(flavor): KeyValueItem[]` data-model.md §2 순서 10개(배포영역·ID·사양명·vCores·Memory·디스크 총계·Ephemeral 디스크·Swap 디스크·RX/TX 요인·공용). T009 포맷 함수 사용(목록 셀과 동일 함수 — FR-031 근거). `KeyValueItem` 타입은 `src/shared/components/KeyValueTable`에서 import
- [X] T013 `src/features/openstack-flavor/model/flavorScreenModel.ts` — `OsFlavorScreenModel {flavor, detailItems, histories}`와 `selectFlavorScreenModel(repository, flavorId): OsFlavorScreenModel | null`(data-model §6, R-14). `getFlavor` 미존재 → `null`. 하단 패널·상세 페이지의 유일한 입력
- [X] T014 [P] `src/features/openstack-flavor/model/flavorSelection.ts` — 순수 함수 `reconcileSelection(rowSelection: RowSelection, visibleIds: ReadonlySet<string>): RowSelection` — 선택 ID가 `visibleIds`(검색 **필터 결과 전체**, 페이지 아님)에 없으면 `{}`, 있으면 입력 그대로(참조 유지). `selectedIdOf(rowSelection): string | null`(true인 첫 키). `keepCurrentIfEmpty(prev, next)`(next가 모두 false면 prev — 재클릭 유지). R-15·FR-020·023의 테스트 가능 지점
- [X] T015 [P] `tests/openstack-flavor/fixtureIntegrity.test.ts` — data-model §4: ID 26건 이상·유일·`^00000000-0000-4000-8000-\d{12}$` 형식, 숫자 필드 정수(rxTxFactor 제외)·음수 없음, `memoryMb % 1024 !== 0` ≥ 1건과 `=== 0` ≥ 1건, `ephemeralDiskGb === 0`·`swapDiskGb === 0`·`isPublic === false`·`rootDiskGb === 0` 각 ≥ 1, 배포영역 distinct ≥ 2, `"m1"` 매칭 ≥ 5·`"large"` ≥ 4, `listHistories(anyId).length === 0`이고 두 번 호출 참조 동일, `getFlavor(id) === listFlavors().find(...)` 참조 동일(C-3), Figma 자리표시자 조합(vcpus 4 & memoryMb 12288 & rootDiskGb 40) 없음
- [X] T016 [P] `tests/openstack-flavor/flavorScreenModel.test.ts` — (a) 값 불일치 방지: 26건 전수에 대해 `selectFlavorScreenModel(repo, id).detailItems`의 ID 항목 값 === id, 사양명·배포영역 === flavor 필드, Memory 항목 값 === `formatMemory(flavor.memoryMb)`, 디스크 3항목 === `gb(...)`, 공용 === `yesNo(...)`, 항목 라벨 순서가 data-model §2와 동일(10개); 미존재 ID → `null`; (b) 잔존 방지: A 조회 후 B 조회 시 B 모델의 `flavor.id`·모든 detailItems가 A 값을 하나도 포함하지 않음(A·B는 모든 필드가 다른 두 레코드 선택), `histories`는 항상 빈 배열
- [X] T017 [P] `tests/openstack-flavor/flavorSelection.test.ts` — (c) 잘못된 강조 방지: `reconcileSelection({A:true}, set(B,C))` → `{}`; `reconcileSelection({A:true}, set(A,B))` → 동일 참조; 빈 선택 입력 → 동일 참조; `keepCurrentIfEmpty({A:true}, {A:false})` → `{A:true}`; `keepCurrentIfEmpty({A:true}, {B:true})` → `{B:true}`; `selectedIdOf({})` → `null`. 페이지 전환 시나리오: visibleIds가 필터 결과 전체(26건)이고 선택이 3페이지 행이어도 유지됨을 명시 테스트
- [X] T018 [P] `tests/openstack-flavor/openstackFlavorPresentation.test.ts` — `formatMemory(512)`="512 MB", `(1536)`="1536 MB", `(1024)`="1 GB", `(2048)`="2 GB", `(65536)`="64 GB"; `gb(0)`="0 GB"; `yesNo`; `tests/openstack-flavor/openstackFlavorSearch.test.ts` — 공백만 → 전체, 대소문자 무시(`LARGE`), 배포영역 문자열(`Openstack-A팜`)은 0건, 사양명 부분 일치, `matchesByField`
- [X] T019 [P] `tests/openstack-flavor/platformSeparation.test.ts` — 028 `platformSeparation.test.ts`와 같은 소스 텍스트 방식: `openstackMenuTree.ts`에 `/openstack/compute/flavor` 포함, CMP `menuTree.ts`에 `/openstack` 없음, `resolvePlatformId('/openstack/compute/flavor/00000000-0000-4000-8000-000000000001')`==='openstack'; `src/features/openstack-flavor/**`·`src/pages/openstack/OpenstackFlavor*.tsx` 소스에 `openstack-virtual-server`·`virtual-server-group`·`virtual-assets`·`resource-explorer` import 문자열이 없음(feature 간 import 금지)

**Checkpoint**: `npm test` 통과(T015~T019 green). 이후 스토리 착수.

---

## Phase 3: User Story 1 — 사양 목록 조회 (P1) 🎯 MVP (사용자 항목 ③)

**Goal**: `/openstack/compute/flavor`가 미구현 안내 대신 9컬럼 목록·툴바·페이지네이션을 보여주고 검색·정렬·페이지 이동·새로고침이 fixture에서 동작한다.

**Independent Test**: quickstart V-01·V-02·V-10·V-12·V-13·V-14·V-18.

- [X] T020 [US1] `src/app/router.tsx` — `openstackPageElements`에 `'/openstack/compute/flavor': <OpenstackFlavorPage />`, `openstackPageHandles`에 `{ breadcrumb: ['OPENSTACK','컴퓨트','사양'], title: '사양' }` 추가(주석: specs/029, Figma 608:198910). import 추가. CMP 맵·028 항목·`openstackMenuTree.ts`는 수정하지 않는다(D-1)
- [X] T021 [P] [US1] `src/features/openstack-flavor/components/OpenstackFlavorToolbar.tsx` — ui-contract §2.1: 생성(primary)·삭제(secondary)·액션(secondary `variant="iconNext"`) 모두 `disabled title={DISABLED_TITLE_UNDEFINED}`, 구분선 `h-7 w-px bg-gray-75`, `SearchInput`(value·onChange·`onSearch`·placeholder·`customSize={{width:240}}`), 우측 `IconButton icon="excel" tooltip="엑셀 내보내기" disabled title=…`·`IconButton icon="refresh" tooltip="새로고침" onClick=onRefresh`. 편집 버튼 없음. props `{ onSearch, onRefresh }`. `aria-label` 없음(버튼 텍스트가 라벨)
- [X] T022 [P] [US1] `src/features/openstack-flavor/components/OpenstackFlavorTable.tsx` — ui-contract §2.2 9컬럼 `ColDef<OsFlavor>[]`(`useMemo`): `accessorKey` 원시 숫자로 정렬, 셀만 `formatMemory`·`gb`·`yesNo`(공용은 `accessorFn: isPublic?1:0`). 모두 `enableSorting` 기본 true. `useTableSort`·`useTablePagination({pageIndex:0,pageSize:10})`·`useClientPagination`·`pageResetKey` → pageIndex 0 effect, `getRowId=row.id`, `rowSelection/setRowSelection`(단일, `useMultiSelect` 미지정), `emptyMessage = searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_LIST_MESSAGE`. `ColDef.size` 미지정. props `{ flavors, searchApplied, pageResetKey, rowSelection, setRowSelection }`
- [X] T023 [US1] `src/pages/openstack/OpenstackFlavorPage.tsx` — 주입 한 줄 `const repository: OpenstackFlavorRepository = fixtureOpenstackFlavorRepository`(C-5). 상태 `searchKeyword`·`pageResetKey`·`refreshKey`·`useTableSelection`. `flavors = repository.listFlavors()`, `filtered = useMemo(filter matchesFlavorSearch)`, `visibleIds = useMemo(new Set(filtered.map(id)))`, `useEffect(() => setRowSelection(prev => reconcileSelection(prev, visibleIds)))`(FR-023, T014), `setRowSelectionKeepingCurrent`(함수 updater 결과를 `keepCurrentIfEmpty`로 감쌈 — 재클릭 유지), `handleSearch`(검색어·`setRowSelection({})`·pageReset), `handleRefresh`(검색어 `''`·선택 해제·pageReset·refreshKey++). 레이아웃 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`, 툴바 `key=toolbar-{refreshKey}`, `<div className="grid h-[520px] shrink-0">` 안에 Table `key=table-{refreshKey}`. 하단은 이 단계에서 `SELECT_HINT_MESSAGE` 안내(`min-h-[120px]`)만(US2에서 교체). 페이지 안에 "사양" 제목을 중복 렌더하지 않는다(R-16)
- [X] T024 [US1] `npm run dev`로 V-01·V-02·V-10·V-12·V-13·V-14·V-18 수행: LNB **사양** 활성(가상서버 아님), breadcrumb 3단계, 9컬럼 순서, Memory "512 MB"/"1536 MB"/"N GB" 혼재, "0 GB", 10행 노출·내부 스크롤 없음, "전체 26"·"1 / 3", 검색 `m1`/`LARGE`/`Openstack-A팜`(0건)/공백, Memory 정렬이 MB 수치 순, 새로고침 전부 초기화, 이미지 등 다른 리프 미구현 유지. 결과를 `quickstart.md` 하단 "검증 기록" 절에 날짜와 함께 기록

**Checkpoint**: US1 단독 동작. 미구현 안내 소멸, 028 화면 불변.

---

## Phase 4: User Story 2 — 행 선택과 하단 상세 영역 (P1) (사용자 항목 ④ 전반)

**Goal**: 행 클릭 시 하이라이트 + 하단 탭 2개 + "상세 보기"가 나타나고, 상세 탭 10항목이 선택 행과 같은 값을 보이며, 선택 변경·해제 규칙이 R-01·R-15대로 동작한다.

**Independent Test**: quickstart V-03·V-06·V-11·V-23·V-24·V-25.

- [X] T025 [P] [US2] `src/features/openstack-flavor/components/FlavorDetailTab.tsx` — props `{ items: KeyValueItem[] }` → `<KeyValueTable items={items} />`(`fullWidthLastRow` 미지정, 10항목 5행). 래퍼 `pt-2`
- [X] T026 [US2] `src/features/openstack-flavor/components/OpenstackFlavorDetailPanel.tsx` — ui-contract §2.3: props `{ model: OsFlavorScreenModel, onClickDetail: (flavorId) => void }`. `<div className="relative">` 안에 비제어 `Tabs labels={LIST_PANEL_TABS.map(label)} components={[<FlavorDetailTab key={id} items={model.detailItems}/>, <FlavorHistoryTab key={id} .../>]}`(행위 이력 탭은 US3 T029 완성 전까지 `EmptyTabContent message={EMPTY_HISTORY_MESSAGE}` 자리표시) + `absolute right-0 top-0`에 `Button color="tertiary" onClick={() => onClickDetail(model.flavor.id)}>상세 보기`. JSDoc에 "선택 변경 시 재마운트 금지(D-2) — 탭 콘텐츠만 key" 명시
- [X] T027 [US2] `src/pages/openstack/OpenstackFlavorPage.tsx` 갱신 — `selectedId = selectedIdOf(rowSelection)`, `model = useMemo(() => selectedId === null ? null : selectFlavorScreenModel(repository, selectedId), [selectedId])`, `model === null ? 안내 : <OpenstackFlavorDetailPanel model={model} onClickDetail={(id) => navigate(`/openstack/compute/flavor/${id}`)} />`(key 없음). 경로 상수 `OPENSTACK_FLAVOR_PATH`는 T033의 `OpenstackFlavorUnavailable.tsx`에서 export하되 이 단계에서는 임시 리터럴 허용 후 T033에서 교체
- [X] T028 [US2] `npm run dev`로 V-03·V-06·V-11·V-23·V-24·V-25 수행: 3번째 행 하이라이트 색(Figma 연한 파랑)·탭 2개·"상세 보기" 위치, 상세 10항목 좌우 배치가 `02-row-tab-detail` 대조 일치, **9개 값이 목록 행과 동일·ID가 UUID**, A→B 행 전환 시 B 값만 표시(이전 값 잔존 없음), 재클릭 유지, 정렬로 3페이지로 이동한 선택 행은 패널 유지·해당 페이지에서만 하이라이트, 페이지 크기 50에서 선택 유지, 검색 Enter 시 해제. 결과를 quickstart 검증 기록에 추가

**Checkpoint**: US1+US2 동작. (a)·(b)·(c) 회귀가 브라우저에서도 재현되지 않음.

---

## Phase 5: User Story 3 — 행위 이력 탭 (P2) (사용자 항목 ④ 후반, 이력 빈 상태)

**Goal**: 행위 이력 탭에 검색창·새로고침·9컬럼 헤더·"행위 이력이 없습니다."·전체 0 페이지네이션이 표시되고, 어떤 사양·조작에서도 0건이며 목록 선택은 유지된다.

**Independent Test**: quickstart V-04·V-05.

- [X] T029 [P] [US3] `src/features/openstack-flavor/components/OpenstackFlavorTabToolbar.tsx` — 028 `OpenstackServerTabToolbar`와 같은 형태이되 동작 버튼 없음: `SearchInput`(`customSize={{width:260}}` — Figma 609:13594 폭 260, placeholder, `onSearch`) + 우측 `IconButton icon="refresh" tooltip="새로고침" onClick=onRefresh`. props `{ onSearch, onRefresh }`
- [X] T030 [P] [US3] `src/features/openstack-flavor/components/OpenstackFlavorTabTable.tsx` — 028 `OpenstackServerTabTable`과 같은 제네릭 표 래퍼: `grid h-[300px]`, `useTableSort`·`useTablePagination(0/10)`·`useClientPagination`·`pageResetKey` effect, props `{ columns, rows, getRowId, emptyMessage, pageResetKey }`. `useMultiSelect`·`rowSelection` 미지원(알람 탭 없음)
- [X] T031 [P] [US3] `src/features/openstack-flavor/components/tabs/useTabTableState.ts` — 028 동일: `keyword`·`pageResetKey`·`refreshKey`, `filtered = useMemo(rows.filter(matchesByField))`, `onSearch`(keyword·pageReset), `onRefresh`(keyword ''·pageReset·refreshKey++). 목록 선택은 건드리지 않음(FR-042)
- [X] T032 [US3] `src/features/openstack-flavor/components/FlavorHistoryTab.tsx` — props `{ histories: readonly OsFlavorHistory[] }`(항상 []). `useTabTableState(histories, row => row.user)`. `ColDef<OsFlavorHistory>[]` 9개: user·clientIp·operation·content·result·description(`textOrDash`)·createdAt·completedAt(`textOrDash`)·detail(`enableSorting:false`, `meta.enableTooltip:false`, 셀 `Button size="small" color="tertiary" disabled title=DISABLED_TITLE_UNDEFINED`). 헤더 라벨은 `HISTORY_COLUMN_LABELS` 순서와 일치(테스트 가능하도록 라벨 상수 사용). `<div key={refreshKey} className="flex flex-col gap-4 pt-2">` 안에 TabToolbar + TabTable(`emptyMessage={EMPTY_HISTORY_MESSAGE}` — 검색어 유무 무관, R-04). T026의 자리표시를 이 컴포넌트로 교체
- [X] T033 [US3] `npm run dev`로 V-04·V-05 수행: `03-row-tab-history` 대조(검색창 260·새로고침·9컬럼·상세보기 정렬 아이콘 없음·본문 높이·"전체 0"), 다른 행 클릭 후 **행위 이력 탭 유지**·여전히 0건, 탭 검색 Enter·헤더 클릭·새로고침 시 오류 없음·0건 유지·목록 선택 유지. 결과 기록

**Checkpoint**: 하단 영역 완성. 가짜 이력 행 0건 확인.

---

## Phase 6: User Story 4 — 별도 사양 상세 페이지 (P2) (사용자 항목 ⑤·⑥)

**Goal**: "상세 보기"로 `/openstack/compute/flavor/{flavorId}`에 진입하고, 직접 URL 입력·새로고침에서도 같은 화면이 나오며, 미존재 ID는 안내 + 목록 링크를 보인다.

**Independent Test**: quickstart V-07·V-08·V-09·V-20·V-21·V-22.

- [X] T034 [P] [US4] `src/features/openstack-flavor/components/OpenstackFlavorUnavailable.tsx` — `export const OPENSTACK_FLAVOR_PATH = '/openstack/compute/flavor'`, `<p role="status" className="text-[13px] text-gray-600">{FLAVOR_NOT_FOUND_MESSAGE}</p>` + `<Link to={OPENSTACK_FLAVOR_PATH} className="text-[13px] text-status-positive underline">목록으로 이동</Link>`(028 `OpenstackServerUnavailable` 구조). T027의 임시 리터럴을 이 상수로 교체
- [X] T035 [US4] `src/pages/openstack/OpenstackFlavorDetailPage.tsx` — `const { flavorId = '' } = useParams()`, `model = useMemo(() => selectFlavorScreenModel(repository, flavorId), [flavorId])`, `null` → `<OpenstackFlavorUnavailable />`. 레이아웃 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`: 툴바 `Button color="secondary" disabled title` 삭제 + `variant="iconNext"` 액션(생성 없음) → `<ContentCard title="상세 정보"><KeyValueTable items={model.detailItems} /></ContentCard>` → `<Tabs labels={DETAIL_PAGE_TABS.map(label)} components={[<FlavorHistoryTab key={flavorId} histories={model.histories}/>]} />`. "상세 보기" 버튼 없음(DIFF-004). 페이지 안에 "사양 상세" 제목 중복 렌더 없음
- [X] T036 [US4] `src/app/router.tsx` — 028 상세 라우트 바로 아래, `openstack/*` 앞에 `{ path: 'openstack/compute/flavor/:flavorId', element: <OpenstackFlavorDetailPage />, handle: { breadcrumb: ['OPENSTACK','컴퓨트','사양','상세'], title: '사양 상세' } satisfies AppRouteHandle }` 추가(주석: specs/029 R-13, DIFF-005)
- [X] T037 [US4] `specs/002-layout-redesign/contracts/routes.md` — Openstack 리프 표의 사양 행(`/openstack/compute/flavor`, `591:78954`)을 "**구현 — specs/029** (`OpenstackFlavorPage`, handle `['OPENSTACK','컴퓨트','사양']`/`사양`). 상세 `/openstack/compute/flavor/:flavorId` → `OpenstackFlavorDetailPage`, handle `[…,'상세']`/`사양 상세`"로 갱신. 다른 행·규칙 문장은 수정하지 않는다(FR-005, D-10)
- [X] T038 [US4] `npm run dev`로 V-07·V-08·V-09·V-20·V-21·V-22 수행: "상세 보기" → URL·breadcrumb 4단계·제목 "사양 상세"·LNB 사양 활성·삭제·액션 비활성·카드 10항목 값이 목록과 동일·행위 이력 탭 1개 0건·"상세 보기" 없음(`04-detail-page` 대조); URL 복사 → 새 탭 직접 진입 동일 화면; F5 3회 동일; `not-exist` → "존재하지 않는 사양입니다." + 링크 → 목록; 뒤로 가기 → 목록 초기 상태. 결과 기록

**Checkpoint**: 상세 경로 안정. 목록 상태 없이 직접 진입 가능.

---

## Phase 7: User Story 5 — 화면 전환과 격리 (P2)

**Goal**: 플랫폼 전환·메뉴 이동·직접 URL·좁은 폭에서 사양 화면이 올바르고 028·CMP 화면이 변경 전과 같다.

**Independent Test**: quickstart V-16·V-17·V-19 + 기존 테스트 유지.

- [X] T039 [US5] `npm run dev`로 V-16·V-17·V-19 수행: 사양 ↔ 가상서버(028) 왕복 시 028 화면·데이터 불변, 사양 복귀 시 초기 상태; CMP 전환 후 임의 CMP 화면 불변; 창 폭 1280에서 9컬럼 표 가로 스크롤·레이아웃 유지. 결과 기록
- [X] T040 [US5] `npm test` 전체 실행 — `tests/openstack-virtual-server/*`·`tests/navigation/*`·`tests/access-management/*`·`tests/alarm/*` 기존 테스트가 모두 통과함을 확인(SC-008). 실패 시 사양 feature가 공용 모듈을 건드렸는지 조사하고 되돌린다

**Checkpoint**: 모든 스토리 완료.

---

## Phase 8: Polish — 시각 비교·접근성·라우트 회귀·품질 게이트 (사용자 항목 ⑦)

**Purpose**: Figma 대조 체크 표 완료, 접근성 기본 확인, 회귀 테스트 보강, 게이트 통과, 문서 마감.

- [X] T041 [P] Figma 대조 체크(quickstart 「Figma 대조 체크 (R-17)」 표 4행): 브라우저 1920 폭에서 목록·하단 상세·하단 행위 이력·별도 상세를 캡처해 `figma-screens/01~04`와 나란히 비교, 대조 항목별 일치/의도된 차이를 표에 기입. 불일치는 ui-contract 기준으로 코드 수정(값·LNB 활성·breadcrumb 4단계·"상세 보기" 부재·빈 결과 문구는 의도된 차이)
- [X] T042 [P] 접근성 확인: 비활성 버튼 6종(목록 4·상세 2)에 `title`이 있어 포커스 시 안내가 읽히는지, 새로고침·엑셀 `IconButton`에 `tooltip`(접근 가능한 이름)이 있는지, 표 헤더 정렬 버튼이 키보드 Tab·Enter로 조작되는지, 행 선택이 키보드로 가능한지(설치본 Table 기본 동작 — 불가하면 quickstart 검증 기록에 "설치본 제약"으로 명시하고 코드 수정 없음), 미존재 ID 안내가 `role="status"`로 읽히는지, 하단 안내 문구 색(`text-gray-300`)은 028과 동일 토큰 사용. 결과를 quickstart 검증 기록에 추가
- [X] T043 [P] `tests/openstack-flavor/platformSeparation.test.ts` 보강 — `router.tsx` 소스 텍스트에서 `openstackPageElements` 블록에 `'/openstack/compute/flavor'` 키가 있고 CMP `pageElements` 블록에는 없음, 상세 라우트 `openstack/compute/flavor/:flavorId`가 `openstack/*` 앞에 선언됨(인덱스 비교), 028 상세 라우트 `openstack/compute/virtual-server/:serverId`가 그대로 존재함(라우트 회귀)
- [X] T044 [P] `tests/openstack-flavor/detailTabs.test.ts` — `LIST_PANEL_TABS` 순서 `['상세','행위 이력']`·definition·figmaNode, `DETAIL_PAGE_TABS` 길이 1·id `history`, `HISTORY_COLUMN_LABELS` 9개 순서가 spec 인벤토리 #3과 일치
- [X] T045 품질 게이트 `npm run build`(tsc -b && vite build) → `npm run lint` → `npm test` 순서로 실행, 오류 0 확인. Tailwind 4가 새 파일을 스캔하지 못해 클래스가 빠지면 dev 서버 재시작(메모리: innogrid-ui 검증 제약)
- [X] T046 `specs/029-openstack-flavor/quickstart.md` 「검증 기록」 절 마감(V-01~V-25 결과, Figma 대조 체크 표, 접근성 결과, 게이트 결과, 설치본 제약 사항). `spec.md` 「확인 필요 항목」 표에 구현 중 발견한 DIFF 추가(없으면 "추가 없음")
- [X] T047 완료 보고 준비: 변경 파일 목록(`router.tsx` 2곳, `002/contracts/routes.md` 1행, 신규 feature·pages·tests), 헌장 I 보고 문구("innogrid 부재로 직접 구현한 요소: 없음 — 2열 정의 리스트·카드는 기존 shared 재사용"), 남은 문제(DIFF-005 breadcrumb 단계·DIFF-006 이력 0건은 사용자 확인 권장)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 의존 없음. T002~T004 병렬
- **Phase 2 (Foundational)**: Phase 1 완료 후. T005·T006 → T007 → T008; T009·T010·T011 병렬(T005 후); T012는 T005·T009 후; T013은 T006·T012 후; T014는 T005 후; 테스트 T015~T019는 대상 모듈 완성 후 병렬. **모든 스토리를 차단**
- **Phase 3 (US1)**: Phase 2 완료 후. T020 ∥ T021 ∥ T022 → T023 → T024
- **Phase 4 (US2)**: US1(T023) 완료 후. T025 → T026 → T027 → T028
- **Phase 5 (US3)**: US2(T026) 완료 후. T029 ∥ T030 ∥ T031 → T032 → T033
- **Phase 6 (US4)**: US2(T027 navigate)·US3(T032 FlavorHistoryTab) 완료 후. T034 ∥ T035 → T036 → T037 → T038
- **Phase 7 (US5)**: US1~US4 완료 후. T039 ∥ T040
- **Phase 8 (Polish)**: 모든 스토리 완료 후. T041~T044 병렬 → T045 → T046 → T047

### User Story Dependencies

- **US1 (P1)**: Foundational만 의존. 단독 MVP
- **US2 (P1)**: US1의 페이지·표·선택 상태에 추가. 상세 탭은 Foundational 화면 모델만 필요
- **US3 (P2)**: US2의 패널에 탭 콘텐츠를 채움. 탭 툴바·표 래퍼는 독립 파일
- **US4 (P2)**: US2의 "상세 보기" 연결과 US3의 행위 이력 탭을 재사용. 라우트·페이지 자체는 독립
- **US5 (P2)**: 검증 전용. 코드 추가 없음

### Parallel Opportunities

- Phase 1: T002·T003·T004
- Phase 2: T005·T006 / T009·T010·T011·T014 / T015~T019
- Phase 3: T020·T021·T022
- Phase 5: T029·T030·T031
- Phase 6: T034·T035
- Phase 8: T041·T042·T043·T044

---

## Parallel Example: Phase 2

```bash
# 타입·인터페이스 동시 작성
Task: "T005 types/openstackFlavor.ts"
Task: "T006 repository/openstackFlavorRepository.ts"

# 타입 완료 후 모델 모듈 동시 작성
Task: "T009 model/openstackFlavorPresentation.ts"
Task: "T010 model/openstackFlavorSearch.ts"
Task: "T011 model/detailTabs.ts"
Task: "T014 model/flavorSelection.ts"

# 대상 모듈 완료 후 테스트 동시 작성
Task: "T015 tests/openstack-flavor/fixtureIntegrity.test.ts"
Task: "T016 tests/openstack-flavor/flavorScreenModel.test.ts"
Task: "T017 tests/openstack-flavor/flavorSelection.test.ts"
Task: "T018 tests/openstack-flavor/{openstackFlavorPresentation,openstackFlavorSearch}.test.ts"
Task: "T019 tests/openstack-flavor/platformSeparation.test.ts"
```

---

## Implementation Strategy

### MVP First (US1)

1. Phase 1 → Phase 2(`npm test` green) → Phase 3
2. **STOP and VALIDATE**: V-01·V-02·V-10·V-12·V-13·V-14·V-18
3. 이 시점에 `/openstack/compute/flavor` 미구현 안내가 사라지고 목록·검색·정렬·페이지네이션·새로고침이 동작

### Incremental Delivery

1. US2 추가 → 행 선택·하단 상세(값 일치·잔존 없음·강조 규칙) 검증
2. US3 추가 → 행위 이력 탭 0건 검증
3. US4 추가 → 상세 경로·직접 진입·미존재 ID 검증
4. US5 → 격리·회귀 검증
5. Polish → Figma 대조·접근성·게이트·문서

### 회귀 테스트 대응표 (사용자 요구)

| 회귀 | 단위 테스트 | 브라우저 |
|---|---|---|
| 목록·상세 값 불일치 | T016(26건 전수 포맷 동일성, 라벨 순서) | V-03·V-07(9개 값 비교) |
| 다른 행 선택 후 이전 상세 잔존 | T016(A→B 모델에 A 값 없음), T026 설계(패널 비재마운트 + 탭 콘텐츠 key) | V-03(A→B 전환)·V-04(탭 유지 + 내용 교체) |
| 검색·페이지 전환 후 잘못된 행 강조 | T017(`reconcileSelection`: 필터 이탈 시 해제, 페이지 이동 시 유지, 재클릭 유지) | V-11(검색 해제)·V-23(정렬로 페이지 이동)·V-24(크기 변경)·V-25(검색 항상 해제) |

---

## Notes

- 모든 코드 작업은 `src/features/openstack-flavor/`·`src/pages/openstack/OpenstackFlavor*.tsx`·`tests/openstack-flavor/` 신규 파일과 `router.tsx` 2곳, `002/contracts/routes.md` 1행에 한정한다. 028·CMP·`openstackMenuTree`·`NotImplementedPage`·`shared/` 수정 금지
- 가짜 성공·가짜 모달·가짜 다운로드·가짜 이력·가짜 로딩을 만들지 않는다. 비활성 버튼은 `title` 안내만
- 브라우저 검증은 탭을 포그라운드에 두고 1920 폭에서 수행한다(메모리: 브라우저 검증 함정)
- 각 phase checkpoint마다 `npm test` 실행
