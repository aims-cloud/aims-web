# Tasks: Openstack 컴퓨트 > 가상서버 UI

**Input**: Design documents from `/specs/028-openstack-virtual-server/`

**Prerequisites**: plan.md, spec.md, research.md(R-01~R-07), data-model.md, contracts/(ui-contract·repository-contract), quickstart.md(V-01~V-19), figma-screens/

**Tests**: 저장소 러너는 `node --test "tests/**/*.test.ts"`(순수 함수만, React 렌더 불가). 사용자가 요구한 세 가지 회귀 — (a) 목록·상세 fixture가 다른 가상서버를 가리키는 오류, (b) 행 변경 후 이전 상세가 남는 오류, (c) CMP 메뉴·페이지 회귀 — 는 순수 함수 단위 테스트(참조 무결성·패널 데이터 셀렉터·메뉴 트리 분리)와 quickstart 브라우저 검증(V-04·V-11·V-17·V-18)으로 나누어 포함한다.

**Organization**: 사용자가 지정한 8단계 순서를 phase에 대응시켰다. 1 인벤토리·매핑 → Phase 1 / 2 fixture·모델 → Phase 2 / 3 라우트·목록 + 4 검색·정렬·페이징·선택 → Phase 3(US1)·Phase 4(US2) / 5 상세 영역·탭 → Phase 5~8(US3·US4·US5·US6) / 상세 페이지 → Phase 9(US8) / 화면 전환·빈 결과 → Phase 10(US7) / 6 버튼·링크 확정 동작 + 7 빈 결과·긴 텍스트·작은 화면 + 8 시각 비교·동작 검증 → Phase 11.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일·미완료 의존 없음 → 병렬 가능
- **[Story]**: US1~US8(스토리 phase만)

---

## Phase 1: Setup — Figma 인벤토리·innogrid 매핑 확정 (사용자 순서 1)

**Purpose**: specify 단계 조사 결과를 구현 직전에 재확인하고 계약 문서에 고정한다.

- [X] T001 `specs/028-openstack-virtual-server/figma-screens/01~10` 10장을 `spec.md` 「Figma 화면 상태 인벤토리」와 다시 대조해 툴바 버튼 수·컬럼 라벨·탭 라벨·Badge 색이 `contracts/ui-contract.md` §2·§3과 일치함을 확인하고, 차이가 있으면 ui-contract.md를 수정한다(코드 수정 없음)
- [X] T002 [P] innogrid-ui MCP `get_component` Tabs(screen 탭)와 `node_modules/@innogrid/ui/dist/main.js`의 Tabs 구현을 대조해 `type` 4종 중 Figma `탭_small_세트`(13px·하단 2px 밑줄)에 해당하는 값을 확정하고 `research.md` R-02에 기록한다. 확정 불가 시 "기본값 유지, 구현 후 V-03에서 시각 대조"로 남긴다
- [X] T003 [P] `src/pages/topology/VirtualServerGroupPage.tsx`·`src/features/virtual-server-group/components/{VirtualServerGroupToolbar,VirtualServerGroupTable,VirtualServerGroupBottomPanel}.tsx`를 읽어 재사용할 관례(`setRowSelectionKeepingCurrent`, `pageResetKey`, `refreshKey`, `grid h-[520px]`, `data-skip-row-click`, 절대 배치 "상세 보기")가 `plan.md` D-2~D-6과 일치하는지 확인하고 다르면 plan을 갱신한다
- [X] T004 [P] `src/features/physical-assets/repository/{physicalAssetRepository,fixturePhysicalAssetRepository}.ts`와 `src/features/resource-optimization/`(읽기 전용 repository 선례)를 읽어 `contracts/repository-contract.md` C-1~C-7과 어긋나는 관례가 없는지 확인한다

---

## Phase 2: Foundational — 타입·fixture·repository·탭 모델 (사용자 순서 2, 모든 스토리 선행)

**Purpose**: 모든 화면이 공유하는 데이터 경계와 화면 모델. 이 phase 완료 전에는 어떤 스토리도 시작하지 않는다.

- [X] T005 [P] `src/features/openstack-virtual-server/types/openstackServer.ts` — `OsServerStatus`·`OsPowerState`·`OsVolumeStatus`·`OsAlarmLevel`·`OsHistoryResult`·`OsDetailTabId`·`OsDetailTabDefinition` 유니온과 `OsServer`·`OsServerVolume`·`OsServerPartition`·`OsServerActionLog`·`OsServerAlarmPolicy`·`OsServerTag`·`OsServerHistory` 인터페이스를 data-model.md §1·§2 필드 그대로 정의한다. CMP `VirtualServer`·`Vm*` 이름을 쓰지 않는다(FR-004)
- [X] T006 [P] `src/features/openstack-virtual-server/repository/openstackServerRepository.ts` — repository-contract.md 인터페이스 8메서드(`listServers`·`getServer`·`listVolumes`·`listPartitions`·`listActionLogs`·`listAlarmPolicies`·`listTags`·`listHistories`)를 `readonly` 반환 타입으로 정의. 쓰기·subscribe 없음(C-2)
- [X] T007 `src/features/openstack-virtual-server/mocks/openstackServerFixtures.ts` — research R-05 분포대로 시드 작성: 서버 23건(고정 UUID, 배포영역 2종, Active/Running 18·Shutoff/Shutdown 5, 잠금 3, 별칭 6, 이미지 3종, 사양 4종, 가용 구역 2종, 생성 일시 2026-06-01~25 상이), 볼륨 12건(9개 서버, 최대 3건 1개, 0건 14개), 파티션(4개 서버 2~4행, `usagePercent = round(used/total×100)`), 액션 로그(6개 서버, 12행 서버 1개), 알람 정책(3개 서버), 태그(5개 서버, 서버 `tags`와 이름 일치), 행위 이력(4개 서버, 11행 서버 1개). 검색용 토큰 `nfs`·`web`·`db`·별칭 전용 `backup`·IP `192.168.110.x`/`10.0.20.x`. 각 배열은 `satisfies readonly T[]`. `Math.random`·`Date.now` 금지(C-5)
- [X] T008 `src/features/openstack-virtual-server/repository/fixtureOpenstackServerRepository.ts` — 시드를 `serverId`별 `Map`으로 모듈 로드 시 1회 그룹핑하고, 같은 인자에 같은 참조·미존재 ID에 공유 `EMPTY` 상수를 반환(C-3·C-4). throw 없음(C-6). 페이지 주입용 `export const fixtureOpenstackServerRepository: OpenstackServerRepository`
- [X] T009 [P] `src/features/openstack-virtual-server/model/detailTabs.ts` — `OsDetailTab {id,label,definition,figmaNode}` 9개를 data-model.md §3 순서로 정의, `LIST_PANEL_TABS`(9개)와 `DETAIL_PAGE_TABS`(`detail` 제외 8개)를 같은 원본에서 파생, `tabIndexOf(id)` 헬퍼
- [X] T010 [P] `src/features/openstack-virtual-server/model/openstackServerPresentation.ts` — `textOrDash`·`yesNo`·`gb`·`percent`·`joinOrDash`·`serverStatusBadgeColor`·`powerStateBadgeColor`·`volumeStatusBadgeColor`(R-06, 반환 `BadgeProps['color']`) 및 고정 문구 상수(ui-contract §6: `DISABLED_TITLE_UNDEFINED`, `DISABLED_TITLE_API`, `EMPTY_LIST_MESSAGE`, `EMPTY_SEARCH_MESSAGE`, `SELECT_HINT_MESSAGE`, `LOG_TAB_NOTICE`, `CONSOLE_NOTICE`, `CONSOLE_API_NOTICE`, `SERVER_NOT_FOUND_MESSAGE`)
- [X] T011 [P] `src/features/openstack-virtual-server/model/openstackServerSearch.ts` — `normalizeKeyword(k)`(trim·소문자, 공백만 → `''`), `matchesServerSearch(server, keyword)`(name·alias·ipAddress 부분 일치, 빈 keyword true), 탭용 `matchesByField<T>(row, keyword, pick: (row)=>string)`
- [X] T012 [P] `src/features/openstack-virtual-server/model/detailPanelData.ts` — `selectDetailPanelData(repository, serverId): OsDetailPanelData | null`(server + 6개 하위 목록을 한 객체로 묶음, 미존재면 `null`). 하단 패널·상세 페이지가 같은 셀렉터를 쓰게 해 (b) "이전 상세 잔존" 오류를 단일 지점에서 막는다
- [X] T013 [P] `tests/openstack-virtual-server/fixtureIntegrity.test.ts` — (a) 참조 무결성: 모든 하위 fixture `serverId` ∈ 서버 ID 집합, 서버 `volumeIds` ↔ 볼륨 `id` 양방향 일치, 서버 `tags` ↔ 태그 탭 이름 일치, 서버 ID 유일, 파티션 `usagePercent` 재계산 일치; 분포: 서버 ≥ 23, 볼륨 0건 서버 존재, 볼륨 3건 서버 존재, 액션 로그 또는 행위 이력 11행 이상 서버 존재, `Shutoff` 서버 존재, 별칭 전용 토큰 `backup` 1건(FR-061·062)
- [X] T014 [P] `tests/openstack-virtual-server/detailPanelData.test.ts` — `selectDetailPanelData`가 반환한 모든 하위 행의 `serverId === 요청 ID`임을 서버 23건 전수 검사, 미존재 ID → `null`, 서버 A → B 연속 호출 시 B 결과에 A의 볼륨·태그가 하나도 없음(이전 상세 잔존 방지), 같은 ID 2회 호출 시 하위 배열 참조 동일(C-3)
- [X] T015 [P] `tests/openstack-virtual-server/openstackServerSearch.test.ts` — 공백만 → 전체, 대소문자 무시, 별칭 전용 토큰 매칭, IP 부분 일치, 미일치 0건; `tests/openstack-virtual-server/detailTabs.test.ts` — 9개 순서·라벨·definition이 spec 인벤토리와 일치, `DETAIL_PAGE_TABS`는 `detail` 제외 8개·순서 보존·첫 탭 `volume`
- [X] T016 [P] `tests/openstack-virtual-server/platformSeparation.test.ts` — (c) CMP 회귀 방지: `flattenLeafItems()`(CMP 트리)의 모든 path가 `/openstack`으로 시작하지 않고, `flattenLeafItems(openstackMenuTree)`의 모든 path가 `/openstack/`으로 시작하며 `/openstack/compute/virtual-server`가 포함되고, `resolvePlatformId('/openstack/compute/virtual-server/abc')`가 `'openstack'`, `resolvePlatformId('/topology/virtual-server-group')`가 `'cmp'`

**Checkpoint**: `npm test` 통과(T013~T016 모두 green). 이후 스토리 착수.

---

## Phase 3: User Story 1 — 가상서버 목록 조회 (P1) 🎯 MVP (사용자 순서 3·4)

**Goal**: `/openstack/compute/virtual-server`가 미구현 안내 대신 12컬럼 목록·툴바·페이지네이션을 보여주고 검색·정렬·페이지 이동이 fixture에서 동작한다.

**Independent Test**: quickstart V-01·V-02·V-10·V-12·V-13·V-14·V-18.

- [X] T017 [US1] `src/app/router.tsx` — `openstackPageElements: Partial<Record<string, ReactElement>>`와 `openstackPageHandles: Partial<Record<string, AppRouteHandle>>` 맵을 `pageHandles` 아래에 신설하고 `'/openstack/compute/virtual-server'`에 `<OpenstackVirtualServerPage />`·`{breadcrumb:['OPENSTACK','컴퓨트','가상서버'], title:'가상서버'}`를 등록. `openstackLeafRoutes`를 `element: openstackPageElements[item.path] ?? <NotImplementedPage />, handle: openstackPageHandles[item.path]`로 변경. 주석에 028 R-01과 "CMP pageElements 미조회 유지" 명시. CMP `leafRoutes`·`pageElements`·`pageHandles`는 수정하지 않는다
- [X] T018 [P] [US1] `src/features/openstack-virtual-server/components/OpenstackServerToolbar.tsx` — ui-contract §2.1: 생성(primary)·편집·삭제·액션(iconNext) 모두 `disabled title={DISABLED_TITLE_UNDEFINED}`, 구분선 `h-7 w-px bg-gray-75`, `SearchInput`(240, placeholder, `onSearch`), 우측 `IconButton icon="excel" disabled tooltip="엑셀 내보내기" title=…`·`IconButton icon="refresh" tooltip="새로고침" onClick=onRefresh`. props `{ onSearch, onRefresh }`
- [X] T019 [P] [US1] `src/features/openstack-virtual-server/components/OpenstackServerTable.tsx` — ui-contract §2.2 12컬럼 `ColDef<OsServer>[]`(`useMemo`), 상태·전원 Badge 셀(`meta.enableTooltip:false`), 잠금 `yesNo`, 모니터링 셀 `data-skip-row-click` + `Button size="small" color="tertiary" disabled title`·`enableSorting:false`. `useTableSort`·`useTablePagination({pageIndex:0,pageSize:10})`·`useClientPagination`·`pageResetKey` → pageIndex 0 effect. props `{ servers, searchApplied, pageResetKey, rowSelection, setRowSelection }`. `emptyMessage = searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_LIST_MESSAGE`
- [X] T020 [US1] `src/pages/openstack/OpenstackVirtualServerPage.tsx` — 주입 한 줄 `const repository: OpenstackServerRepository = fixtureOpenstackServerRepository`(C-7). 상태: `searchKeyword`·`pageResetKey`·`refreshKey`·`useTableSelection`. `servers = repository.listServers()`, `filtered = useMemo(filter matchesServerSearch)`, `handleSearch`(검색어·선택 해제·pageReset), `handleRefresh`(검색어 `''`·선택 해제·pageReset·refreshKey++). 레이아웃 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`, 툴바 `key=toolbar-{refreshKey}`, `<div className="grid h-[520px] shrink-0">` 안에 Table `key=table-{refreshKey}`. 하단은 이 단계에서 `SELECT_HINT_MESSAGE` 안내만(US2에서 교체)
- [X] T021 [US1] `npm run dev`로 V-01·V-02·V-10·V-12·V-13·V-14·V-18 수행. 12컬럼 순서·Badge 색·10행 노출·"전체 23 / 1 / 3"·다른 Openstack 리프 미구현 유지 확인. 결과를 `quickstart.md` 하단 "검증 기록" 절에 날짜와 함께 기록

**Checkpoint**: 목록 단독으로 데모 가능(MVP).

---

## Phase 4: User Story 2 — 행 선택과 상세 영역 열기 (P1) (사용자 순서 4·5)

**Goal**: 행 클릭 시 단일 선택 하이라이트 + 하단 패널(탭 9개 + 상세 보기)이 열리고, 행 전환·검색·새로고침에서 선택 상태가 모순 없이 유지·해제된다.

**Independent Test**: quickstart V-03(패널 표시·탭 라벨)·V-04 전반(행 전환 시 탭 유지)·V-11·V-14.

- [X] T022 [US2] `src/features/openstack-virtual-server/components/OpenstackServerDetailPanel.tsx` — props `{ data: OsDetailPanelData, onClickDetail(serverId) }`. `relative` 래퍼 + 비제어 `<Tabs labels={LIST_PANEL_TABS.map(t=>t.label)} components={[...]} />` + `absolute right-0 top-0`의 `Button color="tertiary"` "상세 보기". 각 탭 콘텐츠는 `key={data.server.id}`로 렌더(R-02). 이 단계에서는 9개 모두 `EmptyTabContent` 자리표시(US3~US6에서 교체)
- [X] T023 [US2] `src/pages/openstack/OpenstackVirtualServerPage.tsx` — `selectedId = Object.keys(rowSelection).find(…) ?? null`, `selectedServer = filtered.find(id)`, `useEffect`: `selectedId !== null && selectedServer === undefined → setRowSelection({})`(FR-023). `setRowSelectionKeepingCurrent`(빈 선택 무시, 022 동일). `panelData = useMemo(() => selectedServer ? selectDetailPanelData(repository, selectedServer.id) : null)`. 패널은 `key` 없이 조건부 렌더(선택 없음 → 안내, 있음 → `OpenstackServerDetailPanel`). `onClickDetail → navigate(`/openstack/compute/virtual-server/${id}`)`
- [X] T024 [US2] 브라우저 검증: 행 A 클릭 → 패널·상세 탭 활성, 탭을 볼륨으로 바꾼 뒤 행 B 클릭 → 탭 볼륨 유지·내용 B, 같은 행 재클릭 → 유지, A가 빠지는 검색 → 선택 해제·안내 상태, 새로고침 → 선택 해제. V-03 전반·V-04 전환·V-11·V-14 기록

**Checkpoint**: 선택 상태 모델 완성. 이후 탭 phase는 독립 병렬 가능.

---

## Phase 5: User Story 3 — 상세 탭 (P1) (사용자 순서 5)

**Goal**: 상세 탭이 Figma 608:181339의 26항목을 2열로 표시하고 값이 목록 행과 일치한다.

**Independent Test**: quickstart V-03 후반(26항목 순서·좌우·전체 폭·값 일치·페이지 스크롤).

- [X] T025 [P] [US3] `src/features/openstack-virtual-server/components/OpenstackServerDetailItems.tsx` — `buildDetailItems(server: OsServer): KeyValueItem[]` 26항목을 data-model §2 "상세 항목" 순서(좌·우 교대)로 생성 + 설명·태그 2항목을 끝에 추가. 연결된 볼륨은 `<span className="text-status-positive underline">`(클릭 없음), 보안그룹·태그 `joinOrDash`, vCore 숫자, Memory·Disk `gb`, 상태·전원 상태는 목록과 같은 원문 텍스트
- [X] T026 [US3] `OpenstackServerDetailPanel.tsx` 상세 탭 슬롯을 `<div className="pt-2"><KeyValueTable items={buildDetailItems(data.server)} fullWidthLastRow /></div>`로 교체. `KeyValueTable`은 2쌍/행이므로 26항목 → 13행 + 설명·태그는 각각 단독 행이 되도록 items 배열 끝에 `{label:'설명'}`·`{label:'태그'}`를 홀수 위치로 맞추거나(2개 → 1행 2쌍이 되면 Figma와 다름) 두 항목을 별도 `KeyValueTable fullWidthLastRow` 두 개로 렌더해 전체 폭을 보장한다 — 구현 후 V-03으로 확인
- [X] T027 [US3] 브라우저 검증 V-03: 15행 전부 페이지 스크롤로 도달, 패널 내부 스크롤 없음, 좌우 배치·순서 Figma 02 대조, 선택 행과 값 동일(배포영역·가상서버명·IP·상태·전원·잠금·이미지명·사양·가용 구역·생성 일시)

---

## Phase 6: User Story 4 — 볼륨 탭 (P2) (사용자 순서 5)

**Goal**: 볼륨 탭 표·툴바가 Figma 608:182667과 일치하고 선택 서버의 볼륨만 검색·정렬·페이징된다. 탭 공용 컴포넌트를 여기서 만든다.

**Independent Test**: quickstart V-04·V-15.

- [X] T028 [P] [US4] `src/features/openstack-virtual-server/components/OpenstackServerTabToolbar.tsx` — props `{ actions: {label: string; disabled: true; title: string}[]; searchPlaceholder?; onSearch; onRefresh }`. 버튼들(`Button color="secondary" disabled title`) → 구분선(actions 비어 있으면 생략) → `SearchInput`(240) → 우측 `IconButton icon="refresh"`
- [X] T029 [P] [US4] `src/features/openstack-virtual-server/components/OpenstackServerTabTable.tsx` — 제네릭 `{ columns: ColDef<T>[]; rows: readonly T[]; getRowId; searchApplied; pageResetKey; emptyMessage?; useMultiSelect?; rowSelection?; setRowSelection? }`. `grid h-[300px]` 래퍼, `useTableSort`·`useTablePagination({0,10})`·`useClientPagination`·pageReset effect, `emptyMessage = searchApplied ? EMPTY_SEARCH_MESSAGE : '표시할 데이터가 없습니다.'`
- [X] T030 [US4] `src/features/openstack-virtual-server/components/tabs/VolumeTab.tsx` — props `{ volumes: readonly OsServerVolume[] }`. 로컬 `keyword`·`pageResetKey`·`refreshKey`, `filtered = useMemo(matchesByField name)`. 툴바 actions 추가·연결 해제(disabled, `DISABLED_TITLE_UNDEFINED`), 컬럼 7개(ui-contract §3: 크기 `gb`, 상태 Badge `volumeStatusBadgeColor`, 부팅 가능 `yesNo`). 탭 새로고침 = keyword `''` + refreshKey++(툴바·표 재마운트). `OpenstackServerDetailPanel` 볼륨 슬롯에 `<VolumeTab key={id} volumes={data.volumes} />` 연결
- [X] T031 [US4] 브라우저 검증 V-04·V-15: 볼륨 3건·0건·1건 서버 전환 시 탭 유지·내용 교체·표 높이 동일, `In Use` 녹색, 0건 문구·전체 0, 탭 검색·정렬 후 탭 새로고침 시 목록 선택·탭 유지. Figma 03 대조

---

## Phase 7: User Story 5 — 파티션·액션 로그·알람·태그·행위 이력 탭 (P2) (사용자 순서 5)

**Goal**: 헤더만 정의된 5개 탭이 Figma 컬럼·툴바대로 표시되고 fixture로 검색·정렬·페이징·빈 결과가 동작한다.

**Independent Test**: quickstart V-05.

- [X] T032 [P] [US5] `components/tabs/PartitionTab.tsx` — actions 없음, 검색 마운트 포인트, 컬럼 7개(`gb`·`percent`). `OpenstackServerDetailPanel` 슬롯 연결
- [X] T033 [P] [US5] `components/tabs/ActionLogTab.tsx` — actions 없음, 검색 요청 ID, 컬럼 3개. 슬롯 연결
- [X] T034 [P] [US5] `components/tabs/AlarmTab.tsx` — actions 생성·편집·삭제(모두 disabled), 검색 정책명, `useMultiSelect` + `HeaderCheckbox`/`CellCheckbox` 선두 컬럼(`enableSorting:false`) + 9컬럼(알림 발송 `yesNo`). 로컬 `useTableSelection`은 어떤 동작과도 연결하지 않음(FR-043). 슬롯 연결
- [X] T035 [P] [US5] `components/tabs/TagTab.tsx` — actions 할당·해제(disabled), 검색 태그 이름, 컬럼 2개. 슬롯 연결
- [X] T036 [P] [US5] `components/tabs/HistoryTab.tsx` — actions 없음, 검색 사용자, 컬럼 9개(마지막 "상세보기" 셀 `Button size="small" color="tertiary" disabled title`, `enableSorting:false`). 슬롯 연결
- [X] T037 [US5] 브라우저 검증 V-05: 5개 탭 툴바·컬럼 Figma 04~08 대조, 알람 체크 선택 가능·버튼 계속 비활성, 액션 로그 12행 서버 "1 / 2" 페이징, 행위 이력 상세보기 비활성, 0건 서버에서 빈 문구

---

## Phase 8: User Story 6 — 로그·콘솔 탭 (P3) (사용자 순서 5·6)

**Goal**: 로그 탭은 정의 미확정 안내, 콘솔 탭은 Figma 문구 + 비활성 연결 버튼만 표시한다.

**Independent Test**: quickstart V-06.

- [X] T038 [P] [US6] `components/tabs/LogTab.tsx` — `<EmptyTabContent message={LOG_TAB_NOTICE} />`. 슬롯 연결
- [X] T039 [P] [US6] `components/tabs/ConsoleTab.tsx` — `div.flex.min-h-[450px].flex-col.items-center.justify-center.gap-4.bg-gray-10` 안에 `CONSOLE_NOTICE` 텍스트, `Button color="secondary" disabled title={DISABLED_TITLE_API}` "연결", 아래 `CONSOLE_API_NOTICE` 13px 회색 텍스트. `window.open`·iframe·터미널 없음. 슬롯 연결
- [X] T040 [US6] 브라우저 검증 V-06: 두 탭 표시, 연결 클릭 시 새 창·요청 0. Figma 09 대조

---

## Phase 9: User Story 8 — 가상서버 상세 페이지 (P2) (사용자 순서 3·5·6)

**Goal**: "상세 보기"가 `/openstack/compute/virtual-server/:serverId`로 이동하고 상세 정보 카드 + 탭 8개가 Figma 608:195830대로 표시된다.

**Independent Test**: quickstart V-07·V-08·V-09.

- [X] T041 [P] [US8] `src/features/openstack-virtual-server/components/OpenstackServerUnavailable.tsx` — `SERVER_NOT_FOUND_MESSAGE` + `<Link to="/openstack/compute/virtual-server" className="text-[13px] text-status-positive underline">목록으로 이동</Link>`(022 `GroupUnavailable` 구조)
- [X] T042 [US8] `src/pages/openstack/OpenstackVirtualServerDetailPage.tsx` — `useParams().serverId` → `selectDetailPanelData(repository, serverId)`; `null`이면 T041. 레이아웃 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`: 툴바 행(편집·삭제 `Button color="secondary" disabled`, 액션 `variant="iconNext" disabled`, 모두 `DISABLED_TITLE_UNDEFINED`) → `<ContentCard title="상세 정보">` + `buildDetailItems` KeyValueTable(T026과 같은 렌더 방식) → `<Tabs labels={DETAIL_PAGE_TABS…} components={[Volume…Console 8개]} />`. "상세 보기" 버튼 없음
- [X] T043 [US8] `src/app/router.tsx` — `...openstackLeafRoutes` 뒤, `openstack/*` 앞에 `{ path: 'openstack/compute/virtual-server/:serverId', element: <OpenstackVirtualServerDetailPage />, handle: { breadcrumb: ['OPENSTACK','컴퓨트','가상서버','상세'], title: '가상서버' } satisfies AppRouteHandle }` 추가. 주석에 028 ui-contract §1
- [X] T044 [US8] 브라우저 검증 V-07·V-08·V-09: URL·breadcrumb·LNB 활성 유지·툴바 비활성·카드 26항목·탭 8개 기본 볼륨·"상세 보기" 없음, 뒤로 가기 → 목록 초기 상태, 미존재 ID → 안내+링크. Figma 10 대조

---

## Phase 10: User Story 7 — 빈 결과·화면 전환 (P2) (사용자 순서 7)

**Goal**: 플랫폼 전환·메뉴 이동·직접 진입·0건 fixture·좁은 화면에서 레이아웃·메뉴·데이터가 올바르다. CMP 회귀 없음.

**Independent Test**: quickstart V-17·V-18·V-19 + 빈 fixture 주입.

- [X] T045 [US7] 브라우저 검증 V-17: CMP 전환 → `/topology/virtual-server-group`·`/asset/virtual`·`/observability/resource-explorer`(자원 탐색기 실제 경로는 `menuTree.ts`에서 확인) 진입해 기존 목록·상세·fixture/API 동작이 변경 전과 같음을 확인(필요 시 `git stash`로 변경 전 화면과 비교). V-18: 사양·이미지·볼륨 리프 "준비 중인 화면입니다" 유지
- [X] T046 [US7] 빈 결과 검증: `fixtureOpenstackServerRepository`를 임시로 빈 서버 배열로 바꾼 로컬 변경(커밋 금지)으로 목록 "데이터가 존재하지 않습니다."·전체 0·안내 상태 확인 후 원복. 또는 검색어 `zzz`로 "검색 결과가 없습니다." 확인(V-10)
- [X] T047 [US7] 긴 텍스트·좁은 화면(V-19): 설명·보안그룹·연결된 볼륨 UUID가 `KeyValueTable`의 `truncate`로 잘리고 레이아웃이 깨지지 않음, 1280 폭에서 목록 표 가로 스크롤·툴바 줄바꿈 없음 확인. 필요 시 Table 컬럼 `size`/`minSize` 조정만 허용(컴포넌트 재구현 금지)
- [X] T048 [US7] `tests/openstack-virtual-server/platformSeparation.test.ts`(T016) 재실행 + `tests/navigation/resolvePlatform.test.ts` 통과 확인(`npm test`)

---

## Phase 11: Polish — 확정 동작·문서·시각 비교·최종 검증 (사용자 순서 6·7·8)

- [X] T049 [P] 비활성 버튼 전수 점검(V-16): 생성·편집·삭제·액션·엑셀·모니터링 상세보기·볼륨 추가/연결 해제·알람 생성/편집/삭제·태그 할당/해제·행위 이력 상세보기·콘솔 연결·상세 페이지 편집/삭제/액션 — 모두 `disabled` + `title`, 클릭 시 변화 없음, 개발자 도구 Network 요청 0건(인증 validate 제외). 누락이 있으면 해당 컴포넌트 수정
- [X] T050 [P] `specs/002-layout-redesign/contracts/routes.md` — 「2depth leaf」 1행 element를 "구현 — specs/028(`OpenstackVirtualServerPage`, handle 있음)"으로 갱신, 상세 라우트 1행 추가, 「Openstack 라우터 규칙」에 `openstackPageElements`·`openstackPageHandles` 조회 규칙(028 R-01) 추가, 코드 트리와 문서의 다른 리프 불일치는 각주로 기록만(ui-contract §7). `specs/002-layout-redesign/spec.md` FR-032·FR-033에 "028 가상서버 예외" 한 줄 추가
- [X] T051 [P] 시각 비교(사용자 순서 8): 브라우저 1920 폭으로 V-02·V-03·V-04·V-07 화면을 캡처해 `figma-screens/01·02·03·10`과 나란히 대조. 비교 항목: 툴바 요소 순서, 컬럼 라벨·순서, Badge 색, 탭 라벨·순서·활성 밑줄(T002 결정 확인), 목록 10행 노출, 하단 패널 페이지 스크롤. 차이는 `quickstart.md` "검증 기록"에 항목별로 기록하고 구조 차이만 수정(데이터 값 차이는 정상)
- [X] T052 품질 게이트: `npm run build`·`npm run lint`·`npm test` 모두 오류 0. ESLint 경고도 신규 파일에서는 0
- [X] T053 `src/features/openstack-virtual-server/**`·`src/pages/openstack/**` 상단 주석에 Figma 노드·spec FR·contract 절 인용이 있는지 점검하고, `CLAUDE.md` 14항 형식으로 완료 보고 초안(변경 내용·설계 판단·주요 파일·검증 결과·남은 문제: Tabs type 확정 여부, 002 문서 불일치 기록, API 연동 시 교체 지점)을 `quickstart.md` 끝에 추가

---

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1(Setup) → Phase 2(Foundational) → Phase 3(US1) → Phase 4(US2) → {Phase 5·6·7·8 병렬 가능} → Phase 9(US8, Phase 5·6·7·8의 탭 컴포넌트 재사용) → Phase 10(US7) → Phase 11
- US3~US6은 US2의 `OpenstackServerDetailPanel` 슬롯에 꽂히므로 US2 이후. 서로는 독립(다른 파일)
- US8은 탭 컴포넌트와 `buildDetailItems`를 재사용하므로 US3~US6 이후가 자연스럽지만, 자리표시 `EmptyTabContent` 상태로도 라우트·카드는 먼저 검증 가능

### 사용자 요구 테스트 매핑

| 요구 | 단위 테스트 | 브라우저 |
|---|---|---|
| 목록·상세 fixture가 다른 가상서버를 가리킴 | T013(참조 무결성), T014(셀렉터 전수 serverId 일치) | V-03·V-04(값 일치) |
| 행 변경 후 이전 상세 잔존 | T014(A→B 연속 호출 교차 오염 없음) | T024·V-04(탭 유지하며 내용 교체), V-11 |
| CMP 메뉴·페이지 회귀 | T016·T048(트리 경로 분리·플랫폼 판정) | T045(V-17·V-18) |

### Parallel Opportunities

- Phase 1: T002·T003·T004
- Phase 2: T005·T006·T009·T010·T011 → (T007 → T008, T012) → T013·T014·T015·T016
- Phase 3: T018·T019 (T017·T020은 순차)
- Phase 5~8: T025, T028·T029, T032~T036, T038·T039 — 모두 다른 파일
- Phase 11: T049·T050·T051

## Parallel Example: Phase 7

```bash
Task: "PartitionTab.tsx — actions 없음, 검색 마운트 포인트, 컬럼 7개"
Task: "ActionLogTab.tsx — 검색 요청 ID, 컬럼 3개"
Task: "AlarmTab.tsx — 체크박스 + 9컬럼, 버튼 3개 disabled"
Task: "TagTab.tsx — 할당·해제 disabled, 컬럼 2개"
Task: "HistoryTab.tsx — 9컬럼, 상세보기 셀 disabled"
```

## Implementation Strategy

1. **MVP** = Phase 1~3: 라우트 교체 + 목록·검색·정렬·페이징. V-01·V-02·V-10·V-12~V-14·V-18로 단독 데모.
2. Phase 4 선택 모델 → Phase 5 상세 탭(가장 많이 그려진 탭)까지가 두 번째 데모 지점.
3. Phase 6~8 탭들은 병렬. Phase 9 상세 페이지, Phase 10 회귀, Phase 11 마무리.
4. 각 phase 끝에 `npm test`·`npm run lint`; Phase 11에서 `npm run build`.

## Notes

- 쓰기 경로·전원 제어·콘솔 연결·가짜 성공은 어떤 태스크에서도 만들지 않는다(FR-018·042·051·063).
- `openstackMenuTree.ts`·`NotImplementedPage.tsx`·CMP feature 코드는 수정 대상이 아니다.
- 신규 패키지 설치 금지. innogrid 컴포넌트 재구현 금지(헌장 I).
