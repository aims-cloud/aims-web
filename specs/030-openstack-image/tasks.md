# Tasks: Openstack 컴퓨트 > 이미지 UI

**Input**: Design documents from `/specs/030-openstack-image/`

**Prerequisites**: plan.md(D-1~D-14, 구현 순서 6단계), spec.md(US1~US4, FR-001~053, clarify 5건), research.md(R-01~R-18), data-model.md(§1~§7), contracts/(ui-contract §1~§10 · repository-contract C-1~C-8), quickstart.md(V-01~V-25, Figma 대조 체크), figma-screens/01~03

**Tests**: 저장소 러너는 `node --test "tests/**/*.test.ts"`(순수 함수만, React 렌더 불가). 사용자가 요구한 세 회귀 — (a) 다른 이미지를 선택했는데 이전 이미지 상세가 남음, (b) 목록과 상세의 값 불일치, (c) 페이지 이동 후 잘못된 행 강조 — 는 순수 함수 단위 테스트(화면 모델 셀렉터·선택 정리 규칙·포맷 동일성)와 quickstart 브라우저 검증(V-03·V-04·V-10·V-23~V-25)으로 나누어 포함한다.

**Organization**: 사용자가 지정한 7개 항목을 phase에 대응시켰다. ① Figma 분석·innogrid 매핑 → Phase 1 / ② fixture·화면 모델 → Phase 2 / ③ 목록·검색·정렬·페이지네이션 → Phase 3(US1) / ④ 행 선택·하단 상세 → Phase 4(US2) / ⑤ 상세 경로·직접 진입 → Phase 5(US3) / ⑥ 빈 결과·잘못된 ID·반응형·접근성 → Phase 5 후반 + Phase 7 / ⑦ 시각 비교·회귀 → Phase 6(US4) + Phase 7.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일·미완료 의존 없음 → 병렬 가능
- **[Story]**: US1~US4(스토리 phase만)

---

## Phase 1: Setup — Figma 인벤토리·innogrid 매핑 확정 (사용자 항목 ①)

**Purpose**: specify·plan 단계 조사 결과를 구현 직전에 재확인하고 계약 문서에 고정한다. 코드 수정 없음.

- [X] T001 `specs/030-openstack-image/figma-screens/01~03` 3장을 `spec.md` 「Figma 화면 상태 인벤토리」·`contracts/ui-contract.md` §2·§3과 다시 대조해 툴바 요소 수(목록 8: 생성·편집·삭제·액션·구분선·검색·엑셀·새로고침 / 상세 3: 편집·삭제·액션, 우측 아이콘 없음), 7컬럼 라벨·순서, 탭 라벨("상세" 1개), 상세 8항목 좌우 배치(우열 2번째 라벨은 "상태"로 보정), 상세 페이지 카드 아래 빈 영역을 확인하고 차이가 있으면 ui-contract.md를 수정한다
- [X] T002 [P] `node_modules/@innogrid/ui/dist/*.d.ts`에서 `TableProps`(`rowSelection`·`setRowSelection`·`emptyMessage`·`useClientPagination`·`getRowId`)·`TabsProps`(`labels`·`components`)·`IconButtonProps.icon`에 `excel`·`refresh`·`SearchInputProps.onSearch`·`customSize`·`BadgeProps.color`에 `important`·`neutral`·`ButtonProps.variant`에 `iconNext`가 028·029 사용 형태 그대로 존재하는지 확인하고 `research.md` R-16 아래에 "설치본 재확인 {날짜}" 한 줄을 기록한다(헌장 I: MCP·설치본 미검증 API 사용 금지)
- [X] T003 [P] `src/pages/openstack/OpenstackFlavorPage.tsx`·`src/pages/openstack/OpenstackFlavorDetailPage.tsx`·`src/features/openstack-flavor/components/{OpenstackFlavorToolbar,OpenstackFlavorTable,OpenstackFlavorDetailPanel,OpenstackFlavorUnavailable}.tsx`·`model/flavorSelection.ts`·`src/features/openstack-virtual-server/components/OpenstackServerTable.tsx`(Badge 셀)를 읽어 복제할 관례(`setRowSelectionKeepingCurrent`, `pageResetKey`, `refreshKey`, `grid h-[520px]`, 절대 배치 "상세 보기", 탭 콘텐츠 `key={id}`, `Badge color=…` 셀)가 `plan.md` D-2~D-9와 일치하는지 확인하고 다르면 plan을 갱신한다. 028·029 파일은 수정하지 않는다
- [X] T004 [P] `src/shared/components/{KeyValueTable,ContentCard}.tsx`의 props(`items: {label, value: ReactNode}`·`fullWidthLastRow` / `title`)를 확인해 `data-model.md` §2(8항목·짝수 → `fullWidthLastRow` 불필요, 상태 값은 ReactNode Badge, 값 셀 `truncate`)와 맞는지 검증한다

---

## Phase 2: Foundational — 타입·fixture·repository·화면 모델·선택 규칙 (사용자 항목 ②, 모든 스토리 선행)

**Purpose**: 모든 화면이 공유하는 데이터 경계·포맷·화면 모델·선택 규칙. 이 phase 완료 전에는 어떤 스토리도 시작하지 않는다.

- [X] T005 [P] `src/features/openstack-image/types/openstackImage.ts` — `OsImageStatus = 'Active'|'Queued'|'Saving'|'Deactivated'`, `OsImageVisibility = 'public'|'private'`, `OsImageDiskFormat = 'qcow2'|'raw'|'iso'|'vmdk'`, `OsImage`(id·deploymentZone·name·status·diskFormat·sizeMb·visibility·isProtected), `OsImageDetailTabId = 'detail'`을 data-model.md §1 그대로 정의. 028 `Os*`·029 `OsFlavor*`·CMP 타입을 import하지 않는다. 행위 이력 타입은 정의하지 않는다(D-6)
- [X] T006 [P] `src/features/openstack-image/repository/openstackImageRepository.ts` — repository-contract.md 인터페이스 2메서드(`listImages`·`getImage`), `readonly` 반환, 쓰기·이력·subscribe 없음(C-2·C-7). JSDoc에 C-5(주입 1줄)·C-8(크기 변환 책임) 명시
- [X] T007 `src/features/openstack-image/mocks/openstackImageFixtures.ts` — data-model.md §3 분포대로 이미지 27건: ID `00000000-0000-4000-8001-0000000000NN`(01~27), 배포영역 `Openstack-A팜` 15·`Openstack-B팜` 12, 이미지명 접두어 `OP-Rocky-`·`OP-Ubuntu-`·`OP-CentOS-`·`OP-Windows-`·`custom-`·`cirros-`로 `"rocky"` ≥ 4·`"ubuntu"` ≥ 4·`"minimal"` ≥ 3건 매칭, 60자 초과 이름 1건·공백 포함 이름 1건, status Active 18·Queued 3·Saving 3·Deactivated 3, diskFormat qcow2 18·raw 4·iso 3·vmdk 2, sizeMb 1024 배수 다수 + 비배수(12·512·700·1536·3500) ≥ 3건, visibility public 20·private 7, isProtected true 6건, 배열 순서는 상태·크기 비정렬. Figma 행(`Openstack-A팜`/`OP-Rocky-9.6-Minimal-10G`/Active/qcow2/40960/public/false) 전 필드 일치 레코드 0건. `satisfies readonly OsImage[]`. `Math.random`·`Date.now` 금지
- [X] T008 `src/features/openstack-image/repository/fixtureOpenstackImageRepository.ts` — 모듈 로드 시 `Map<string, OsImage>` 1회 생성, `listImages()`는 시드 배열 동일 참조, `getImage(id)`는 Map 조회(미존재 `undefined`, throw 없음)(C-3·C-4). `export const fixtureOpenstackImageRepository: OpenstackImageRepository`
- [X] T009 [P] `src/features/openstack-image/model/openstackImagePresentation.ts` — `formatSize(mb)`(1024 배수 → `"N GB"`, 아니면 `"N MB"`), `visibilityLabel(v)`(public → "공용", private → "비공용"), `yesNo(b)`, `statusBadgeColor(status): BadgeProps['color']`(Active → `'important'`, 그 외 → `'neutral'`; `import type { BadgeProps } from '@innogrid/ui'`), 고정 문구 상수(ui-contract §6: `SELECT_HINT_MESSAGE`="이미지를 선택하면 상세 정보가 표시됩니다.", `EMPTY_LIST_MESSAGE`="데이터가 존재하지 않습니다.", `EMPTY_SEARCH_MESSAGE`="검색 결과가 없습니다.", `IMAGE_NOT_FOUND_MESSAGE`="존재하지 않는 이미지입니다.", `SEARCH_PLACEHOLDER`="검색어를 입력해주세요.", `DISABLED_TITLE_UNDEFINED`="후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다.")
- [X] T010 [P] `src/features/openstack-image/model/openstackImageSearch.ts` — `normalizeKeyword(k)`(trim·소문자), `matchesImageSearch(image, keyword)`(이미지명 부분 일치만, 빈 keyword true — R-03). `matchesByField`는 탭 표가 없으므로 만들지 않는다
- [X] T011 [P] `src/features/openstack-image/model/detailTabs.ts` — `OsImageDetailTab {id,label,figmaNode}`, `LIST_PANEL_TABS = [{ id:'detail', label:'상세', figmaNode:'611:19612' }]` 1개. `DETAIL_PAGE_TABS`·`HISTORY_COLUMN_LABELS`는 만들지 않는다(D-6)
- [X] T012 [P] `src/features/openstack-image/components/ImageStatusBadge.tsx` — props `{ status: OsImageStatus }` → `<Badge color={statusBadgeColor(status)}>{status}</Badge>`. 목록 셀(T022)·상세 항목(T013)이 같은 컴포넌트를 사용한다(D-9)
- [X] T013 `src/features/openstack-image/model/imageDetailItems.ts` — `buildImageDetailItems(image): KeyValueItem[]` data-model.md §2 순서 8개(배포영역·ID·가상서버 이미지명·**상태**·가시성·보호됨·디스크 포맷·크기). 이미지명 값은 `<span title={name} className="block truncate">{name}</span>`(R-10), 상태 값은 `<ImageStatusBadge status />`, 나머지는 T009 포맷 함수(목록 셀과 동일 함수 — FR-031 근거). `KeyValueItem`은 `src/shared/components/KeyValueTable`에서 import. 라벨 상수 배열 `IMAGE_DETAIL_LABELS`를 export해 테스트가 순서를 검증한다
- [X] T014 `src/features/openstack-image/model/imageScreenModel.ts` — `OsImageScreenModel {image, detailItems}`와 `selectImageScreenModel(repository, imageId): OsImageScreenModel | null`(data-model §6, R-14). `getImage` 미존재 → `null`. `histories` 필드 없음. 하단 패널·상세 페이지의 유일한 입력
- [X] T015 [P] `src/features/openstack-image/model/imageSelection.ts` — 순수 함수 `reconcileSelection(rowSelection, visibleIds: ReadonlySet<string>)`(선택 ID가 검색 **필터 결과 전체**에 없으면 `{}`, 있으면 입력 참조 유지), `selectedIdOf(rowSelection): string | null`, `keepCurrentIfEmpty(prev, next)`(next가 모두 false면 prev). 029 `flavorSelection.ts`와 같은 규칙이나 import하지 않고 재작성(R-12). JSDoc에 "shared 승격 후보(plan 남은 문제)" 명시
- [X] T016 [P] `tests/openstack-image/fixtureIntegrity.test.ts` — data-model §4: 27건 이상·ID 유일·`^00000000-0000-4000-8001-\d{12}$`, `sizeMb` 정수 ≥ 1, name·deploymentZone 비어 있지 않음, status 4종 각 ≥ 1·visibility 2종 각 ≥ 1·isProtected true ≥ 1·diskFormat distinct ≥ 3, `sizeMb % 1024 !== 0` ≥ 1 & `=== 0` ≥ 1, `name.length > 60` ≥ 1, 배포영역 distinct ≥ 2, `"rocky"` ≥ 4·`"ubuntu"` ≥ 4·`"minimal"` ≥ 3 매칭, Figma 행 전 필드 일치 0건, `getImage(id) === listImages()` 요소 참조 동일(C-3), `getImage('not-exist') === undefined`, 029 ID 세그먼트(`-8000-`)와 겹치는 ID 0건
- [X] T017 [P] `tests/openstack-image/imageScreenModel.test.ts` — **(b) 값 불일치 방지**: 27건 전수에 대해 `selectImageScreenModel(repo, id).detailItems` 라벨 순서가 `IMAGE_DETAIL_LABELS`(8개, 4번째 "상태")와 동일, ID 항목 값 === id, 배포영역·디스크 포맷 === image 필드, 크기 === `formatSize(sizeMb)`, 가시성 === `visibilityLabel`, 보호됨 === `yesNo(isProtected)`; 이미지명·상태 항목은 ReactNode라 `typeof value === 'object'`이고 props(`title`/`status`)가 image 필드와 같음(React element의 `props` 읽기); 미존재 ID → `null`. **(a) 잔존 방지**: 모든 필드가 다른 두 레코드 A·B를 골라 A 조회 후 B 조회 시 B 모델의 `image.id`·모든 detailItems 문자열 값이 A 값을 하나도 포함하지 않음. 모델에 `histories` 키가 없음
- [X] T018 [P] `tests/openstack-image/imageSelection.test.ts` — **(c) 잘못된 강조 방지**: `reconcileSelection({A:true}, set(B,C))` → `{}`; `reconcileSelection({A:true}, set(A,B))` → 동일 참조; 빈 선택 → 동일 참조; `keepCurrentIfEmpty({A:true}, {A:false})` → `{A:true}`; `keepCurrentIfEmpty({A:true}, {B:true})` → `{B:true}`; `selectedIdOf({})` → `null`. 페이지 전환 시나리오: visibleIds가 필터 결과 전체(27건)이고 선택이 3페이지 행(인덱스 20~26)이어도 유지됨을 명시 테스트. 검색으로 visibleIds가 줄어 선택 행이 빠지면 `{}`
- [X] T019 [P] `tests/openstack-image/openstackImagePresentation.test.ts` — `formatSize(12)`="12 MB", `(512)`="512 MB", `(1536)`="1536 MB", `(1024)`="1 GB", `(40960)`="40 GB"; `visibilityLabel('public')`="공용", `('private')`="비공용"; `yesNo`; `statusBadgeColor('Active')`="important", `('Queued'|'Saving'|'Deactivated')`="neutral"; `tests/openstack-image/openstackImageSearch.test.ts` — 공백만 → 전체, 대소문자 무시(`UBUNTU`), 배포영역(`Openstack-A팜`)·디스크 포맷(`qcow2`)·상태(`Active`) 문자열은 0건, 이미지명 부분 일치, 60자 이름의 중간 토큰 매칭
- [X] T020 [P] `tests/openstack-image/platformSeparation.test.ts` — 029 `platformSeparation.test.ts`와 같은 소스 텍스트 방식: `openstackMenuTree.ts`에 `/openstack/compute/image` 포함, CMP `menuTree.ts`에 `/openstack` 없음, `resolvePlatformId('/openstack/compute/image/00000000-0000-4000-8001-000000000001')`==='openstack'; `src/features/openstack-image/**`·`src/pages/openstack/OpenstackImage*.tsx` 소스에 `openstack-virtual-server`·`openstack-flavor`·`virtual-server-group`·`virtual-assets`·`resource-explorer` import 문자열이 없음(feature 간 import 금지, C-6)

**Checkpoint**: `npm test` 통과(T016~T020 green). 이후 스토리 착수.

---

## Phase 3: User Story 1 — 이미지 목록 조회 (P1) 🎯 MVP (사용자 항목 ③)

**Goal**: `/openstack/compute/image`가 미구현 안내 대신 7컬럼 목록(상태 Badge)·툴바·페이지네이션을 보여주고 검색·정렬·페이지 이동·새로고침이 fixture에서 동작한다.

**Independent Test**: quickstart V-01·V-02·V-09·V-11·V-12·V-13·V-18.

- [X] T021 [US1] `src/app/router.tsx` — `openstackPageElements`에 `'/openstack/compute/image': <OpenstackImagePage />`, `openstackPageHandles`에 `{ breadcrumb: ['OPENSTACK','컴퓨트','이미지'], title: '이미지' }` 추가(주석: specs/030, Figma 611:18317). import 추가. CMP 맵·028·029 항목·`openstackMenuTree.ts`는 수정하지 않는다(D-1)
- [X] T022 [P] [US1] `src/features/openstack-image/components/OpenstackImageToolbar.tsx` — ui-contract §2.1: 생성(primary)·편집(secondary)·삭제(secondary)·액션(secondary `variant="iconNext"`) 모두 `disabled title={DISABLED_TITLE_UNDEFINED}`, 구분선 `h-7 w-px bg-gray-75`, `SearchInput`(value·onChange·`onSearch`·placeholder·`customSize={{width:240}}`), 우측 `IconButton icon="excel" tooltip="엑셀 내보내기" disabled title=…`·`IconButton icon="refresh" tooltip="새로고침" onClick=onRefresh`. props `{ onSearch, onRefresh }`
- [X] T023 [P] [US1] `src/features/openstack-image/components/OpenstackImageTable.tsx` — ui-contract §2.2 7컬럼 `ColDef<OsImage>[]`(`useMemo`): `deploymentZone`·`name`(cell: `<span title={name} className="block truncate">`)·`status`(cell: `<ImageStatusBadge status />`, accessorKey 'status')·`diskFormat`·`sizeMb`(cell `formatSize`)·`visibility`(cell `visibilityLabel`)·`isProtected`(`accessorFn: isProtected?1:0`, cell `yesNo`). 모두 `enableSorting` 기본 true. `useTableSort`·`useTablePagination({pageIndex:0,pageSize:10})`·`useClientPagination`·`pageResetKey` → pageIndex 0 effect, `getRowId=row.id`, `rowSelection/setRowSelection`(단일), `emptyMessage = searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_LIST_MESSAGE`. `ColDef.size` 미지정. props `{ images, searchApplied, pageResetKey, rowSelection, setRowSelection }`
- [X] T024 [US1] `src/pages/openstack/OpenstackImagePage.tsx` — 주입 한 줄 `const repository: OpenstackImageRepository = fixtureOpenstackImageRepository`(C-5). 상태 `searchKeyword`·`pageResetKey`·`refreshKey`·`useTableSelection`. `images = repository.listImages()`, `filtered = useMemo(filter matchesImageSearch)`, `visibleIds = useMemo(new Set(filtered.map(id)))`, `useEffect(() => setRowSelection(prev => reconcileSelection(prev, visibleIds)))`(FR-023), `setRowSelectionKeepingCurrent`(함수 updater 결과를 `keepCurrentIfEmpty`로 감쌈), `handleSearch`(검색어·`setRowSelection({})`·pageReset), `handleRefresh`(검색어 `''`·선택 해제·pageReset·refreshKey++). 레이아웃 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`, 툴바 `key=toolbar-{refreshKey}`, `<div className="grid h-[520px] shrink-0">` 안에 Table `key=table-{refreshKey}`. 하단은 이 단계에서 `SELECT_HINT_MESSAGE` 안내(`min-h-[120px]`)만(US2에서 교체). 페이지 안에 "이미지" 제목을 중복 렌더하지 않는다(R-16)
- [X] T025 [US1] `npm run dev`로 V-01·V-02·V-09·V-11·V-12·V-13·V-18 수행: LNB **이미지** 활성, breadcrumb 3단계, 7컬럼 순서, 상태 Badge(Active 초록·Queued/Saving/Deactivated 중립), 크기 "12 MB"/"1536 MB"/"N GB" 혼재, 가시성 공용/비공용, 보호됨 예/아니오, 10행 노출·내부 스크롤 없음, "전체 27"·"1 / 3", 검색 `rocky`/`UBUNTU`/`Openstack-A팜`(0건)/`qcow2`(0건)/공백, 타이핑 중 변화 없음, 크기 정렬이 MB 수치 순·상태 정렬 라벨 순·보호됨 그룹, 새로고침 전부 초기화, 키페어 등 다른 리프 미구현 유지. 결과를 `quickstart.md` 하단 "검증 기록" 절에 날짜와 함께 기록

**Checkpoint**: US1 단독 동작. 미구현 안내 소멸, 028·029 화면 불변.

---

## Phase 4: User Story 2 — 행 선택과 하단 상세 영역 (P1) (사용자 항목 ④)

**Goal**: 행 클릭 시 하이라이트 + 하단 탭 "상세" 1개 + "상세 보기"가 나타나고, 상세 탭 8항목이 선택 행과 같은 값(Badge 포함)을 보이며, 선택 변경·해제 규칙이 R-01·R-15대로 동작한다.

**Independent Test**: quickstart V-03·V-04·V-05·V-10·V-23·V-24·V-25.

- [X] T026 [P] [US2] `src/features/openstack-image/components/ImageDetailTab.tsx` — props `{ items: KeyValueItem[] }` → `<KeyValueTable items={items} />`(`fullWidthLastRow` 미지정, 8항목 4행). 래퍼 `pt-2`
- [X] T027 [US2] `src/features/openstack-image/components/OpenstackImageDetailPanel.tsx` — ui-contract §2.3: props `{ model: OsImageScreenModel, onClickDetail: (imageId) => void }`. `<div className="relative">` 안에 비제어 `Tabs labels={LIST_PANEL_TABS.map(label)} components={[<ImageDetailTab key={model.image.id} items={model.detailItems}/>]}` + `absolute right-0 top-0`에 `Button color="tertiary" onClick={() => onClickDetail(model.image.id)}>상세 보기`. JSDoc에 "선택 변경 시 재마운트 금지(D-2) — 탭 콘텐츠만 key" 명시. 행위 이력 탭 없음
- [X] T028 [US2] `src/pages/openstack/OpenstackImagePage.tsx` 갱신 — `selectedId = selectedIdOf(rowSelection)`, `model = useMemo(() => selectedId === null || !visibleIds.has(selectedId) ? null : selectImageScreenModel(repository, selectedId), [selectedId, visibleIds])`, `model === null ? 안내 : <OpenstackImageDetailPanel model={model} onClickDetail={(id) => navigate(`${OPENSTACK_IMAGE_PATH}/${id}`)} />`(key 없음). `OPENSTACK_IMAGE_PATH`는 T031의 `OpenstackImageUnavailable.tsx`에서 export하되 이 단계에서는 임시 리터럴 허용 후 T031에서 교체
- [X] T029 [US2] `npm run dev`로 V-03·V-04·V-05·V-10·V-23·V-24·V-25 수행: 3번째 행 하이라이트 색(Figma 연한 파랑)·탭 1개·"상세 보기" 위치, 상세 8항목 좌우 배치가 `02-row-detail` 대조 일치(라벨 "상태", 보호됨 예/아니오, ID UUID), **(b) 7개 값이 목록 행과 동일·상태 Badge 색 동일**, **(a) Active/public/false 행 → Queued/private/true 행 전환 시 새 값만 표시(이전 값·이전 Badge 색 잔존 없음)**, 재클릭 유지, **(c) 크기 정렬로 3페이지로 이동한 선택 행은 패널 유지·해당 페이지에서만 하이라이트, 다른 페이지에서 다른 행이 강조되지 않음**, 페이지 크기 50에서 선택 유지, 검색 Enter 시 해제. 결과를 quickstart 검증 기록에 추가

**Checkpoint**: US1+US2 동작. (a)·(b)·(c) 회귀가 브라우저에서도 재현되지 않음.

---

## Phase 5: User Story 3 — 별도 이미지 상세 페이지·직접 진입 (P2) (사용자 항목 ⑤·⑥ 전반)

**Goal**: "상세 보기"와 URL 직접 진입으로 `/openstack/compute/image/{imageId}`에 들어가 편집·삭제·액션(비활성) + "상세 정보" 카드를 보고, 미존재 ID는 안내 + 목록 링크를 본다.

**Independent Test**: quickstart V-06·V-07·V-08·V-20·V-21·V-22.

- [X] T030 [P] [US3] `src/app/router.tsx` — 029 상세 라우트 바로 뒤, `openstack/*` 앞에 `{ path: 'openstack/compute/image/:imageId', element: <OpenstackImageDetailPage />, handle: { breadcrumb: ['OPENSTACK','컴퓨트','이미지','상세'], title: '이미지 상세' } }` 추가(주석: specs/030 R-02, DIFF-004). import 추가
- [X] T031 [P] [US3] `src/features/openstack-image/components/OpenstackImageUnavailable.tsx` — `export const OPENSTACK_IMAGE_PATH = '/openstack/compute/image'`, 컴포넌트: `<p role="status" className="text-[13px] text-gray-600">{IMAGE_NOT_FOUND_MESSAGE}</p>` + `<Link to={OPENSTACK_IMAGE_PATH} className="text-[13px] text-status-positive underline">목록으로 이동</Link>`, 래퍼 `flex flex-col items-start gap-3 px-6 pb-6`. T028의 임시 리터럴을 이 상수로 교체
- [X] T032 [US3] `src/pages/openstack/OpenstackImageDetailPage.tsx` — 주입 한 줄(C-5). `const { imageId = '' } = useParams()`, `model = useMemo(() => selectImageScreenModel(repository, imageId), [imageId])`. `null` → `<OpenstackImageUnavailable />`. 정상: `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6` 안에 툴바 `flex items-center gap-1.5`(편집·삭제 `Button color="secondary" disabled title=…`, 액션 `variant="iconNext" disabled title=…`) → `<ContentCard title="상세 정보"><KeyValueTable items={model.detailItems} /></ContentCard>`. 카드 아래 아무것도 없음. "상세 보기"·Tabs·우측 아이콘 없음(ui-contract §3). 페이지 안에 "이미지 상세" 제목 중복 없음
- [X] T033 [US3] `specs/002-layout-redesign/contracts/routes.md` 2depth leaf 표의 이미지 행(#5)을 `**구현 — specs/030** (\`OpenstackImagePage\`, handle \`['OPENSTACK','컴퓨트','이미지']\`/\`이미지\`). 상세 \`/openstack/compute/image/:imageId\` → \`OpenstackImageDetailPage\`, handle \`[…,'상세']\`/\`이미지 상세\``로 갱신(D-10). 다른 행·규칙 문단은 수정하지 않는다
- [X] T034 [US3] `npm run dev`로 V-06·V-07·V-08·V-20·V-21·V-22 수행: "상세 보기" → URL `/openstack/compute/image/{uuid}`, breadcrumb 4단계, 제목 "이미지 상세", 편집·삭제·액션 비활성 + title, 우측 아이콘 없음, 카드 8항목 값 = 목록 행(Badge 포함), 카드 아래 빈 영역, LNB 이미지 활성; 뒤로 가기·LNB 클릭 → 목록 초기 상태; `/not-exist` → 안내 + 링크; 새 탭 직접 진입(또는 pushState) → 목록 상태 없이 같은 카드; F5 3회 동일; fixture 순서 임시 변경 후 같은 URL → 같은 ID 표시. 결과를 quickstart 검증 기록에 추가

**Checkpoint**: US1~US3 동작. 상세 경로가 목록 상태에 의존하지 않음.

---

## Phase 6: User Story 4 — 화면 전환과 격리 (P2) (사용자 항목 ⑦ 전반)

**Goal**: Openstack↔CMP 전환·메뉴 이동·직접 URL 진입에서 이미지 화면이 올바르고, 028·029·CMP 화면이 변경 전과 같다.

**Independent Test**: quickstart V-16·V-17·V-18·V-19 + 기존 테스트 유지.

- [X] T035 [US4] `npm test`로 `tests/navigation/*`·`tests/openstack-virtual-server/*`·`tests/openstack-flavor/*` 기존 케이스가 모두 통과하고 `tests/openstack-image/platformSeparation.test.ts`(T020)가 green임을 확인. 실패 시 이미지 feature 쪽만 수정(028·029 테스트·코드 불변)
- [X] T036 [US4] `npm run dev`로 V-16·V-17·V-18 수행: LNB 가상서버 → 028 화면 "전체 23" 정상, LNB 사양 → 029 화면 "전체 26" 정상, 다시 이미지 → 초기 상태·"전체 27"; CMP 전환 → 임의 CMP 화면(가상서버 그룹 등) 렌더 변화 없음; 키페어·하이퍼바이저 리프 "준비 중" 유지. `git diff --stat`로 변경 파일이 `router.tsx`·`routes.md`·신규 `openstack-image`/`OpenstackImage*`/`tests/openstack-image` 뿐임을 확인(SC-008). 결과를 quickstart 검증 기록에 추가

**Checkpoint**: 모든 스토리 동작. 기존 화면 회귀 없음.

---

## Phase 7: Polish — 빈 결과·반응형·접근성·시각 비교·품질 게이트 (사용자 항목 ⑥·⑦ 후반)

**Purpose**: 스토리 공통의 엣지 케이스·접근성·Figma 대조·게이트.

- [X] T037 [P] 빈 결과·긴 이름 검증 — `npm run dev`로 V-09(검색 0건 → "검색 결과가 없습니다."·"전체 0"·페이지네이션 1/1), V-15(60자 초과 행: 목록 셀 말줄임 + 호버 title 전체 이름, 행 높이 42 유지; 하단 상세·카드 항목도 말줄임 + title), V-19(창 폭 1280 → 표 가로 스크롤·레이아웃 유지; 최대화 창 resize 무효 시 DevTools 디바이스 툴바로 대체). 결과를 quickstart 검증 기록에 추가
- [X] T038 [P] 접근성 확인 — 비활성 버튼 8종(목록 5·상세 3)의 `title` 보유, `IconButton tooltip` 보유, 미존재 안내 `role="status"`, Badge 텍스트가 색 없이도 상태를 전달(라벨 원문), 키보드 Tab으로 검색창·새로고침·"상세 보기"·"목록으로 이동"에 도달 가능. 결과를 quickstart 검증 기록 「접근성」 절에 기록. 설치본 Table의 키보드 정렬·행 선택은 미실측으로 표기
- [X] T039 Figma 대조 체크(R-17) — `figma-screens/01~03` 3장과 1920 폭 구현 화면을 quickstart 「Figma 대조 체크」 표 항목별로 대조: 툴바 8요소 순서, 7컬럼 라벨·정렬 아이콘, 상태 Badge 모양·초록색, 10행·페이지네이션 구성 / 하이라이트 색, 탭 1개·주황 밑줄, "상세 보기" 위치, 4행 8항목 배치·라벨 폭 160 / 제목 "이미지 상세", 편집·삭제·액션, 우측 아이콘 없음, 카드 헤더·패딩, 카드 아래 빈 영역. 의도된 차이(값, 라벨 "상태", 보호됨 예/아니오, ID, breadcrumb 4단계, 비-Active Badge 중립색)만 허용. 불일치는 ui-contract 수정 또는 코드 수정으로 해소하고 결과를 quickstart에 기록
- [X] T040 품질 게이트 — `npm run build`(tsc -b + vite build)·`npm run lint`·`npm test` 모두 오류 0. 테스트 건수(이미지 feature 신규 + 기존 유지)를 quickstart 검증 기록에 적는다. 경고가 있으면 이미지 feature 범위 내에서만 해소
- [X] T041 [P] 코드 주석·문서 정리 — 신규 파일 JSDoc이 spec FR·research R·contract 번호를 참조하는지 확인, `plan.md` 「남은 문제」(선택 규칙 세 번째 복제 → shared 승격 후보, 크기 단위·디스크 포맷 [제안])가 최신인지 확인, `specs/030-openstack-image/checklists/requirements.md` Notes에 구현 완료 날짜 한 줄 추가
- [X] T042 메모리 노트 — `C:\Users\INNOGRID\.claude\projects\C--users-innogrid-desktop-workspace-aims-cloud-front\memory\`에 030 구현 노트(Badge를 KeyValueItem value로 넣는 방식, 탭 1개 Tabs 사용 판단, ID 세그먼트 `-8001-` 분리, 선택 규칙 3중 복제 승격 후보 등 비자명 사항만)를 `openstack-image-impl-notes.md`로 추가하고 `MEMORY.md`에 한 줄 포인터를 넣는다. 레포에 이미 기록된 내용은 중복하지 않는다

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: 의존 없음. T002~T004 병렬.
- **Phase 2 (Foundational)**: Phase 1 완료 후. T005·T006·T009·T010·T011·T012·T015 병렬 → T007(T005) → T008(T006·T007) → T013(T009·T012) → T014(T006·T013) → T016~T020 병렬(T008·T013·T014·T015). **모든 스토리를 차단**.
- **Phase 3 (US1)**: Phase 2 완료 후. T021·T022·T023 병렬 → T024 → T025.
- **Phase 4 (US2)**: Phase 3 완료 후(페이지 파일 공유). T026 → T027 → T028 → T029.
- **Phase 5 (US3)**: Phase 4 완료 후(`OPENSTACK_IMAGE_PATH` 교체). T030·T031 병렬 → T032 → T033 → T034.
- **Phase 6 (US4)**: Phase 5 완료 후. T035 → T036.
- **Phase 7 (Polish)**: Phase 6 완료 후. T037·T038 병렬 → T039 → T040 → T041·T042 병렬.

### User Story Dependencies

- **US1 (P1)**: Foundational만 의존. MVP.
- **US2 (P1)**: US1의 페이지·표에 패널을 얹으므로 US1 뒤.
- **US3 (P2)**: US2의 "상세 보기" 연결을 완성하므로 US2 뒤. 단, T030~T032는 US2 없이도 URL 직접 진입으로 단독 검증 가능.
- **US4 (P2)**: 모든 스토리 뒤(회귀 검증).

### Parallel Opportunities

- Phase 1: T002·T003·T004 (3)
- Phase 2: T005·T006·T009·T010·T011·T012·T015 (7), 이후 T016~T020 (5)
- Phase 3: T021·T022·T023 (3)
- Phase 5: T030·T031 (2)
- Phase 7: T037·T038 (2), T041·T042 (2)

---

## Parallel Example: Phase 2

```bash
# 1차 — 서로 다른 파일, 의존 없음:
Task: "T005 types/openstackImage.ts"
Task: "T006 repository/openstackImageRepository.ts"
Task: "T009 model/openstackImagePresentation.ts"
Task: "T010 model/openstackImageSearch.ts"
Task: "T011 model/detailTabs.ts"
Task: "T012 components/ImageStatusBadge.tsx"
Task: "T015 model/imageSelection.ts"
# 2차: T007 → T008 → T013 → T014
# 3차 — 테스트 5건 병렬: T016 T017 T018 T019 T020
```

---

## Implementation Strategy

### MVP First (US1)

1. Phase 1·2 완료 → `npm test` green.
2. Phase 3(US1) 완료 → `/openstack/compute/image`에서 목록·검색·정렬·페이지네이션·새로고침 동작, 미구현 안내 소멸.
3. **STOP and VALIDATE**: V-01·V-02·V-09·V-11~V-13·V-18.

### Incremental Delivery

1. US1 → MVP 검증.
2. US2 → 행 선택·하단 상세. (a)·(b)·(c) 회귀 브라우저 검증.
3. US3 → 상세 페이지·직접 진입·미존재 ID.
4. US4 → 기존 화면 회귀.
5. Polish → 빈 결과·긴 이름·반응형·접근성·Figma 대조·게이트.

### 회귀 검증 항목 요약 (사용자 요구)

| 회귀 | 단위 테스트 | 브라우저 |
|---|---|---|
| (a) 다른 이미지 선택 후 이전 상세 잔존 | T017(A→B 모델에 A 값 없음) | T029 V-04(Active/public/false → Queued/private/true 전환) |
| (b) 목록·상세 값 불일치 | T017(27건 전수 detailItems = 포맷 함수 결과, Badge props 일치) | T029 V-03, T034 V-06(카드 = 목록 행) |
| (c) 페이지 이동 후 잘못된 행 강조 | T018(필터 결과 전체 기준 유지, 페이지 비의존) | T029 V-23·V-24(정렬·페이지 크기 변경 후 하이라이트 위치) |

---

## Notes

- [P] = 다른 파일·의존 없음.
- 028·029·CMP 파일은 어떤 task에서도 수정하지 않는다. `router.tsx`·`routes.md`만 기존 파일 변경.
- 행위 이력 관련 파일·타입·메서드를 만들지 않는다(D-6). 생성·편집·삭제·액션·엑셀에 어떤 동작도 붙이지 않는다(D-5).
- 각 checkpoint에서 `npm test`·`npm run lint`를 돌려 다음 phase로 넘어간다.
