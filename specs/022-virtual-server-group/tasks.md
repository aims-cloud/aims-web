# Tasks: 가상서버 그룹 UI

**Input**: Design documents from `/specs/022-virtual-server-group/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/virtual-server-group-repository.md, contracts/ui-contract.md, quickstart.md

**Tests**: 테스트 러너 미구성. 자동 테스트 태스크는 없고, 각 Phase 끝의 Checkpoint와 Phase 9의 quickstart 시나리오로 검증한다.

**Organization**: 사용자 요청 순서(①타입·repository·fixture → ②목록 → ③하단 패널 → ④CRUD → ⑤상세 → ⑥선택 모달·해제 → ⑦맵 조회 → ⑧연결·메뉴·삭제 → ⑨연결 정보 모달 → ⑩draft 저장·취소 → ⑪라우트 → ⑫검증)를 spec의 US1~US5 Phase에 배치했다. 라우트는 페이지 도달을 위해 Foundational에서 Placeholder로 먼저 연결하고, ⑪에서 breadcrumb·title·미존재 안내를 최종 확정한다.

**범위 제외(구현 task 없음)**: 행위 이력 데이터, "동작"/"액션" 메뉴 항목, "가상서버 노드 수정" 폼, 노드 드래그 이동, 줌/팬, 그룹명 중복 검증, 영속화. 미확정 문구(선택 모달 제목·Edge 옵션 라벨)는 presentation 상수 1곳에 둔다.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일·선행 미완료 의존 없음 → 병렬 가능
- **[Story]**: US1~US5 (spec.md)
- 각 태스크: 대상 파일 → 의존 → **완료 조건**

## Path Conventions

- 페이지: `src/pages/`, 기능 코드: `src/features/virtual-server-group/{assets,types,repository,model,hooks,components}/`, 라우터: `src/app/router.tsx`
- innogrid-ui import는 research R-2 매핑 표에 있는 export만 사용한다.

---

## Phase 1: Setup

**Purpose**: 디렉터리·자산 준비

- [X] T001 Create feature directories `src/features/virtual-server-group/{assets,types,repository,model,hooks,components}` (빈 디렉터리는 파일 생성 시 함께 만들어져도 됨). **완료**: 6개 디렉터리 존재.
- [X] T002 [P] Copy `src/features/network-topology/assets/node-server.svg` to `src/features/virtual-server-group/assets/node-server.svg` byte-identical (research D-8). **완료**: 두 파일 `cmp` 결과 동일, cross-feature import 없음.

---

## Phase 2: Foundational (Blocking Prerequisites) — 사용자 순서 ①·⑪(초기 연결)

**Purpose**: 모든 화면이 공유하는 타입·repository·fixture·셀렉터·라우트

**⚠️ CRITICAL**: 이 Phase 완료 전 사용자 스토리 작업 불가

- [X] T003 Define domain types in `src/features/virtual-server-group/types/virtualServerGroup.ts`: `VirtualServerGroup`, `VirtualServerStatus`+`VirtualServer`, `GroupMembership`, `NetworkMapNode`, `EdgeLineType`/`EdgeShape`/`EdgeArrow`/`EdgeStyle`, `ConnectionEndpointPair`, `NetworkMapEdge`, `GroupInput`, `NetworkMapInput` (data-model §1, contract §1). `GroupActionHistory`는 정의하지 않는다. **완료**: 파일이 data-model 필드·타입과 1:1, `tsc -b` 통과.
- [X] T004 Define repository interface in `src/features/virtual-server-group/repository/virtualServerGroupRepository.ts`: `VirtualServerGroupSnapshot`(groups·virtualServers·memberships·nodePositions·edges) + `VirtualServerGroupRepository`(getSnapshot, subscribe, createGroup, updateGroup, removeGroup, addMembers, removeMembers, saveNetworkMap). 가상서버 변경 메서드 없음. 의존 T003. **완료**: contract §1 시그니처와 동일.
- [X] T005 [P] Implement presentation constants in `src/features/virtual-server-group/model/virtualServerGroupPresentation.ts`: `formatDateTime(Date)`→`YYYY-MM-DD HH:mm:ss`, `textOrDash`, `VIRTUAL_SERVER_STATUS_LABELS`, `statusBadgeColor` (powered-on→`important`, powered-off→`neutral`), `ENABLED_LABELS`(사용/미사용) + `enabledBadgeColor`, `LINE_TYPE_OPTIONS`/`SHAPE_OPTIONS`/`ARROW_OPTIONS`(`{value,label}` — 실선·파선·점선 / 직선·곡선·직각 / 정방향·역방향·양방향·없음), `PICKER_MODAL_TITLE = '가상서버 추가'`(spec Q4 임시), `DEFAULT_EDGE_STYLE`(`#525252`,1,solid,straight,forward). 의존 T003. **완료**: 미확정 문구가 이 파일 밖에 리터럴로 존재하지 않음.
- [X] T006 [P] Implement search predicates in `src/features/virtual-server-group/model/virtualServerGroupSearch.ts`: `matchesGroupSearch(group, keyword)`(name), `matchesVirtualServerSearch(vs, keyword)`(name) — trim, 빈 값 true, lowercase includes (research D-9). 의존 T003. **완료**: 공백만 입력 시 전체 true.
- [X] T007 Implement selectors in `src/features/virtual-server-group/model/virtualServerGroupSelectors.ts` per contract §5: `selectGroup`, `selectMembers`(소속 순서), `selectCandidates`(같은 배포영역 ∧ 미소속), `selectGroupEdges`, `selectNodes`(좌표 없으면 `autoPlaceNode`), `selectConnectionText`(source 간선 → `targetIp:targetPort`, target 간선 → `sourceIp:sourcePort`, 쉼표 join, 없음 `-`), `countEdgesTouching`, `selectDeploymentZones`(distinct 정렬), `autoPlaceNode(existing, index)`(data-model §4 규칙). 의존 T003. **완료**: 모든 함수가 스냅샷 입력 순수 함수, 저장 상태를 만들지 않음.
- [X] T008 Implement deterministic fixture repository in `src/features/virtual-server-group/repository/fixtureVirtualServerGroupRepository.ts`: 리터럴 초기 데이터 — 배포영역 3종(`vcenter-43`,`vcenter-44`,`openstack-01`), 그룹 12건(`vsg-001`~`vsg-012`, 이름에 `batch` 포함 그룹 2건 이상, 사용/미사용 혼합, 설명 빈 값 1건 이상), 가상서버 18건(`vs-001`~, IP 1~2개, powered-on/off 혼합), 첫 그룹 `vsg-001` 소속 5건 + 좌표 + 간선 5개(Figma 15:183542 구성: `Lim-Cpu-Benchmark`→3방향, `Jb-Cmp-Batch`↔`Jb-Cmp-Db` 양방향 2개, 라벨 `10.0.0.245:80`), 소속 0인 그룹 1건 이상; 카운터 `groupCounter=12`, `edgeCounter=5`; `emit(nextSnapshot)`로 불변 교체 + listener Set; 9 메서드를 contract §2대로 구현(updateGroup의 배포영역 2차 방어, removeGroup 연쇄 삭제, addMembers 중복 무시 + autoPlaceNode, removeMembers 좌표·간선 연쇄 삭제, saveNetworkMap 교체 + 비소속 참조 제거). `Math.random`/`randomUUID` 금지, `new Date()`는 createGroup에서만. 의존 T004, T005, T007. **완료**: 모듈 2회 import 시 동일 데이터; 각 메서드가 contract 사후조건을 만족; `virtualServers` 배열 참조가 어떤 메서드 후에도 불변.
- [X] T009 Wire routes in `src/app/router.tsx`: `pageElements['/topology/virtual-server-group'] = <PlaceholderPage />`(임시), `pageHandles['/topology/virtual-server-group'] = { breadcrumb: ['CMP','토폴로지','가상서버 그룹'], title: '가상서버 그룹' }`, children 추가 `{ path: 'topology/virtual-server-group/:groupId', element: <PlaceholderPage />, handle: { breadcrumb: ['CMP','토폴로지','가상서버 그룹','상세'], title: '가상서버 그룹 상세' } satisfies AppRouteHandle }`, `{ path: 'topology/virtual-server-group/:groupId/network-map', element: <PlaceholderPage />, handle: { breadcrumb: ['CMP','토폴로지','가상서버 그룹','가상서버 네트워크 맵'], title: '가상서버 네트워크 맵' } satisfies AppRouteHandle }` (기존 `network/subnet/:subnetId` 선례 위치, 와일드카드 앞). `menuTree.ts` 무수정. **완료**: 세 URL 진입 시 breadcrumb·title 표시, LNB "가상서버 그룹" 활성.

**Checkpoint**: `npm run build` 통과. 세 라우트가 Placeholder로 열린다.

---

## Phase 3: User Story 1 — 그룹 목록 조회 (Priority: P1) 🎯 MVP — 사용자 순서 ②·③

**Goal**: 목록 표(검색·정렬·클라이언트 페이지네이션·단일 행 선택)와 하단 탭 패널, 보기/상세 보기 이동

**Independent Test**: quickstart S1 (1~11)

- [X] T010 [P] [US1] Create `src/features/virtual-server-group/components/VirtualServerGroupToolbar.tsx`: props `{ hasSelection, onCreate, onEdit, onDelete, onSearch, onRefresh }`; `Button` 생성(primary)·편집·삭제(secondary, `disabled={!hasSelection}`)·"동작"(`color="secondary" variant="iconNext" disabled`), `<div className="h-7 w-px bg-gray-75" />`, `SearchInput`(`useSearchInputState`, `customSize={{width:240}}`, placeholder "검색어를 입력해주세요.", `onSearch`), 우측 `IconButton icon="refresh" tooltip="새로고침"`. 의존 Phase 2. **완료**: Figma 1:33413 툴바 순서·간격 일치, 동작 버튼은 클릭 불가.
- [X] T011 [P] [US1] Create `src/features/virtual-server-group/components/VirtualServerGroupTable.tsx`: props `{ groups, rowSelection, setRowSelection, pageResetKey, searchApplied, onViewMap(id) }`; `useTableSort`, `useTablePagination({initialState:{pageIndex:0,pageSize:10}})`, `pageResetKey` 변경 시 pageIndex 0; `ColDef` 7개(ui-contract §2 컬럼 표: enabled은 `accessorFn`→number + `Badge` cell, networkMap은 `enableSorting:false` + `<div data-skip-row-click=""><Button color="tertiary" size="small" onClick={()=>onViewMap(row.original.id)}>보기</Button></div>`, description은 `textOrDash`); `Table useClientPagination getRowId totalCount={groups.length} rowSelection setRowSelection emptyMessage={searchApplied?'검색 결과가 없습니다.':'등록된 가상서버 그룹이 없습니다.'}`; `useMultiSelect` 미지정(단일 선택). 의존 Phase 2. **완료**: 헤더 정렬 동작(네트워크 맵 제외), 보기 클릭이 행 선택을 바꾸지 않음.
- [X] T012 [P] [US1] Create `src/features/virtual-server-group/components/VirtualServerGroupBottomPanel.tsx`: props `{ group, members, connectionTextOf(vsId), tab, onTabChange, onClickDetail }`; `Tabs labels={['상세','가상서버','행위 이력']} value onValueChange` + 절대 배치 `Button color="tertiary"` "상세 보기" (`relative` 래퍼, price-policy 패턴); 상세 = `KeyValueTable` 6항목(배포영역·가상서버 그룹명·설명·사용 여부(Badge)·생성자·생성 일시); 가상서버 = 읽기 전용 `Table usePagination={false}` 6컬럼(Host·가상서버명·IP join·연결·상태 Badge·생성 일시, 체크박스 없음) empty `'소속된 가상서버가 없습니다.'`; 행위 이력 = `EmptyTabContent`. 의존 Phase 2. **완료**: Figma 1:41376 구조 일치, 행위 이력 탭에 임의 컬럼 없음.
- [X] T013 [US1] Create `src/pages/VirtualServerGroupPage.tsx`: 상단 `const virtualServerGroupRepository: VirtualServerGroupRepository = fixtureVirtualServerGroupRepository`(주석 "단일 주입 지점"); `useSyncExternalStore(repo.subscribe, repo.getSnapshot)`; 상태 `searchKeyword`, `rowSelection`(`useTableSelection`), `pageResetKey`, `refreshKey`, `panelTab`; `filtered = useMemo(groups.filter(matchesGroupSearch))`; `selectedId`/`selectedGroup` 파생 + 필터에서 사라지면 `{}` effect; `setRowSelectionKeepingCurrent` shim(PricePolicyPage:64-72 복제); 검색 확정 → keyword 저장·`pageResetKey++`·선택 해제; 새로고침 → keyword ''·선택 {}·`pageResetKey++`·`refreshKey++`(툴바·표 `key`), repository 미호출; 선택 그룹 변경 시 `panelTab='0'`; 하단 패널: 선택 없음이면 `'그룹을 선택하면 상세 정보가 표시됩니다.'`(gray-300, min-h-[120px]), 있으면 BottomPanel(`members = selectMembers`, `connectionTextOf = selectConnectionText`); 보기 → `navigate(`/topology/virtual-server-group/${id}/network-map`)`, 상세 보기 → `navigate(`/topology/virtual-server-group/${id}`)`; 레이아웃 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`, 표 래퍼 `grid h-[520px] shrink-0`. 생성·편집·삭제 핸들러는 이 단계에서 no-op 자리(US2에서 연결). 의존 T010, T011, T012. **완료**: S1 1~11 통과(생성·편집·삭제 제외).
- [X] T014 [US1] Replace Placeholder in `src/app/router.tsx`: `pageElements['/topology/virtual-server-group'] = <VirtualServerGroupPage />` + import. 의존 T013. **완료**: LNB 클릭으로 목록 진입.

**Checkpoint**: S1 통과. 목록·검색·정렬·페이지·선택·하단 패널·이동(Placeholder 상세/맵)이 동작한다.

---

## Phase 4: User Story 2 — 그룹 생성·편집·삭제 (Priority: P1) — 사용자 순서 ④

**Goal**: 공통 폼 모달로 생성·편집, 확인 후 삭제. 목록·하단 패널 동시 갱신. 취소는 데이터 불변

**Independent Test**: quickstart S2 (1~9)

- [X] T015 [P] [US2] Create `src/features/virtual-server-group/model/virtualServerGroupForm.ts`: `GroupFormDraft`, `emptyGroupDraft()`, `draftFromGroup(group)`, `isGroupDraftSubmittable(d)`(`deploymentZone!==''` ∧ `name.trim()!==''`), `inputFromDraft(d)`(name/description trim). 의존 Phase 2. **완료**: data-model §3 규칙과 일치.
- [X] T016 [US2] Create `src/features/virtual-server-group/components/VirtualServerGroupFormModal.tsx`: props `{ mode:'create'|'edit', initial: GroupFormDraft, deploymentZones: string[], zoneLocked: boolean, onSubmit(input), onClose }`; `Modal isOpen size={{width:480}} title={mode==='create'?'가상서버 그룹 생성':'가상서버 그룹 편집'} onRequestClose={onClose} action buttonTitle={mode==='create'?'생성':'저장'} buttonDisabled={!isGroupDraftSubmittable(draft)} subButton={<Button color="secondary" onClick={onClose}>취소</Button>}`; 로컬 `FieldLabel`(SubnetFormModal 패턴, required `*` red-500); 필드 순서 배포영역* `Select`(options from zones, `isDisabled={zoneLocked}`, zoneLocked 시 `description="소속 가상서버가 있어 배포영역을 변경할 수 없습니다."`, placeholder "선택해주세요.") → 가상서버 그룹명* `Input`(placeholder "가상서버 그룹명을 입력해주세요.", `customSize={{width:'100%'}}`) → 사용 여부* `Switch`(`checked`, `onCheckedChange`) → 설명 `Textarea`(`value` 필수, placeholder "설명을 입력해주세요.", `customSize={{width:'100%',height:80}}`); `flex-col gap-5` / 필드 `gap-2.5`. repository 미참조. 의존 T015. **완료**: Figma 1:38091 일치, 필수 미충족 시 버튼 비활성, X/취소 시 `onSubmit` 미호출.
- [X] T017 [P] [US2] Create `src/features/virtual-server-group/components/VirtualServerGroupDeleteDialog.tsx`: props `{ target: VirtualServerGroup|null, onConfirm(target), onClose }`; `target===null`이면 null; `AlertDialog isOpen type="error" title="가상서버 그룹 삭제" confirmButtonText="삭제" cancelButtonText="취소" onClickClose onClickConfirm`; 본문 `'{name}' 그룹을 삭제하시겠습니까? 소속 가상서버는 삭제되지 않으며 그룹 소속과 네트워크 맵만 제거됩니다.`. 의존 Phase 2. **완료**: 취소 시 `onConfirm` 미호출.
- [X] T018 [US2] Integrate CRUD in `src/pages/VirtualServerGroupPage.tsx`: 상태 `formModal: null|{mode:'create'}|{mode:'edit', group}`, `deleteTarget`; 생성 → `repo.createGroup(input)` → 모달 닫힘 → `setRowSelection({[created.id]:true})`; 편집 → `initial=draftFromGroup`, `zoneLocked = selectMembers(snapshot, id).length>0` → `repo.updateGroup` → 닫힘(선택 유지); 삭제 확인 → `repo.removeGroup` → `setRowSelection({})`, `deleteTarget=null`; 모달·다이얼로그는 조건부 마운트(`formModal!==null && ...`)로 draft 폐기; 편집·삭제 대상이 스냅샷에 없으면(타 화면 삭제) 모달을 열지 않고 선택 해제. 의존 T013, T016, T017. **완료**: S2 1~9 통과; 삭제 후 `snapshot.virtualServers.length` 불변(S6-4 방식으로 콘솔 확인).

**Checkpoint**: S1·S2 통과. 하단 패널과 목록이 항상 같은 값을 보인다.

---

## Phase 5: User Story 3 — 그룹 상세 및 가상서버 구성 (Priority: P1) — 사용자 순서 ⑤·⑥

**Goal**: 상세 카드·탭, 소속 가상서버 표(멀티 선택·검색·정렬·페이지), 선택 모달로 추가, 확인 후 소속 해제(간선 연쇄 삭제·개수 안내)

**Independent Test**: quickstart S3 (1~8)

- [X] T019 [P] [US3] Create `src/features/virtual-server-group/components/GroupMemberToolbar.tsx`: props `{ checkedCount, onAdd, onDetach, onSearch, onRefresh }`; `Button` 추가(secondary)·삭제(secondary, `disabled={checkedCount===0}`), 구분선, `SearchInput`(placeholder "검색어를 입력해주세요.", `customSize={{width:260}}`), 우측 `IconButton icon="list" disabled tooltip="확인 필요"` + `IconButton icon="refresh" tooltip="새로고침"`. 의존 Phase 2. **완료**: Figma 1:51354 가상서버 탭 툴바 일치.
- [X] T020 [P] [US3] Create `src/features/virtual-server-group/components/GroupMemberTable.tsx`: props `{ members, connectionTextOf(vsId), rowSelection, setRowSelection, pageResetKey, searchApplied }`; `Table useMultiSelect useClientPagination getRowId`; 컬럼 `select`(size 45, `HeaderCheckbox`/`CellCheckbox`, `meta:{enableTooltip:false}`), Host, 가상서버명, IP(join ', '), 연결 (IP:PORT)(`enableSorting:false`, `connectionTextOf`), 상태(`Badge`), 생성 일시; `useTableSort`·`useTablePagination`·pageResetKey 리셋; empty `'소속된 가상서버가 없습니다.'`/`'검색 결과가 없습니다.'`. 의존 Phase 2. **완료**: 헤더 체크박스 전체 선택/해제 동작, 연결 컬럼이 셀렉터 값 표시.
- [X] T021 [P] [US3] Create `src/features/virtual-server-group/components/VirtualServerPickerModal.tsx`: props `{ candidates: VirtualServer[], onConfirm(ids: string[]), onClose }`; `Modal isOpen size={{width:1280}} title={PICKER_MODAL_TITLE} buttonTitle="저장" buttonDisabled={checkedIds.length===0} subButton=취소 onRequestClose`; 헤더 행 좌 `SearchInput customSize={{width:260}}`, 우 `<label className="flex items-center gap-2.5 text-[13px] text-gray-300">선택한 항목만 보기 <Switch checked={onlyChecked} onCheckedChange/></label>` + 구분선 + `IconButton refresh`(검색어·onlyChecked·페이지 초기화, 체크 유지); `rowSelection`(`useTableSelection`)은 `visible` 필터와 독립(getRowId 기반)이며 검색·페이지·Toggle 전환에도 유지; `visible = candidates.filter(search).filter(onlyChecked ? checked : all)`; `Table useMultiSelect useClientPagination` 컬럼 select·배포영역·가상서버명·IP·상태(Badge), 본문 래퍼 `grid h-[420px]`, empty `'데이터가 존재하지 않습니다.'`; 저장 → `onConfirm(Object.keys(rowSelection).filter(Boolean))`. 의존 Phase 2. **완료**: Figma 10:116771 일치; 검색으로 숨긴 체크 항목이 저장에 포함됨(정책: 선택 유지).
- [X] T022 [P] [US3] Create `src/features/virtual-server-group/components/MemberDetachDialog.tsx`: props `{ targets: VirtualServer[]|null, edgeCount: number, onConfirm, onClose }`; `AlertDialog type="error" title="가상서버 소속 해제" confirmButtonText="해제" cancelButtonText="취소"`; 본문 `선택한 가상서버 {n}대의 그룹 소속을 해제하시겠습니까? 가상서버는 삭제되지 않습니다.` + `edgeCount>0`이면 `이 가상서버에 연결된 연결 {k}개도 함께 삭제됩니다.`. 의존 Phase 2. **완료**: k=0이면 간선 문장 미표시.
- [X] T023 [US3] Create `src/pages/VirtualServerGroupDetailPage.tsx`: 주입 1줄; `useParams().groupId`; 스냅샷 구독; `group===undefined` → `'존재하지 않는 가상서버 그룹입니다.'` + `<Link to="/topology/virtual-server-group">목록으로 이동</Link>`(NetworkZoneDetailPage 패턴), 이후 hooks 순서 주의(early return 전 hooks 호출); 툴바 `Button` 편집·삭제(secondary) + "액션"(`variant="iconNext" disabled`); `ContentCard title="상세 정보"` + `KeyValueTable` 6항목; `Tabs labels={['가상서버','행위 이력']}` — 가상서버 탭 = GroupMemberToolbar + GroupMemberTable(`members=selectMembers`, `connectionTextOf`), 행위 이력 = `EmptyTabContent`; 상태 `memberSearch`, `memberSelection`, `pageResetKey`, `refreshKey`, `formModal`, `deleteTarget`, `pickerOpen`, `detachTargets`; 편집 → FormModal(`zoneLocked = members.length>0`) → `repo.updateGroup`; 삭제 → DeleteDialog → `repo.removeGroup` → `navigate('/topology/virtual-server-group')`; 추가 → Picker(`candidates=selectCandidates`) → `repo.addMembers(groupId, ids)` → 닫힘; 해제 → `detachTargets=checked`, `edgeCount=countEdgesTouching` → 확인 → `repo.removeMembers` → `memberSelection={}`; 새로고침 → 검색·체크·페이지 초기화만. 의존 T016, T017, T019, T020, T021, T022. **완료**: S3 1~8 통과; 해제 후 `selectGroupEdges`에 해제 노드 참조 없음; 추가 시 중복 소속 없음.
- [X] T024 [US3] Replace Placeholder in `src/app/router.tsx`: `topology/virtual-server-group/:groupId` element → `<VirtualServerGroupDetailPage />`. 의존 T023. **완료**: 목록 "상세 보기" → 상세 진입, LNB 활성 유지.

**Checkpoint**: S1~S3 통과. 목록 하단 패널 가상서버 탭과 상세 표가 같은 소속을 보인다.

---

## Phase 6: User Story 4 — 네트워크 맵 조회·편집 (Priority: P2) — 사용자 순서 ⑦·⑧·⑩

**Goal**: 그룹별 노드·간선 표시, 컨텍스트 메뉴(노드 안내·간선 수정/삭제), 연결 생성 드래그, draft 저장·취소·이탈 가드

**Independent Test**: quickstart S4 (1~12; 7·8의 모달 내부는 US5)

- [X] T025 [P] [US4] Create `src/features/virtual-server-group/model/networkMapGeometry.ts`: `NODE_SIZE=40`, `LABEL_SPACE=40`, `nodeCenter(node)`, `parallelOffset(edges, edge)`(같은 노드 쌍 반대 방향 간선 존재 시 ±10px 수직 오프셋, 아니면 0), `edgePath({from,to,shape,offset})` → SVG `d`(straight `M L`, curved quadratic `Q` 제어점 = 중점 + 수직 40, orthogonal 중간 x 꺾기), `edgeLabelPosition(from,to,shape,offset)` → `{x,y,angle}`(straight는 선 각도, 그 외 0), `dashArray(lineType)`(solid undefined, dashed `'8 4'`, dotted `'2 3'`), `canvasSize(nodes)` → `{width: max(x)+NODE_SIZE+80, height: max(y)+NODE_SIZE+LABEL_SPACE+80}`, `edgeLabelText(edge)`(첫 endpoint `targetIp:targetPort` + 2개 이상이면 ` 외 N`). 순수 함수만. 의존 Phase 2. **완료**: 양방향 간선 두 개의 오프셋 부호가 반대.
- [X] T026 [P] [US4] Create `src/features/virtual-server-group/hooks/useNetworkMapDraft.ts`: 입력 `saved: {nodes, edges}`; 상태 `draft`, `dirty`; `removeEdge(id)`, `upsertEdge(edge)`(id 일치 시 교체, 없으면 push), `reset()`(draft=clone(saved), dirty=false), `markSaved()`(dirty=false); `saved` 참조 변경 시 `dirty===false`일 때만 draft 재동기화(useEffect). 의존 Phase 2. **완료**: dirty 중 saved 변경에도 draft 유지; reset 후 draft deep-equal saved.
- [X] T027 [P] [US4] Create `src/features/virtual-server-group/components/NetworkMapToolbar.tsx`: props `{ connectMode, onConnectModeChange, dirty, onCancel, onSave }`; 우측 정렬 `flex justify-end gap-3`: `<label>요소간 연결 <Switch/></label>`(텍스트 gray-300 13px) + 구분선 + `Button color="secondary" disabled={!dirty}` 취소 + `Button color="primary" disabled={!dirty}` 저장. 의존 Phase 2. **완료**: Figma 15:183765 일치.
- [X] T028 [US4] Create `src/features/virtual-server-group/components/NetworkMapCanvas.tsx`: props per ui-contract §7 (`nodes, nodeLabels, edges, connectMode, highlightedEdgeId, onNodeContextMenu(id,x,y), onEdgeContextMenu(id,x,y), onConnect(sourceId,targetId)`); 컨테이너 `relative` + `canvasSize`; SVG 레이어: 간선마다 `<defs><marker id={`arrow-${edge.id}`} fill={style.color}>` (arrow forward→`markerEnd`, backward→`markerStart`, both→둘, none→없음), 보이는 `<path d stroke={style.color} strokeWidth={style.width} strokeDasharray={dashArray} fill="none">`, 히트용 `<path d stroke="transparent" strokeWidth={12} fill="none" onContextMenu>`, 강조 시 `strokeWidth+1` + `stroke-opacity 1`(비강조 간선 0.6), `<text>` 라벨(`edgeLabelPosition`, `transform=rotate(angle)`, 13px gray-600, `text-anchor middle`); 노드 레이어: 절대 배치 `div`(`size-10 rounded-full bg-white border border-gray-600 flex items-center justify-center`) + `<img src={nodeServerIcon} className="h-5 w-5" alt="">` + 라벨 `span`(13px gray-600 `max-w-[88px] text-center break-words`), `onContextMenu`(preventDefault → 캔버스 상대 좌표 전달), `tabIndex=0` + `aria-label={label}` + `role="button"`; connect 드래그: `connectMode`일 때 노드 `onPointerDown` → `dragFrom=id`, 캔버스 `onPointerMove`로 임시 점선 `<line stroke-dasharray="4 4">` 렌더, 노드 `onPointerUp` → `onConnect(dragFrom, id)`(같은 id 포함 그대로 전달, 판정은 페이지), 캔버스 `onPointerUp`/`onPointerLeave` → 취소; `connectMode=false`면 pointer 핸들러 미부착; 노드 0 → 중앙 `'표시할 가상서버가 없습니다.'`. 의존 T002, T025. **완료**: Figma 15:183542 시각 일치(원형 노드·아이콘·줄바꿈 라벨·화살표·회전 라벨·양방향 평행선); 우클릭 시 브라우저 메뉴 미표시.
- [X] T029 [P] [US4] Create `src/features/virtual-server-group/components/NetworkMapContextMenu.tsx`: props `{ menu: null|{kind:'node'|'edge', x, y}, onClose, onEditNode, onEditEdge, onDeleteEdge }`; `menu===null`이면 null; 절대 배치 0x0 트리거 `div`(`style={{left:x, top:y}}`)를 자식으로 하는 `DropdownMenu open onOpenChange={(o)=>!o&&onClose()} modal={false} side="bottom" align="start" menus={kind==='node' ? [{label:'가상서버 노드 수정', onSelect:onEditNode}] : [{label:'연결 정보 수정', onSelect:onEditEdge},{label:'간선 삭제', color:'negative', onSelect:onDeleteEdge}]}`. 의존 Phase 2. **완료**: Figma 15:183967 문구·negative 색 일치, Esc/외부 클릭으로 닫힘.
- [X] T030 [US4] Create `src/pages/VirtualServerNetworkMapPage.tsx` (조회·메뉴·삭제·저장·취소·가드; 연결 정보 모달 연결은 T036): 주입 1줄; `useParams`; 미존재 → 상세와 동일 안내+Link; `saved = useMemo({nodes: selectNodes, edges: selectGroupEdges}, [snapshot, groupId])`; `useNetworkMapDraft(saved)`; `nodeLabels`(vs.name); 상태 `connectMode`, `contextMenu`(`{kind,id,x,y}|null`), `highlightedEdgeId`(메뉴 열린 간선), `infoDialog: string|null`, `savedNotice: boolean`(3초 타이머); 레이아웃: NetworkMapToolbar → 카드 `rounded border border-gray-100 bg-white overflow-auto` 안에 NetworkMapCanvas; 노드 메뉴 "가상서버 노드 수정" → `infoDialog='가상서버 노드 수정은 디자인 확정 후 제공됩니다.'`(`AlertDialog type="info" confirmButtonText="확인"`); 간선 메뉴 삭제 → `removeEdge`; `onConnect(s,t)`: `s===t` → `infoDialog='자기 자신과는 연결할 수 없습니다.'`; 같은 방향 기존 간선 → `edgeModal={edge,isNew:false}`(T036에서 렌더); 그 외 → `edgeModal={edge: seed, isNew:true}`; 저장 → `repo.saveNetworkMap(groupId, draft)` → `markSaved()` → `savedNotice` 표시 `'저장되었습니다.'`(툴바 좌측 텍스트, `useToast`는 Provider 미확인이므로 미사용); 취소 → `reset()`; `useBlocker(dirty)` → `blocker.state==='blocked'`이면 `AlertDialog type="error" title="변경 사항 폐기" confirmButtonText="나가기" cancelButtonText="계속 편집"` → `proceed()`/`reset()`; `beforeunload`는 추가하지 않음(리로드=초기화 정책). 의존 T026, T027, T028, T029. **완료**: S4 1~6, 8(자기 연결·기존 간선 분기), 9~12 통과; 다른 그룹 맵 진입 시 draft가 섞이지 않음(`groupId` 변경 시 `saved` 참조 변경 + dirty=false → 재동기화; dirty 상태에서는 useBlocker가 이탈을 막아 섞임 불가).
- [X] T031 [US4] Replace Placeholder in `src/app/router.tsx`: `topology/virtual-server-group/:groupId/network-map` element → `<VirtualServerNetworkMapPage />`. 의존 T030. **완료**: 목록 "보기" → 맵 진입, breadcrumb `… > 가상서버 네트워크 맵`, LNB 활성 유지.

**Checkpoint**: S4(모달 내부 제외) 통과. 간선 삭제 → 저장 → 상세 연결 컬럼 반영, 취소 → 복원.

---

## Phase 7: User Story 5 — 연결 정보 수정 (Priority: P2) — 사용자 순서 ⑨

**Goal**: Edge 정보 5필드 + 반복 연결 행 + 검증을 하나의 모달로, 저장은 맵 draft에만 반영

**Independent Test**: quickstart S5 (1~7) + S4 7·8

- [X] T032 [P] [US5] Create `src/features/virtual-server-group/model/colorUtils.ts`: `isHexColor(s)`(`/^#[0-9A-Fa-f]{6}$/`), `normalizeHex(s)`(대문자, `#` 보정), `hexToRgb(hex)`→`{r,g,b}`, `rgbToHex(r,g,b)`(0~255 클램프), `COLOR_PALETTE: string[]`(24색 고정 리터럴, Figma 15:183364 그리드 3행 대응). 의존 없음. **완료**: `rgbToHex(hexToRgb(x)) === normalizeHex(x)`.
- [X] T033 [P] [US5] Create `src/features/virtual-server-group/model/edgeForm.ts`: `EndpointRowDraft{sourceIp,sourcePort:number,targetIp,targetPort:number}`, `EdgeFormDraft{color,width:number,lineType:EdgeLineType|'',shape:EdgeShape|'',arrow:EdgeArrow|'',endpoints:EndpointRowDraft[]}`; `draftFromEdge(edge)`, `newEdgeSeed(id, sourceId, targetId)`(DEFAULT_EDGE_STYLE, endpoints `[ {sourceIp:'',sourcePort:0,targetIp:'',targetPort:0} ]`), `emptyEndpointRow()`, `isPortValid(n)`(정수 1~65535), `findDuplicateEndpointRows(rows)`→중복 인덱스 집합, `validateEdgeDraft(d, sourceIps, targetIps)`→`{ valid: boolean; colorError?, widthError?, rowErrors: Record<index, string> }`(색 hex, width≥1 정수, 3 Select 비어있지 않음, 각 행 IP가 옵션에 포함 ∧ 포트 유효, 중복 행 `'중복된 연결입니다.'`), `edgeFromDraft(base: NetworkMapEdge, d)`→`NetworkMapEdge`(hex 대문자). 의존 Phase 2. **완료**: data-model §3 EdgeFormDraft 규칙 전부 반영; 신규 seed는 invalid.
- [X] T034 [US5] Create `src/features/virtual-server-group/components/ColorSwatchPicker.tsx` (직접 구현 — innogrid ColorPicker/범용 Popover 부재, research R-2): props `{ value: string, onChange(hex), error?: string }`; 트리거 `button type="button"`(`h-8 w-20 rounded border border-gray-75`, `style={{backgroundColor: isHexColor(value)?value:'#FFFFFF'}}`, `aria-label="선 색상 선택"`, `aria-expanded`); 열림 시 절대 배치 패널(`absolute left-[88px] top-0 z-10 rounded border border-gray-100 bg-white p-3 shadow`) — 팔레트 그리드(`grid grid-cols-8 gap-1`, 각 `button` 16px, 선택색 `ring`), 하단 행: 현재색 16px 사각 + `Input`(prefix `#` 텍스트, 6자리, `variant={error?'err':'default'}`, `customSize={{width:80}}`) + `NumberField id="r|g|b" min={0} max={255}` 3개(라벨 R/G/B); hex 유효 시 RGB 동기화, RGB 변경 시 hex 갱신; 외부 `pointerdown`·Esc → 닫힘 + 포커스 트리거 복귀. 의존 T032. **완료**: Figma 15:183364 팝오버 구성 일치; 잘못된 hex 입력 시 `errMessage` 표시.
- [X] T035 [US5] Create `src/features/virtual-server-group/components/EdgeInfoModal.tsx`: props `{ edge: NetworkMapEdge, sourceName, targetName, sourceIps: string[], targetIps: string[], onSubmit(edge), onClose }`; `Modal isOpen size={{width:720}} title="연결 정보 수정" onRequestClose action buttonTitle="저장" buttonDisabled={!validation.valid} subButton=취소`; 섹션 제목 `• Edge 정보`(13px SemiBold) → 선 색상*(ColorSwatchPicker, `error=colorError`) / 선 두께*(`NumberField id="width" min={1} max={20}`, `customSize={{width:120}}`, `errMessage=widthError`) / 선 종류*·형태*·화살표 방향*(`Select` 각 `customSize={{width:304}}`, options = presentation 상수, placeholder "선택해주세요."); 섹션 `• 가상서버 간 연결 정보` → 라벨 행 `출발지 {sourceName}` / `도착지 {targetName}`(SemiBold + Medium) → 각 endpoint 행: `Select options=sourceIps customSize={{width:200}}` + `NumberField min={1} max={65535} customSize={{width:100}}` + `Select options=targetIps` + `NumberField` + 끝 `IconButton icon="plus"`(첫 행, `tooltip="연결 추가"`) 또는 `IconButton icon="minus"`(추가 행, `tooltip="연결 제거"`); `rowErrors[i]`가 있으면 그 행 Select `variant="err" errMessage`; plus → `emptyEndpointRow()` push, minus → splice(첫 행 불가); 저장 → `onSubmit(edgeFromDraft(edge, draft))`; 취소/X → `onClose`. repository·맵 draft 미참조. 의존 T033, T034. **완료**: S5 1~5·7 통과(모달 단독); Figma 기본/반복 행 상태 모두 하나의 컴포넌트.
- [X] T036 [US5] Integrate EdgeInfoModal in `src/pages/VirtualServerNetworkMapPage.tsx`: 상태 `edgeModal: null|{edge, isNew}`; 간선 메뉴 "연결 정보 수정" → `edgeModal={edge:findEdge(id), isNew:false}`; T030의 `onConnect` 분기가 세팅한 `edgeModal` 렌더(`sourceName/targetName = nodeLabels`, `sourceIps/targetIps = virtualServers.find(...).ipAddresses`); `onSubmit(edge)` → `upsertEdge(edge)` → `edgeModal=null`; `onClose` → `edgeModal=null`(isNew면 간선 미생성). 의존 T030, T035. **완료**: S4 7·8, S5 6 통과; 모달 취소 후 `draft.edges` 불변, 저장 후 dirty=true이며 repository 스냅샷은 맵 저장 전까지 불변.

**Checkpoint**: S4·S5 전체 통과.

---

## Phase 8: 라우트·breadcrumb 최종 확인 — 사용자 순서 ⑪

**Purpose**: T009·T014·T024·T031로 연결된 3 라우트의 문구·이동·LNB·미존재 처리 최종 점검

- [X] T037 Verify in `src/app/router.tsx` and three pages: breadcrumb/title 문구가 ui-contract §1과 일치, 상세·맵의 `Link` 이동 경로 `/topology/virtual-server-group`, 목록 "보기"/"상세 보기" 경로, LNB 활성이 세 경로 모두 "가상서버 그룹"(prefix 매칭), 잘못된 `groupId`와 삭제 직후 그룹의 상세/맵이 안내 화면으로 전환. `menuTree.ts`·`shared/` 무수정 확인(`git status`). **완료**: S1 9·10, S3 1·3, S4 1 재확인 + `git diff --stat`에 router.tsx와 신규 파일만.

---

## Phase 9: Polish & 검증 — 사용자 순서 ⑫

**Purpose**: 핵심 검증 8항목, Figma 시각 비교, 게이트

- [X] T038 [P] Run data-boundary checks (quickstart S6): `grep -rn "fixtureVirtualServerGroupRepository" src` → 3 page 파일만; `grep -rn "fetch(\|axios\|localStorage" src/features/virtual-server-group src/pages/VirtualServerGroup*.tsx src/pages/VirtualServerNetworkMapPage.tsx` → 0; `grep -rn "Math.random\|randomUUID" src/features/virtual-server-group` → 0; `grep -rn "from '../../network-topology\|features/network-topology" src/features/virtual-server-group` → 0. **완료**: 4개 grep 결과 기준 충족.
- [ ] T039 Run core consistency scenarios in browser (사용자 핵심 검증): (a) 목록·상세·맵 일관성 — 그룹 생성→상세→가상서버 2대 추가→맵 연결 1개 저장→상세 연결 컬럼·목록 하단 패널 가상서버 탭 동일; (b) 그룹 삭제 후 다른 그룹 선택 모달 후보에 가상서버 잔존; (c) 이미 소속된 가상서버가 후보에 없음 + `addMembers` 재호출에도 소속 1건; (d) 소속 해제 후 맵에 끊어진 간선 없음(`selectGroupEdges` 결과에 해제 id 없음, 캔버스에 잔상 없음); (e) 그룹 폼·선택 모달·연결 정보 모달 취소와 맵 취소 후 스냅샷 deep-equal 이전; (f) 그룹 A 맵에서 간선 삭제(미저장) → 이탈 다이얼로그 "나가기" → 그룹 B 맵에 A 변경 없음, B 저장 후 A 맵 원본 유지; (g) 선택 모달에서 체크 → 검색 → 페이지 이동 → Toggle on/off → 체크 유지 및 저장 포함; (h) 키보드 — Tab으로 툴바·표·탭·모달 필드 순회, 모달 Esc 닫힘 후 포커스가 트리거 버튼(생성/편집/추가)으로 복귀(innogrid Modal 기본 동작 확인, 미복귀 시 `onRequestClose`에서 ref focus), 컨텍스트 메뉴 Esc 닫힘, 오류 메시지(hex·중복 연결·포트)가 필드 옆에 표시. **완료**: (a)~(h) 전부 통과, 실패 항목은 수정 후 재확인. **진행 상황(2026-09-07)**: (a)~(g) 브라우저 검증 통과. (h)는 Esc 닫힘·오류 메시지 표시는 확인, Tab 순회와 모달 닫힘 후 트리거 포커스 복귀는 자동화 도구 한계로 미검증 — 수동 확인 필요.
- [X] T040 [P] Figma visual comparison per contracts/ui-contract.md §9 checklist against nodes 1:33413, 1:38091, 1:51354, 10:116771, 15:183542, 15:183754, 15:183364 (`get_screenshot` 대조). 차이가 있으면 Tailwind 간격·폭만 조정(컴포넌트 교체 금지). **완료**: 체크리스트 9항목 체크.
- [X] T041 Run `npm run lint` and `npm run build` at repo root; 오류 0. Tailwind 미스캔 시 dev 서버 재시작 후 재확인. **완료**: 두 명령 exit 0.
- [X] T042 Write completion report (CLAUDE.md §14): 변경 내용, 설계 판단(직접 구현 3건 — ColorSwatchPicker·NetworkMapCanvas·구분선, innogrid 부재 확인 근거), 변경 파일 목록, 검증 결과(S1~S6·T039·T040·T041), 남은 확인 필요 항목(Q4·Q5·Q8·Q10·행위 이력·동작/액션·노드 수정 폼). **완료**: 보고 작성.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 Setup** → **Phase 2 Foundational**(T003→T004→T008; T005·T006·T007은 T003 후 병렬; T009는 독립) → 사용자 스토리
- **US1 (Phase 3)**: Phase 2 완료 후. 다른 스토리 의존 없음
- **US2 (Phase 4)**: T013(목록 페이지) 필요 — 모달 연결 지점
- **US3 (Phase 5)**: T016·T017(폼 모달·삭제 다이얼로그 재사용) 필요
- **US4 (Phase 6)**: Phase 2만 필요(US3 없이도 fixture 첫 그룹으로 검증 가능). 단 S4 7·8의 모달 내부는 US5
- **US5 (Phase 7)**: T030(맵 페이지) 필요
- **Phase 8·9**: 모든 스토리 완료 후

### Story Completion Order

US1 → US2 → US3 → US4 → US5 (사용자 요청 순서 ②~⑩과 동일)

### Parallel Opportunities

- Phase 2: T005, T006, T007 병렬(T003 후); T009 독립
- US1: T010, T011, T012 병렬 → T013
- US2: T015, T017 병렬 → T016 → T018
- US3: T019, T020, T021, T022 병렬 → T023
- US4: T025, T026, T027, T029 병렬 → T028(T025 후) → T030
- US5: T032, T033 병렬 → T034 → T035 → T036
- Phase 9: T038, T040 병렬; T039·T041 순차

## Parallel Example: User Story 4

```text
동시 착수: T025 networkMapGeometry.ts · T026 useNetworkMapDraft.ts · T027 NetworkMapToolbar.tsx · T029 NetworkMapContextMenu.tsx
이후: T028 NetworkMapCanvas.tsx (T025 필요) → T030 VirtualServerNetworkMapPage.tsx → T031 router
```

## Implementation Strategy

### MVP First (US1)

1. Phase 1~2 완료 → `npm run build`
2. Phase 3 완료 → quickstart S1 검증 → 목록 화면 데모 가능

### Incremental Delivery

1. + US2 → S2 (CRUD, 데이터 일관성)
2. + US3 → S3 (상세·멤버십·해제 연쇄)
3. + US4 → S4 (맵 조회·삭제·저장·취소·가드)
4. + US5 → S5 (연결 정보 모달·검증)
5. Phase 8~9 → 게이트·보고

## Notes

- 컴포넌트는 repository·fixture를 import하지 않는다(T038 grep으로 검증). 데이터·콜백은 page에서 props로 내린다.
- innogrid-ui props는 research R-2 표에 검증된 것만 사용한다. `Label`, `Popover`, `Toggle`, `ColorPicker`, `ContextMenu`는 사용 금지(미문서/부재).
- `Table`에 `pagination`을 넘기지 않을 때는 반드시 `usePagination={false}`(하단 패널 읽기 전용 표).
- `Select`의 `isError`는 조회 실패 전용 — 검증 오류는 `variant="err"` + `errMessage`.
- Task 완료 시 tasks.md의 체크박스를 `[x]`로 갱신한다.

---

# Phase 2 — API 연동 Tasks (2026-09-09)

**Input**: spec.md Phase 2(FR-060~073), plan.md Phase 2, contracts/api-contract.md·api-query-contract.md, api-ui-differences.md(VSG-API-UI-DIFF-001~029), data-model.md §6~11, quickstart.md A1~A8

**보존**: T001~T042와 완료 체크는 Phase 1 이력이다. T039 (h)(Tab 순회·포커스 복귀)는 Phase 2 검증 T072에 포함한다. 기존 API 관련 task는 없다(Phase 1은 API 미연동).

**Tests**: 테스트 러너 없음. lint·build + quickstart A1~A8(실제 백엔드 `101.79.72.52:8080`, 확인된 테스트 그룹만 생성·삭제). **경계 fixture는 `specs/022-virtual-server-group/fixtures/*.json`(문서)로만 두고 fetch 패치/DevTools 오버라이드에 사용. `src/`에 fixture·fallback 금지(FR-060).** API 미지원·미검증 항목은 `[X]`로 표시하지 않는다.

**Organization**: 사용자 순서 1→Phase 10, 2→Phase 11, 3→US1, 4→US2, 5·6→US3, 7→US4·US5, 8→각 US 내 + Phase 16, 9·10→Phase 17. 경로 약어 `FV/` = `src/features/virtual-server-group/`.

---

## Phase 10: Setup — 공통 Client·인증·API 계약 확인 (사용자 순서 1)

- [X] T043 023 공통 Client 재확인: `src/shared/api/index.ts` export(`apiClient.get/post/put/delete`, `ApiError`, `RequestOptions`)와 `src/features/integrated-topology/api/topologyQueries.ts`의 `shouldRetry`·`classify*Error` 선례를 읽고, 토큰·refresh·logout을 feature에서 다루지 않음을 `specs/022-virtual-server-group/research.md` R-7에 확인 표기
- [X] T044 [P] Swagger 재대조: `curl -s http://101.79.72.52:8080/v3/api-docs`로 태그 `토폴로지 > 가상서버 그룹` 12 endpoint·스키마가 `specs/022-virtual-server-group/contracts/api-contract.md` §0~§4와 일치하는지 확인, 차이는 `api-ui-differences.md` DIFF-030부터 추가
- [X] T045 [P] 경계 fixture 작성(문서 전용): `specs/022-virtual-server-group/fixtures/groups.json`(memberCount 0·>0·undefined 그룹, 긴 설명, description 없음), `servers.json`(status `ACTIVE`/`SHUTOFF`/`RESIZE`, connections 빈 배열·2건, ip 없음), `candidates.json`(빈 배열·10건), `network-map.json`(같은 (source,target) 간선 3건, 반대 방향 1건, 노드 없는 serverId 참조 간선 1건, endpoint `"abc"` 파싱 실패 1건, 노드 7개), `network-map-empty.json`(nodes·edges 빈 배열), `deploy-zones.json`(configured true/false 혼합)

---

## Phase 11: Foundational — DTO·mapper·query key·훅 (사용자 순서 2)

**Purpose**: 모든 US가 의존하는 데이터 계층. 완료 전 US 착수 금지.

- [X] T046 도메인 타입 개정 `FV/types/virtualServerGroup.ts` — data-model §7: `VirtualServerGroup{id: string, deploymentZone, name, description, enabled, createdBy, createdAt, memberCount: number | undefined}`, `VirtualServerStatus = 'powered-on' | 'powered-off' | 'unknown'` + `VirtualServerStatusInfo{kind, raw}`, `GroupMember{memberId, serverId, deploymentZone, name, host, ip, connections: string[], status}`, `CandidateServer`, `DeployZoneOption`, `NetworkMapNode{serverId, name, ip, status, position}`, `NetworkMapEdge{id, sourceId, targetId, style, endpoints: ConnectionEndpoint[]}`, `ConnectionEndpoint{apiEdgeId?, sourceIp, sourcePort, targetIp, targetPort, raw?}`. `VirtualServer`·`GroupMembership`·`NetworkMapInput`·`GroupInput`의 fixture 전용 필드 제거(`// VSG-API-UI-DIFF-001` 주석: 서버 발급 ID)
- [X] T047 DTO + fetch/mutate `FV/api/vsgApi.ts` — api-contract §1~§4 `*Response`/`*Request` 인터페이스(전 필드 optional), `BASE = '/api/v1/vm-groups'`, `fetchGroups`, `fetchGroup(id)`, `createGroup(body)`, `updateGroup(id, body)`, `deleteGroup(id)`, `fetchGroupServers(id)`, `addGroupServers(id, {serverIds})`, `removeGroupServer(id, memberId)`, `fetchCandidates(id)`, `fetchNetworkMap(id)`, `saveNetworkMap(id, {edges})`, `fetchDeployZones()`(`/api/v1/topology/deploy-zones`). 경로 `encodeURIComponent`, `signal` 전달. 파일 상단 주석 `// VSG-API-UI-DIFF-024: VM 삭제 API(/api/v1/vms/*)는 이 feature에서 호출하지 않는다`, `// VSG-API-UI-DIFF-012: /histories 미연결(디자인 미확정)`
- [X] T048 mapper `FV/api/vsgMapper.ts` — `MappingError(field, reason)`; `mapGroup`(id number→string 필수, name·deployZone 필수, memberCount optional number — `// VSG-API-UI-DIFF-003`), `mapGroups`(배열 필수), `mapMembers`(memberId·serverId 필수, ip·host·connections 기본 `''`/`[]` — `// VSG-API-UI-DIFF-005`), `mapCandidates`(`// VSG-API-UI-DIFF-006`), `toVmStatus(raw)`(`ACTIVE→powered-on`, `SHUTOFF→powered-off`, 그 외 unknown+raw — `// VSG-API-UI-DIFF-016`), `mapDeployZones`(name 필수, configured boolean 필수 — `// VSG-API-UI-DIFF-004`), `mapNetworkMap`: 노드 serverId 필수 + `autoLayoutNodes`(serverId 정렬 — `// VSG-API-UI-DIFF-008`), 노드 없는 serverId 참조 간선 제외(`// VSG-API-UI-DIFF-010`), `groupApiEdges`((source,target) 그룹핑, `parseEndpoint` 마지막 `:` 분리·실패 시 `raw` 보존 — `// VSG-API-UI-DIFF-011`), 간선 style = `DEFAULT_EDGE_STYLE`(`// VSG-API-UI-DIFF-009`), IP 옵션 단일(`// VSG-API-UI-DIFF-017`); `toGroupRequest(draft)`(4필드 전체), `toEdgeRequests(edges)`(행마다 EdgeRequest, raw 행은 원문 전송 — `// VSG-API-UI-DIFF-029`)
- [X] T049 query keys·오류 `FV/api/vsgQueries.ts` — api-query-contract §1 `vsgKeys`, `GROUP_ID_PATTERN = /^\d+$/`, `shouldRetry`(401/403/404·MappingError 무재시도, 그 외 1회), `classifyVsgError → 'forbidden'|'not-found'|'network'|'contract'|'server'|'unknown'`, `vsgErrorMessage(error, fallback?)`(server는 `ApiError.message` 우선, contract는 필드명 포함). 주석 `// VSG-API-UI-DIFF-002`(목록 key에 검색·정렬·페이지 미포함 — 서버 파라미터 없음), `// VSG-API-UI-DIFF-014`, `// VSG-API-UI-DIFF-026`(version/ETag 없음 → 충돌 감지 미지원)
- [X] T050 [P] 조회 훅 `FV/hooks/useVsgQueries.ts` — api-query-contract §2의 6개 훅. 공통 옵션 `retry: shouldRetry`, `refetchOnWindowFocus: false`, `refetchOnReconnect: false`, `refetchInterval` 없음. `useGroupQuery/useGroupMembersQuery/useNetworkMapQuery`는 `enabled: GROUP_ID_PATTERN.test(groupId)`, `useCandidatesQuery(groupId, open)`·`useDeployZonesQuery(open)`은 열릴 때만
- [X] T051 [P] 변경 훅 `FV/hooks/useVsgMutations.ts` — api-query-contract §3 매트릭스: `useCreateGroup`(invalidate list, setQueryData group), `useUpdateGroup`(setQueryData group + invalidate list), `useDeleteGroup`(invalidate list, removeQueries group·servers·networkMap·candidates), `useAddMembers`(invalidate servers·networkMap·candidates·list), `useRemoveMembers`(memberId 순차 DELETE, 첫 실패 중단, 반환 `{done, failed:{memberId, message}}`, 종료 시 invalidate — `// VSG-API-UI-DIFF-025`), `useSaveNetworkMap`(응답으로 setQueryData networkMap, invalidate servers·list — `// VSG-API-UI-DIFF-013`). 주석 `// VSG-API-UI-DIFF-007`·`// VSG-API-UI-DIFF-010`·`// VSG-API-UI-DIFF-021`·`// VSG-API-UI-DIFF-023`·`// VSG-API-UI-DIFF-024`
- [X] T052 셀렉터·표현 개정 `FV/model/virtualServerGroupSelectors.ts`(스냅샷 입력 → query 데이터 입력: `selectGroupEdges`·`countEdgesTouching`은 `NetworkMapEdge[]` 입력, `selectCandidates`·`selectConnectionText`·`selectDeploymentZones`·`selectMembers`·`selectNodes` 제거 또는 단순화), `FV/model/virtualServerGroupPresentation.ts`(`statusLabel/statusBadgeColor`에 `unknown` → '알 수 없음 · {raw}'/neutral — `// VSG-API-UI-DIFF-016`), `FV/model/networkMapGeometry.ts`(`autoLayoutNodes(serverIds)` 결정적 배치 `x = 80 + 160*(index%6)`, `y` 행 단위 — `// VSG-API-UI-DIFF-008`)

**Checkpoint**: `npx tsc -p tsconfig.app.json --noEmit` 통과(페이지가 아직 repository를 참조하므로 T053 전까지 repository 파일은 유지).

---

## Phase 12: US1 그룹 목록 조회 — API (Priority: P1) 🎯 MVP (사용자 순서 3)

**Goal**: 목록·하단 패널이 실제 API로 표시되고 로딩·빈·권한·서버 오류를 구분한다.

**Independent Test**: quickstart A1(요청 1건, 검색·정렬·페이지 요청 0건, 새로고침 1건, 하단 패널 servers 1건, 행위 이력 탭 요청 0건).

- [X] T053 [US1] 목록 페이지 전환 `src/pages/VirtualServerGroupPage.tsx` — repository 주입·`useSyncExternalStore` 제거 → `useGroupsQuery()`; `groups = data ?? []`; 상태 분기(pending → Table `isLoading`, error → Table `isError` + `errorMessage=vsgErrorMessage`, forbidden 문구, 빈 배열 → 기존 empty 문구); 검색·정렬·페이지는 기존 클라이언트 로직 유지(`// VSG-API-UI-DIFF-002`); 새로고침 = `refetch()` + 화면 상태 초기화(`// VSG-API-UI-DIFF-021`); 선택 행 소멸 시 선택 해제 effect 유지. 주석 `// VSG-API-UI-DIFF-015`
- [X] T054 [US1] 하단 패널 `FV/components/VirtualServerGroupBottomPanel.tsx` — props를 `group: VirtualServerGroup`, `members` 대신 내부에서 `useGroupMembersQuery(group.id)`(가상서버 탭 활성 시에만 `enabled`) 호출하거나 페이지에서 query 결과를 props로 전달(선택: props 전달 — 컴포넌트는 훅 미호출 유지, Phase 1 규약). 가상서버 탭 Table `isLoading/isError/errorMessage`, 6컬럼(`// VSG-API-UI-DIFF-005`), 행위 이력 탭 empty 유지(`// VSG-API-UI-DIFF-012`)
- [X] T055 [US1] 목록 표·툴바 `FV/components/VirtualServerGroupTable.tsx`(props에 `isLoading`·`isError`·`errorMessage` 추가, 생성일시 포맷터 적용), `FV/components/VirtualServerGroupToolbar.tsx`(새로고침 `isLoading={isFetching}`, 동작 드롭다운 비활성 유지 `// VSG-API-UI-DIFF-027`)

**Checkpoint**: A1 통과.

---

## Phase 13: US2 그룹 생성·편집·삭제 — API (Priority: P1) (사용자 순서 4)

**Goal**: 생성·편집·삭제가 실제 API로 동작하고 pending 중 중복 제출 방지, 성공 후에만 닫힘, 실패 시 입력 유지.

**Independent Test**: quickstart A2(deploy-zones 1건, POST/PUT/DELETE 각 1건, PUT body 4필드, `/vms/*` 0건, 404 오버라이드 시 모달 유지).

- [X] T056 [US2] 폼 모달 `FV/components/VirtualServerGroupFormModal.tsx` — 배포영역 옵션 = `useDeployZonesQuery(isOpen)`(페이지에서 props로 전달) `{value: name, label: configured ? name : name + ' (미설정)'}`(`// VSG-API-UI-DIFF-004`), 조회 실패 시 Select `isError`; 편집 시 `memberCount > 0 || memberCount === undefined`이면 배포영역 비활성 + 사유(`// VSG-API-UI-DIFF-020`·`// VSG-API-UI-DIFF-028`); props `isSubmitting`(저장 버튼 `isButtonLoading`, `buttonDisabled`, 닫기 차단), `submitError: string | null` 표시; 편집 draft는 현재 그룹 4필드 전체로 초기화(전체 교체 유실 방지)
- [X] T057 [US2] 삭제 다이얼로그 `FV/components/VirtualServerGroupDeleteDialog.tsx` — `isPending`·`errorMessage` props, 문구 "가상서버는 삭제되지 않습니다" 유지(`// VSG-API-UI-DIFF-024`)
- [X] T058 [US2] 페이지 연결 `src/pages/VirtualServerGroupPage.tsx` — `useCreateGroup/useUpdateGroup/useDeleteGroup`; `onSuccess`에서만 모달 닫기·선택 갱신; 실패 시 `submitError = vsgErrorMessage(error)`; `toGroupRequest(draft)` 4필드 전송

**Checkpoint**: A2 통과(테스트 그룹 생성→편집→삭제, 확인된 테스트 대상만).

---

## Phase 14: US3 그룹 상세·가상서버 구성 — API (Priority: P1) (사용자 순서 5·6)

**Goal**: 상세 URL 직접 접근, 소속 표, 후보 조회, 추가(bulk 1건), 해제(순차·부분 실패 표시).

**Independent Test**: quickstart A3·A4.

- [X] T059 [US3] 상세 페이지 `src/pages/VirtualServerGroupDetailPage.tsx` — `useGroupQuery(groupId)`·`useGroupMembersQuery(groupId)`·`useNetworkMapQuery(groupId)`(간선 개수용); `GROUP_ID_PATTERN` 불일치·404 → 기존 "그룹을 찾을 수 없습니다" 화면(`// VSG-API-UI-DIFF-022`), 403 → 권한 문구, 그 외 오류 + 다시 시도, pending → Loading; 편집·삭제 mutation 연결(삭제 성공 시 목록으로 이동); 액션 드롭다운 비활성 유지(`// VSG-API-UI-DIFF-027`)
- [X] T060 [P] [US3] 소속 표 `FV/components/GroupMemberTable.tsx` — 컬럼 체크박스·Host·가상서버명·IP·연결(IP:PORT)·상태 6개(생성 일시 제거 `// VSG-API-UI-DIFF-005`), 연결 = `connections.join(', ')` 빈 배열 `-`, 상태 Badge unknown 처리, `isLoading/isError/errorMessage`, `getRowId = memberId`
- [X] T061 [P] [US3] 선택 모달 `FV/components/VirtualServerPickerModal.tsx` — 후보는 props(`candidates`, `isLoading`, `isError`, `errorMessage`)로 받고 클라이언트 배포영역·소속 재필터 제거(`// VSG-API-UI-DIFF-006`); 검색·"선택한 항목만 보기" 유지; `isSubmitting`·`submitError` props; `getRowId = serverId`
- [X] T062 [P] [US3] 해제 다이얼로그 `FV/components/MemberDetachDialog.tsx` — 간선 개수 props(`networkMap` 캐시 기준, 캐시 없으면 개수 미표시 `// VSG-API-UI-DIFF-010`), 진행 상태(`n/m 처리 중`), 결과 `{done, failed}` 표시(`// VSG-API-UI-DIFF-025`), 실패가 있으면 닫기만 제공하고 "완료"로 표시하지 않음; 성공 0건이면 "해제되지 않았습니다" + 첫 실패 항목명·서버 message를 표시하고 닫기만 제공(재시도 버튼 없음 — 순차 정책)
- [X] T063 [US3] 페이지 연결 `src/pages/VirtualServerGroupDetailPage.tsx` — `useCandidatesQuery(groupId, pickerOpen)`, `useAddMembers`(성공 시 모달 닫기), `useRemoveMembers`(memberId 목록 순차, 결과를 다이얼로그에 전달), `countEdgesTouching(networkMap.edges, serverIds)`로 개수 계산

**Checkpoint**: A3·A4 통과(부분 실패는 DevTools 오버라이드로 유도).

---

## Phase 15: US4·US5 네트워크 맵 조회·편집·연결 정보 — API (Priority: P2) (사용자 순서 7)

**Goal**: 맵이 서버 데이터로 표시되고 draft·저장·취소·이탈 가드가 API 위에서 동작. 스타일은 비활성, 좌표는 자동 배치.

**Independent Test**: quickstart A5·A6.

- [X] T064 [US4] 맵 페이지 `src/pages/VirtualServerNetworkMapPage.tsx` — `useGroupQuery`·`useNetworkMapQuery`; `saved = useMemo(() => data ?? EMPTY_MAP, [data])`; `useNetworkMapDraft(saved)`; 404/403/오류/로딩 분기(`// VSG-API-UI-DIFF-022`); `nextEdgeId` import 제거 → 새 간선 id `${sourceId}->${targetId}`(`// VSG-API-UI-DIFF-019`); `useSaveNetworkMap` → 저장 버튼 `isLoading`, 성공 시 `markSaved`, 실패 시 draft 유지 + 오류 문구(`// VSG-API-UI-DIFF-013`); 취소 = `reset()`; `useBlocker(dirty)` 유지; 페이지 루트 또는 draft 소유 컴포넌트에 `key={groupId}`를 부여해 그룹 전환 시 draft·dirty가 항상 새 그룹의 `saved`로 초기화되게 한다(dirty 무시 규칙과의 충돌 방지); 주석 `// VSG-API-UI-DIFF-015`
- [X] T065 [P] [US4] draft 훅 `FV/hooks/useNetworkMapDraft.ts` — 입력 타입을 `{nodes: NetworkMapNode[]; edges: NetworkMapEdge[]}`(query 데이터)로, dirty일 때 `saved` 변경 무시 규칙에 주석 `// VSG-API-UI-DIFF-013: refetch가 미저장 draft를 덮어쓰지 않음`; `upsertEdge`가 `endpoints[].raw` 보존
- [X] T066 [P] [US4] 캔버스·툴바 `FV/components/NetworkMapCanvas.tsx`(노드 `serverId`·`ip` 기반 라벨, 스타일은 `DEFAULT_EDGE_STYLE`), `FV/components/NetworkMapToolbar.tsx`(저장 버튼 `isLoading`·`disabled={!dirty || isSaving}`, 오류 문구 슬롯), `FV/components/NetworkMapContextMenu.tsx`(노드 수정 비활성 유지 `// VSG-API-UI-DIFF-018`)
- [X] T067 [US5] 연결 정보 모달 `FV/components/EdgeInfoModal.tsx` — 색상·두께·선 종류·형태·화살표 5필드 `disabled` + 상단 안내 "선 스타일은 서버가 지원하지 않아 저장되지 않습니다"(`// VSG-API-UI-DIFF-009`); IP Select 옵션 = 해당 노드 `ip` 1개, 빈 값이면 행 저장 불가 안내(`// VSG-API-UI-DIFF-017`); `raw` 행은 읽기 전용 + "형식 확인 필요" 표시(`// VSG-API-UI-DIFF-011`); 저장은 draft `upsertEdge`만(요청 0건)
- [X] T068 [US5] 폼 모델 `FV/model/edgeForm.ts` — `validateEdgeDraft`에서 스타일 검증 분리(`styleEditable=false`면 미적용), `raw` 행 검증 제외, `serializeEndpoint(ip, port)`/`parseEndpoint(text)` 헬퍼(mapper와 공유 — `// VSG-API-UI-DIFF-011`), `edgeFromDraft`가 style을 `DEFAULT_EDGE_STYLE`로 고정

**Checkpoint**: A5·A6 통과(저장은 확인된 테스트 그룹에서만).

---

## Phase 16: 오류·pending·draft 보호·cache 갱신 정리 (사용자 순서 8)

- [X] T069 fixture repository 제거 — `FV/repository/virtualServerGroupRepository.ts`·`fixtureVirtualServerGroupRepository.ts` 삭제, 잔여 import 0건(`grep -rn "repository\|fixture" src/features/virtual-server-group src/pages/VirtualServerGroup* src/pages/VirtualServerNetworkMapPage.tsx` = 없음), `contracts/virtual-server-group-repository.md`는 이력으로 유지
- [X] T070 cache·draft 혼선 점검 — 그룹 A 맵 dirty 상태에서 B 맵으로 이탈(나가기) 후 복귀 시 A draft가 남지 않고 `saved`로 초기화됨(T064의 `key={groupId}`가 적용되어 있는지 확인), B 저장이 A 캐시(`networkMap(A)`)를 건드리지 않음을 `src/pages/VirtualServerNetworkMapPage.tsx`에서 확인
- [X] T071 [P] 오류 문구 일관성 — 모달·다이얼로그·페이지의 오류 표시가 모두 `vsgErrorMessage`를 쓰고 빈 catch·console.error 대체가 없음을 `grep -rn "catch" src/features/virtual-server-group src/pages/VirtualServerGroup*`으로 확인

---

## Phase 17: 차이 주석·대응표 연결 및 검증 (사용자 순서 9·10)

- [X] T072 차이 주석 전수 대조 — `grep -rn "VSG-API-UI-DIFF" src/features/virtual-server-group src/pages/VirtualServerGroup*.tsx src/pages/VirtualServerNetworkMapPage.tsx` 결과를 `specs/022-virtual-server-group/contracts/api-query-contract.md` §6 및 `api-ui-differences.md` "관련 코드 위치" 열과 1:1 대조, 누락 주석 추가·위치 열 실제 경로로 갱신. 주석 형식 `// VSG-API-UI-DIFF-0NN: <요구> ↔ <계약> → <처리·제한>`(TODO·인증정보 없음)
- [X] T073 [P] `api-ui-differences.md` 최종화 — 구현 중 발견 차이를 DIFF-030 이후로 추가, 미확정 5건(후보 포함 범위·endpoint 서버 형식·해제 cascade·400/409 형태·행위 이력 디자인) 백엔드 질의 문구 정리
- [ ] T074 검증 실행 — `npm run lint`, `npm run build` 0 오류; quickstart A1~A8 수행 결과를 `specs/022-virtual-server-group/quickstart.md` "실행 기록(2026-MM-DD)"에 기록. 특히: 목록·상세·맵 일관성(추가 후 세 화면 동일), 다른 그룹 간 cache·draft 혼선 없음(T070), 소속 해제 후 끊어진 간선 참조 없음(mapper 제외 + refetch), 취소 시 변경 요청 0건, 저장 실패 시 draft 유지, PUT 전체 교체에서 4필드 유실 없음, 부분 해제 실패를 전체 성공으로 표시하지 않음, `src/`에 fixture import 0건. **실서버 변경은 확인된 테스트 그룹(이름 접두 `test-` 등 사용자 확인)에서만 수행**하고 미검증 항목은 `[ ]` 유지
- [ ] T075 [P] 접근성 재검증(T039 (h) 이월) — Tab으로 툴바·표·탭·모달 필드 순회, 모달 Esc 닫힘 후 트리거 포커스 복귀, 비활성 스타일 필드가 스크린리더에 disabled로 노출되는지 확인. 미검증이면 `[ ]` 유지

---

## Dependencies & Execution Order (Phase 2)

- Phase 10(T043~T045): 즉시, T044·T045 병렬.
- Phase 11(T046~T052): T046 → T047 → T048 → T049 → (T050 ∥ T051) → T052.
- Phase 12 US1(T053~T055): Phase 11 후. T054·T055 병렬 후 T053 연결.
- Phase 13 US2(T056~T058): US1 후(같은 페이지 파일). T056·T057 병렬 → T058.
- Phase 14 US3(T059~T063): Phase 11 후, US1·US2와 독립(다른 페이지). T060·T061·T062 병렬 → T059 → T063.
- Phase 15 US4·US5(T064~T068): Phase 11 후. T065·T066·T068 병렬 → T067 → T064.
- Phase 16(T069~T071): 모든 US 후(T069는 마지막 repository 참조 제거 시점). T071 병렬.
- Phase 17(T072~T075): Phase 16 후. T073·T075 병렬 → T072 → T074.

### Parallel Opportunities

- Phase 11: T050/T051. US3: T060/T061/T062. US4·5: T065/T066/T068. US2와 US3, US3와 US4·5는 서로 다른 페이지·컴포넌트라 팀 단위 병렬 가능(공유 파일 `vsgQueries.ts`·`vsgMutations.ts`는 Phase 11에서 완결).

## Parallel Example: US3

```
T060 GroupMemberTable ∥ T061 VirtualServerPickerModal ∥ T062 MemberDetachDialog
→ T059 DetailPage query·상태 분기 → T063 mutation 연결(add·remove 순차)
```

## Implementation Strategy (Phase 2)

- **MVP**: Phase 10~12(T043~T055) — 목록이 실제 API로 표시되고 오류 상태가 구분된다.
- **Incremental**: US2 → US3 → US4·US5 순으로 각 quickstart A 시나리오 통과 후 진행. repository 삭제(T069)는 마지막 페이지 전환 직후.
- 실서버 변경(생성·편집·삭제·추가·해제·맵 저장)은 확인된 테스트 그룹에서만 수행하고, 검증하지 못한 항목은 완료 처리하지 않는다.

## Notes (Phase 2)

- 컴포넌트는 훅을 직접 호출하지 않고 페이지가 query·mutation 결과를 props로 내린다(Phase 1 규약 유지). 예외: 없음.
- `Select` `isError`는 조회 실패 전용, 검증 오류는 `variant="err"` + `errMessage`(Phase 1 규약).
- innogrid-ui Table은 높이 확정 컨테이너가 필요하다(024 실측: 없으면 헤더만 렌더).
- 스타일 5필드 비활성은 `disabled`/`isDisabled` prop만 사용하고 className으로 재구현하지 않는다.
