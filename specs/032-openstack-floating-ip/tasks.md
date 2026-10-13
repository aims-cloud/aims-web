# Tasks: Openstack 네트워크 > 유동 IP UI

**Input**: Design documents from `/specs/032-openstack-floating-ip/`

**Prerequisites**: plan.md(D-1~D-16, 구현 순서 7단계), spec.md(US1~US5, FR-001~065, clarify 3건), research.md(R-01~R-19), data-model.md(§1~§8), contracts/(ui-contract §1~§10 · repository-contract C-1~C-8), quickstart.md(V-01~V-33, Figma 대조 체크 4영역), figma-screens/01~04

**Tests**: 저장소 러너는 `node --test "tests/**/*.test.ts"`(순수 함수만, React 렌더 불가). 사용자가 요구한 네 회귀 — (a) 목록과 상세의 IP 값 불일치, (b) 다른 행 선택 후 이전 이력이 남음, (c) 검색·페이지 전환 후 잘못된 행 강조, (d) 가짜 IP 할당 성공 표시 — 는 순수 함수 단위 테스트(화면 모델 셀렉터·선택 정리 규칙·repository 쓰기 메서드 부재·소스 텍스트 단언)와 quickstart 브라우저 검증(V-03·V-05·V-09·V-10·V-13·V-22·V-31~V-33)으로 나누어 포함한다.

**Organization**: 사용자가 지정한 7개 항목을 phase에 대응시켰다. ① Figma 인벤토리·innogrid 매핑 → Phase 1 / ② fixture·화면 모델 → Phase 2 / ③ 목록·검색·정렬·페이지네이션 → Phase 3(US1) / ④ 행 선택·하단 상세·행위 이력 탭 → Phase 4(US2)·Phase 5(US3) / ⑤ 상세 경로·직접 진입 → Phase 6(US4) / ⑥ 빈 결과·미할당·잘못된 ID·접근성 → 각 phase 내 + Phase 8 / ⑦ 시각 비교·회귀 → Phase 7(US5) + Phase 8.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일·미완료 의존 없음 → 병렬 가능
- **[Story]**: US1~US5(스토리 phase만)

---

## Phase 1: Setup — Figma 인벤토리·innogrid 매핑 확정 (사용자 항목 ①)

**Purpose**: specify·plan 단계 조사 결과를 구현 직전에 재확인하고 계약 문서에 고정한다. 코드 수정 없음.

- [X] T001 `specs/032-openstack-floating-ip/figma-screens/01~04` 4장을 `spec.md` 「Figma 화면 상태 인벤토리」·`contracts/ui-contract.md` §2~§4와 다시 대조해 목록 툴바 6요소("프로젝트에 IP 할당"·"액션" chevron·구분선·검색·엑셀·새로고침, 생성·편집·삭제 없음), 5컬럼 라벨·순서(배포영역·Pool·IP 주소·Fixed 주소·상태 Badge), 하단 탭 2개 라벨·순서(상세·행위 이력), 상세 4행 7항목 좌우 배치(배포영역·ID / IP 주소·상태 / Fixed IP·Pool / 설명 전폭), 이력 탭 툴바(검색 260·새로고침)·9컬럼, 상세 페이지 툴바("액션" 1개)·카드·탭 1개(행위 이력)를 확인하고 차이가 있으면 ui-contract.md를 수정한다. 611:26683의 프레임명 `컴퓨트_보안그룹_상세`는 내용 기준으로 유동 IP 상세임을 재확인한다(FIP-DIFF-009)
- [X] T002 [P] `node_modules/@innogrid/ui/dist/**/*.d.ts`에서 `BadgeProps.color`에 `important`·`neutral`, `ButtonProps`(`color: primary|secondary|tertiary`, `variant: iconNext`, `size: small`, `disabled`), `IconButtonProps.icon`에 `excel`·`refresh`, `SearchInputProps.onSearch`·`customSize`, `TableProps`(`rowSelection`·`setRowSelection`·`emptyMessage`·`useClientPagination`·`getRowId`·`totalCount`), `TabsProps`(`labels`·`components`)가 030·031 사용 형태 그대로 존재하는지 확인하고 `research.md` R-17 아래 "설치본 재확인" 줄을 갱신한다(헌장 I: MCP·설치본 미검증 API 사용 금지)
- [X] T003 [P] `src/pages/openstack/OpenstackSecurityGroupPage.tsx`·`OpenstackSecurityGroupDetailPage.tsx`·`src/features/openstack-security-group/components/{OpenstackSecurityGroupDetailPanel,SecurityGroupTabTable,SecurityGroupTabToolbar,SecurityGroupHistoryTab,OpenstackSecurityGroupToolbar,OpenstackSecurityGroupTable,OpenstackSecurityGroupUnavailable,TruncatedText}.tsx`·`components/tabs/useTabTableState.ts`·`model/{detailTabs,securityGroupSelection,securityGroupScreenModel}.ts`와 `src/features/openstack-image/components/ImageStatusBadge.tsx`·`model/imageDetailItems.ts`(renderStatus 주입)·`components/OpenstackImageToolbar.tsx`("액션" iconNext 비활성)를 읽어 복제할 관례(`setRowSelectionKeepingCurrent`, `pageResetKey`, `refreshKey`, `grid h-[520px]`/`h-[300px]`, 절대 배치 "상세 보기", 탭 콘텐츠 `key={id}`, `DETAIL_PAGE_TABS = filter(id !== 'detail')`, `HISTORY_COLUMN_LABELS` 9종, 탭 `key={refreshKey}`, `createElement` span)가 `plan.md` D-2~D-9·D-15와 일치하는지 확인하고 다르면 plan을 갱신한다. 028~031 파일은 수정하지 않는다
- [X] T004 [P] `src/shared/components/{KeyValueTable,ContentCard}.tsx`의 props(`items: {label, value: ReactNode}`·`fullWidthLastRow` / `title`)를 확인해 `data-model.md` §2(7항목·홀수 → `fullWidthLastRow` 사용, 값 셀 `truncate`)와 맞는지 검증하고, `src/shared/components/HistoryTable.tsx`가 8컬럼(CMP용)이라 Figma 9컬럼과 불일치함을 재확인한다(D-16)

---

## Phase 2: Foundational — 타입·fixture·repository·화면 모델·선택 규칙 (사용자 항목 ②, 모든 스토리 선행)

**Purpose**: 모든 화면이 공유하는 데이터 경계·포맷·Badge 색·화면 모델·선택 규칙. 이 phase 완료 전에는 어떤 스토리도 시작하지 않는다.

- [X] T005 [P] `src/features/openstack-floating-ip/types/openstackFloatingIp.ts` — data-model.md §1 그대로: `OsFloatingIpStatus = 'Active'|'Down'|'Error'`, `OsFloatingIp`(id·deploymentZone·pool·ipAddress·fixedIpAddress: string|null·status·description: string|null), `OsHistoryResult = '성공'|'실패'|'진행 중'`, `OsFloatingIpHistory`(id·targetId·user·clientIp·operation·content·result·description: string|null·createdAt·completedAt: string|null), `OsFloatingIpDetailTabId = 'detail'|'history'`. JSDoc에 "Active ⇔ fixedIpAddress non-null"(R-09) 명시. 028~031·CMP 타입을 import하지 않는다
- [X] T006 [P] `src/features/openstack-floating-ip/repository/openstackFloatingIpRepository.ts` — repository-contract.md 인터페이스 3메서드(`listFloatingIps`·`getFloatingIp(floatingIpId)`·`listHistories(floatingIpId)`), `readonly` 반환, 쓰기 메서드 없음(C-2: 할당·반납·연결·해제·설명 변경·내보내기 금지). JSDoc에 C-5(주입 1줄)·C-7(Neutron 매핑·Pool 이름 변환 책임)·C-8(이력은 실제 필터 결과) 명시
- [X] T007 `src/features/openstack-floating-ip/mocks/openstackFloatingIpFixtures.ts` — data-model.md §4 분포대로 상수 배열 2개를 `satisfies readonly T[]`로 정의. **유동 IP 27건**: ID `00000000-0000-4000-8003-0000000000NN`(01~27), `Openstack-A팜` 15·`Openstack-B팜` 12, pool `external`(A·B팜 각 다수)·`public` ≥ 5·`dmz-ext` ≥ 2, status `Active` ≥ 10·`Down` ≥ 12·`Error` ≥ 2, **Active 행 전부 `fixedIpAddress` = `10.x.y.z` / Down·Error 행 전부 null**, `ipAddress` = `203.0.113.NN`(A팜)·`198.51.100.NN`(B팜) 전부 상이(`"203.0.113"` ≥ 10건, `".250"` 정확히 1건), `description: null` ≥ 10건·60자 초과 설명 1건, 배포영역·Pool·상태가 섞인 정의 순서. **이력 약 12건**: ID `-8023-`, 유동 IP ≈ 8개에 1건×5·2건×2·3건×1(Active·Down 양쪽 포함), `user` = `fixture-user-01~03`, `clientIp` = `192.0.2.x`/`198.51.100.x`, `operation` ∈ {프로젝트에 IP 할당, IP 연결, IP 연결 해제, 설명 변경}, `content`는 "203.0.113.10 연결 (web-01)"처럼 현재 상태와 인과를 암시하지 않는 문구, `result` 3종 각 ≥ 1, `description` null ≥ 2, `completedAt` null ≥ 1(진행 중), 일시 `2026-05-DD HH:mm:ss` 고정. `EMPTY_HISTORIES` 공유 빈 배열 export. Figma IP(`192.168.110.221`·`.152`) 0건. `Math.random`·`Date.now` 금지, 명시 배열(R-07)
- [X] T008 `src/features/openstack-floating-ip/repository/fixtureOpenstackFloatingIpRepository.ts` — 모듈 로드 시 `Map<string, OsFloatingIp>`·`Map<string, readonly OsFloatingIpHistory[]>`(targetId로 그룹화) 각 1회 생성. `listFloatingIps()` 시드 동일 참조, `getFloatingIp(id)` Map 조회(미존재 `undefined`), `listHistories(id)`는 Map 값 또는 공유 `EMPTY_HISTORIES`(C-3). `export const fixtureOpenstackFloatingIpRepository: OpenstackFloatingIpRepository`
- [X] T009 [P] `src/features/openstack-floating-ip/model/openstackFloatingIpPresentation.ts` — `import type { BadgeProps } from '@innogrid/ui'`, `textOrDash(v)`, `statusBadgeColor(status): BadgeProps['color']`(`Active` → `'important'`, 그 외 `'neutral'`, D-8), 고정 문구(ui-contract §7: `SELECT_HINT_MESSAGE`="유동 IP를 선택하면 상세 정보가 표시됩니다.", `EMPTY_LIST_MESSAGE`="데이터가 존재하지 않습니다.", `EMPTY_SEARCH_MESSAGE`="검색 결과가 없습니다.", `EMPTY_HISTORY_MESSAGE`="행위 이력이 없습니다.", `FLOATING_IP_NOT_FOUND_MESSAGE`="존재하지 않는 유동 IP입니다.", `SEARCH_PLACEHOLDER`="검색어를 입력해주세요.", `DISABLED_TITLE_UNDEFINED`="후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다.")
- [X] T010 [P] `src/features/openstack-floating-ip/model/openstackFloatingIpSearch.ts` — `normalizeKeyword(k)`(trim·소문자), `matchesByFields(keyword, fields: readonly string[])`(빈 keyword true, 하나라도 `toLowerCase().includes`, "." 특별 처리 없음), `matchesFloatingIpSearch(floatingIp, keyword)` = `matchesByFields(keyword, [floatingIp.ipAddress])`(R-03 clarify). 이력 검색은 탭 컴포넌트가 `[row.user]`를 넘긴다(D-4)
- [X] T011 [P] `src/features/openstack-floating-ip/model/detailTabs.ts` — `OsFloatingIpDetailTab {id,label,figmaNode}`, `LIST_PANEL_TABS` 2개(상세 611:25251 · 행위 이력 611:25903), `DETAIL_PAGE_TABS = LIST_PANEL_TABS.filter(id !== 'detail')`(1개, Figma 611:26683), `FLOATING_IP_COLUMN_LABELS = ['배포영역','Pool','IP 주소','Fixed 주소','상태'] as const`, `HISTORY_COLUMN_LABELS` 9종(031 동일)
- [X] T012 [P] `src/features/openstack-floating-ip/model/floatingIpSelection.ts` — 순수 함수 `selectedIdOf`, `reconcileSelection(rowSelection, visibleIds)`, `keepCurrentIfEmpty`(031과 같은 규칙, import 없이 재작성, R-13). JSDoc에 "다섯 번째 복제 — shared 승격 후보(plan 남은 문제)" 명시
- [X] T013 `src/features/openstack-floating-ip/model/floatingIpDetailItems.ts` — `FLOATING_IP_DETAIL_LABELS = ['배포영역','ID','IP 주소','상태','Fixed IP','Pool','설명'] as const`, `RenderFloatingIpStatus = (status: OsFloatingIpStatus) => ReactNode`, `buildFloatingIpDetailItems(floatingIp, renderStatus): KeyValueItem[]` data-model.md §2 순서 7개(상태는 `renderStatus(status)`, Fixed IP·설명은 `textOrDash`, 설명 값은 `createElement('span', {title, className:'block truncate'})`). model 계층에 JSX·`.tsx` import 금지(030 선례·메모리 030 노트). Figma ID "-"는 자리표시자(FIP-DIFF-001)
- [X] T014 `src/features/openstack-floating-ip/model/floatingIpScreenModel.ts` — `OsFloatingIpScreenModel {floatingIp, detailItems, histories}`와 `selectFloatingIpScreenModel(repository, id, renderStatus): OsFloatingIpScreenModel | null`(data-model §7, R-15). `getFloatingIp` 미존재 → `null`. `histories = repository.listHistories(id)`. 하단 패널·상세 페이지의 유일한 입력 — **(a) 값 불일치 방지·(b) 잔존 방지의 단일 지점**
- [X] T015 [P] `tests/openstack-floating-ip/fixtureIntegrity.test.ts` — data-model §5 전부: 유동 IP ≥ 21건·ID 유일·`^00000000-0000-4000-8003-\d{12}$`, 이력 ID `-8023-` 형식·유일·두 집합 간 겹침 0, **`ipAddress` 전부 유일·IPv4 점 표기·`203.0.113.`/`198.51.100.` 접두어**, **`status === 'Active'` ⇔ `fixedIpAddress !== null`, non-null Fixed는 `10.` 접두어**, 모든 이력 `targetId`가 유동 IP에 존재, 분포(배포영역 ≥ 2, pool ≥ 2, 같은 pool·다른 배포영역 ≥ 1, status 3종 각 ≥ 1, description null ≥ 1, 이력 0건·≥ 1건 유동 IP 각 ≥ 1, result 3종 각 ≥ 1), 이력 `user` `fixture-user-` 접두어·`clientIp` `192.0.2.`/`198.51.100.` 접두어, **Figma IP `192.168.110.221`·`192.168.110.152` 0건**, `getFloatingIp(id) === listFloatingIps()` 요소 참조, `listHistories(id)` 같은 인자 같은 참조, `listHistories('not-exist')` 길이 0, 028~031 ID 세그먼트(`-8000-`·`-8001-`·`-8002-`)와 겹침 0, **(d) repository 객체에 `allocate`·`associate`·`disassociate`·`release`·`create`·`delete`·`update`·`add`·`remove`로 시작하는 키 0개**
- [X] T016 [P] `tests/openstack-floating-ip/openstackFloatingIpPresentation.test.ts` — `textOrDash(null)`·`('')` → "-", 값 원문; `statusBadgeColor('Active')` → `'important'`, `('Down')`·`('Error')` → `'neutral'`(clarify FIP-DIFF-004)
- [X] T017 [P] `tests/openstack-floating-ip/floatingIpScreenModel.test.ts` — **(a) 값 불일치 방지**: 27건 전수에 대해 `detailItems` 라벨 순서 === `FLOATING_IP_DETAIL_LABELS`, 길이 7, ID 값 === id, 배포영역 === deploymentZone, **IP 주소 값 === ipAddress(목록 셀과 동일 원문)**, Fixed IP 값 === `textOrDash(fixedIpAddress)`, Pool === pool, 상태 값은 주입한 `renderStatus`가 받은 인자 === status(스텁 렌더 함수로 호출 기록), 설명 span `title` === `textOrDash(description)`; 이력 전부 `targetId === floatingIp.id`; 이력 0건 유동 IP → `histories.length === 0`; 미존재 → `null`. **(b) 잔존 방지**: 이력이 있고 서로 다른 두 유동 IP A·B에 대해 A 조회 후 B 조회 시 B.histories의 어떤 id도 A.histories id 집합에 없고 B.floatingIp.id !== A.floatingIp.id, B.detailItems의 IP 주소 값 !== A의 IP 주소 값
- [X] T018 [P] `tests/openstack-floating-ip/floatingIpSelection.test.ts` — **(c) 잘못된 강조 방지**: `reconcileSelection({A:true}, set(B,C))` → `{}`; `reconcileSelection({A:true}, set(A,B))` → 동일 참조; `keepCurrentIfEmpty({A:true},{A:false})` → `{A:true}`; `selectedIdOf({})` → null; 페이지 전환 시나리오(visibleIds = 27건 전체, 선택이 3페이지 행이어도 유지); 검색으로 visibleIds 축소 시 `{}`
- [X] T019 [P] `tests/openstack-floating-ip/openstackFloatingIpSearch.test.ts` — 목록: 공백만 → 전체, `203.0.113` 앞부분 ≥ 10건, `.250` 1건, 대소문자 무시, Pool(`external`)·상태(`Active`·`down`)·Fixed(`10.0`)·배포영역(`Openstack-A팜`) 문자열은 0건(단, 그 문자열이 어떤 IP 주소에도 포함되지 않음을 전제); 이력(`[user]`): `fixture-user-01` 매칭, 작업명(`IP 연결`) 0건
- [X] T020 [P] `tests/openstack-floating-ip/platformSeparation.test.ts` — 031 `platformSeparation.test.ts`와 같은 소스 텍스트 방식: `openstackMenuTree.ts`에 `/openstack/network/floating-ips` 포함, `resolvePlatformId('/openstack/network/floating-ips/00000000-0000-4000-8003-000000000001')`==='openstack'; `src/features/openstack-floating-ip/**`·`src/pages/openstack/OpenstackFloatingIp*.tsx` 소스에 `openstack-virtual-server`·`openstack-flavor`·`openstack-image`·`openstack-security-group`·`virtual-server-group`·`virtual-assets`·`resource-explorer`·`shared/components/HistoryTable` import 문자열 없음(C-6, D-16). **(d)** 같은 소스에 `Toast`·`AlertDialog`·`Modal`·`DropdownMenu`·`useMutation`·`fetch(`·`axios`·"할당되었습니다"·"해제되었습니다"·"연결되었습니다"·"성공적으로"·"적용" 문자열 0건 단언

**Checkpoint**: `npm test` 통과(T015~T020 green). 이후 스토리 착수.

---

## Phase 3: User Story 1 — 유동 IP 목록 조회 (P1) 🎯 MVP (사용자 항목 ③)

**Goal**: `/openstack/network/floating-ips`가 미구현 안내 대신 5컬럼 목록(상태 Badge)·툴바·페이지네이션을 보여주고 검색·정렬·페이지 이동·새로고침이 fixture에서 동작한다.

**Independent Test**: quickstart V-01·V-02·V-17·V-19·V-20·V-21·V-26.

- [X] T021 [P] [US1] `src/features/openstack-floating-ip/components/FloatingIpStatusBadge.tsx` — `FloatingIpStatusBadge({ status })` → `<Badge color={statusBadgeColor(status)}>{status}</Badge>`, `export const renderFloatingIpStatus: RenderFloatingIpStatus = (status) => <FloatingIpStatusBadge status={status} />`(030 `ImageStatusBadge` 패턴; react-refresh 경고 시 030과 같이 별도 파일로 분리). 목록 셀·상세 항목 공용(D-8)
- [X] T022 [P] [US1] `src/features/openstack-floating-ip/components/TruncatedText.tsx` — `{ text: string }` → `<span title={text} className="block truncate">{text}</span>`(목록 셀 전용)
- [X] T023 [P] [US1] `src/features/openstack-floating-ip/components/OpenstackFloatingIpToolbar.tsx` — ui-contract §2.1: "프로젝트에 IP 할당"(`Button color="primary" disabled title`)·"액션"(`Button color="secondary" variant="iconNext" disabled title`, 펼침 항목 없음)·구분선(`div.h-7.w-px.bg-gray-75`)·`SearchInput`(value 로컬 state, `onSearch`, placeholder, `customSize={{width:240}}`)·우측 `IconButton icon="excel" disabled title tooltip="엑셀 내보내기"`·`IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh}`. props `{ onSearch, onRefresh }`. 생성·편집·삭제 없음. **(d)** 할당·액션에 onClick 없음. 030·031 툴바 구조 복제(import 금지)
- [X] T024 [P] [US1] `src/features/openstack-floating-ip/components/OpenstackFloatingIpTable.tsx` — props `{ floatingIps, searchApplied, pageResetKey, rowSelection, setRowSelection }`. `ColDef<OsFloatingIp>[]` 5개(ui-contract §2.2): deploymentZone·pool·ipAddress 원문, fixedIpAddress `accessorFn: textOrDash` + 셀 "-"/원문, status `accessorKey` + `cell: <FloatingIpStatusBadge status />` + `meta:{enableTooltip:false}`. `useTableSort`·`useTablePagination({pageIndex:0,pageSize:10})`, `pageResetKey` 변경 시 `pageIndex: 0` effect, `Table` props(`getRowId=row.id`, `rowSelection/setRowSelection`, `useClientPagination`, `totalCount={floatingIps.length}`, `emptyMessage = searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_LIST_MESSAGE`). `ColDef.size` 미지정. 체크박스 컬럼 없음
- [X] T025 [US1] `src/app/router.tsx` — `openstackPageElements`에 `'/openstack/network/floating-ips': <OpenstackFloatingIpPage />`, `openstackPageHandles`에 `{ breadcrumb: ['OPENSTACK','네트워크','유동 IP'], title: '유동 IP' }` 추가(주석: specs/032, Figma 611:24532). import 추가. CMP 맵·028~031 항목·`openstackMenuTree.ts`는 수정하지 않는다(D-1)
- [X] T026 [US1] `src/pages/openstack/OpenstackFloatingIpPage.tsx` — 031 페이지 골격: `const repository: OpenstackFloatingIpRepository = fixtureOpenstackFloatingIpRepository`(C-5 주입 1줄), `useTableSelection`, `searchKeyword`·`pageResetKey`·`refreshKey` state, `filtered = useMemo(floatingIps.filter(matchesFloatingIpSearch))`, `visibleIds = useMemo(Set)`, `reconcileSelection` effect, `setRowSelectionKeepingCurrent`, `handleSearch`(keyword·선택 `{}`·pageResetKey++), `handleRefresh`(keyword ''·선택 `{}`·pageResetKey++·refreshKey++). 루트 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`, 툴바 `key=toolbar-{refreshKey}`, `grid h-[520px] shrink-0` 안 Table `key=table-{refreshKey}`. 하단 영역은 이 단계에서 `SELECT_HINT_MESSAGE` 안내 div(`min-h-[120px]`)만(US2에서 패널 연결)
- [X] T027 [US1] `specs/002-layout-redesign/contracts/routes.md` — 리프 표 8행(유동 IP)을 "미구현 안내 자리표시"에서 "**구현 — specs/032**(`OpenstackFloatingIpPage`, handle `['OPENSTACK','네트워크','유동 IP']`/`유동 IP`). 상세 `/openstack/network/floating-ips/:floatingIpId` → `OpenstackFloatingIpDetailPage`, handle `[…,'상세']`/`유동 IP 상세`"로 갱신하고 하단 (기록) 문단에 032 갱신 사실을 한 줄 추가(FR-005, D-10)
- [X] T028 [US1] `npm run dev`로 V-01(LNB 네트워크 펼침·유동 IP 활성·breadcrumb·제목·미구현 안내 없음), V-02(툴바 6요소·5컬럼·Fixed "-"와 실값 행·Badge 3색 구분(Active 초록/Down·Error 회색)·10행·"전체 27"·"1 / 3"), V-17(검색 `203.0.113`/`198.51.100.1`/`.250`/`external`/`Active`/`10.0`/공백 — IP 주소만 매칭), V-19(Fixed 주소·상태·Pool 정렬 토글, 정렬 후 2페이지 유지), V-20(페이지 크기·번호·범위 보정), V-21(새로고침 전체 초기화), V-26(볼륨 리프 미구현 유지)을 확인하고 결과를 `quickstart.md` 「검증 기록」에 기록

**Checkpoint**: US1 단독 동작. 하단 영역은 안내만.

---

## Phase 4: User Story 2 — 행 선택과 하단 상세 탭 (P1) (사용자 항목 ④-1)

**Goal**: 행 클릭 시 하이라이트 + 하단 패널(탭 2개, 상세 활성)·"상세 보기" 버튼, 상세 탭 7항목이 선택 행과 일치(IP 주소·Fixed·Badge 동일), 다른 행 전환·재클릭·필터 이탈 처리.

**Independent Test**: quickstart V-03·V-04·V-05·V-10·V-12·V-18·V-23·V-31~V-33.

- [X] T029 [P] [US2] `src/features/openstack-floating-ip/components/FloatingIpDetailTab.tsx` — `{ items: KeyValueItem[] }` → `<div className="pt-2"><KeyValueTable items={items} fullWidthLastRow /></div>`(D-15: 7항목, 설명 행 전폭)
- [X] T030 [US2] `src/features/openstack-floating-ip/components/OpenstackFloatingIpDetailPanel.tsx` — props `{ model: OsFloatingIpScreenModel, onClickDetail(id) }`. `<div className="relative">` 안 `Tabs labels={LIST_PANEL_TABS.map(label)} components={[<FloatingIpDetailTab key={id} items={model.detailItems} />, <FloatingIpHistoryTab key={id} …/>]}` + 절대 배치 `Button color="tertiary"` "상세 보기". 이 단계에서는 이력 탭 자리에 임시로 `<div key={id} />`를 두고 US3에서 교체. JSDoc에 "재마운트 금지 — 활성 탭 유지, 탭 콘텐츠 key로 상태 초기화·이전 유동 IP 상세·이력 잔존 방지(R-01, D-2)" 명시
- [X] T031 [US2] `src/pages/openstack/OpenstackFloatingIpPage.tsx` — `selectedId = selectedIdOf(rowSelection)`, `model = useMemo(selectedId && visibleIds.has(selectedId) ? selectFloatingIpScreenModel(repository, selectedId, renderFloatingIpStatus) : null)`, `model === null ? 안내 : <OpenstackFloatingIpDetailPanel model onClickDetail={(id) => navigate(`${OPENSTACK_FLOATING_IP_PATH}/${id}`)} />`(패널에 key 없음). `OPENSTACK_FLOATING_IP_PATH = '/openstack/network/floating-ips'`는 T037의 Unavailable 컴포넌트가 단일 출처(031 선례)이므로 T037을 이 단계에서 먼저 만들어 import하거나, 임시 상수 후 T037에서 통일
- [X] T032 [US2] 브라우저 V-03(3번째 행 하이라이트, 탭 2개·상세 활성·주황 밑줄, "상세 보기", 4행 7항목·설명 전폭, 값 = 목록 행, ID `-8003-`), **(a) V-04·V-05**(Down 행: Fixed IP "-"·회색 Badge / Active 행: Fixed IP `10.x`·초록 Badge — 목록 셀의 IP 주소·Fixed 주소·Badge와 **문자 단위 동일**), **(b) V-10**(상세 탭 활성 상태에서 다른 행 클릭 → 7항목 전부 새 행 값, 이전 IP 주소·Badge 잔존 없음), V-12(재클릭 유지), V-18(선택 행 빠지는 검색 → 안내), V-23(A팜·B팜 `external` 번갈아 선택 → ID·배포영역·IP 다름), **(c) V-31~V-33**(정렬로 3페이지 이동 시 패널 유지·1페이지 하이라이트 없음·3페이지에서 표시 / 페이지 크기 50 유지 / 검색 Enter는 항상 해제)를 확인하고 기록

**Checkpoint**: US1+US2. 이력 탭은 빈 자리.

---

## Phase 5: User Story 3 — 행위 이력 탭 (P2) (사용자 항목 ④-2)

**Goal**: 행위 이력 탭에 선택 유동 IP를 대상 ID로 갖는 샘플 행만 9컬럼으로 표시, 탭 자체 검색·정렬·페이지네이션·새로고침(목록과 독립), 상세보기 셀 비활성, 0건 빈 문구, 다른 유동 IP 전환 시 새 대상 데이터·탭 상태 초기화.

**Independent Test**: quickstart V-06~V-09·V-11.

- [X] T033 [P] [US3] `src/features/openstack-floating-ip/components/tabs/useTabTableState.ts` — 031 훅 복제: `useTabTableState<T>(rows, pick: (row: T) => readonly string[])`, `filtered = useMemo(rows.filter(r => matchesByFields(keyword, pick(r))))`, `searchApplied`, `pageResetKey`, `refreshKey`, `onSearch`, `onRefresh`(keyword ''·pageResetKey++·refreshKey++). JSDoc: "탭 새로고침은 이 탭만 초기화하고 목록 선택은 건드리지 않는다(R-05). 유동 IP 전환 시 부모가 key로 재마운트(R-01)"
- [X] T034 [P] [US3] `src/features/openstack-floating-ip/components/FloatingIpTabToolbar.tsx` — props `{ leading?: ReactNode, onSearch, onRefresh }`(031 서명 유지, 이 feature는 leading 미사용). `flex items-center justify-between gap-3`; 좌측 `SearchInput`(260, placeholder); 우측 `IconButton icon="refresh" tooltip="새로고침"`
- [X] T035 [P] [US3] `src/features/openstack-floating-ip/components/FloatingIpTabTable.tsx` — 031 `SecurityGroupTabTable` 복제: `{ columns, rows, getRowId, emptyMessage, pageResetKey }`, `useTableSort`·`useTablePagination({0,10})`, pageResetKey effect, `<div className="grid h-[300px]"><Table … useClientPagination totalCount={rows.length} /></div>`
- [X] T036 [US3] `src/features/openstack-floating-ip/components/FloatingIpHistoryTab.tsx` — `{ histories: readonly OsFloatingIpHistory[] }`. `useTabTableState(histories, (row) => [row.user])`. `ColDef<OsFloatingIpHistory>[]` 9개(`HISTORY_COLUMN_LABELS` 순): user·clientIp·operation·content·result 원문, description·completedAt `textOrDash`, createdAt 원문, 상세보기 `enableSorting:false` + `meta:{enableTooltip:false}` + `cell: <Button size="small" color="tertiary" disabled title={DISABLED_TITLE_UNDEFINED} aria-label={`${operation} 상세보기`}>상세보기</Button>`. `<div key={state.refreshKey} className="flex flex-col gap-4 pt-2">` 안 `FloatingIpTabToolbar` + `FloatingIpTabTable emptyMessage={searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_HISTORY_MESSAGE}`. 체크박스 컬럼 없음(FIP-DIFF-006). **(d)** 할당·해제 완료 배너·토스트 없음
- [X] T037 [US3] `OpenstackFloatingIpDetailPanel.tsx`의 이력 탭 자리를 `<FloatingIpHistoryTab key={id} histories={model.histories} />`로 교체하고 임시 div 제거
- [X] T038 [US3] 브라우저 V-06(툴바 검색·새로고침만, 9컬럼, 상세보기 정렬 아이콘 없음·비활성, 이력 있는 유동 IP는 `fixture-user-*`·`192.0.2.*` 행만, 없는 유동 IP는 빈 문구·"전체 0", 할당·해제 배너 없음), V-07(사용자 검색만 매칭, 작업명 0건), V-08(이력 탭 정렬·검색 후 탭 새로고침 → 탭만 초기화, 목록 선택·활성 탭·목록 페이지 유지 — 목록과 상태 분리), **(b) V-09**(이력 탭 활성·검색어 입력 상태에서 다른 유동 IP 클릭 → 탭 유지·새 유동 IP 이력·검색어/정렬/페이지 초기화·이전 유동 IP 이력 잔존 0건 — 이전 유동 IP 고유 content 값으로 확인; 이력 있는 → 없는 유동 IP 전환도 확인), V-11(상세↔이력 전환 시 각 탭 상태 독립·상세 불변)을 확인하고 기록

**Checkpoint**: 하단 패널 완성.

---

## Phase 6: User Story 4 — 별도 유동 IP 상세 페이지 (P2) (사용자 항목 ⑤)

**Goal**: "상세 보기"·직접 URL·새로고침으로 `/openstack/network/floating-ips/{id}`에 진입해 "액션"(비활성)·상세 정보 카드(7항목)·행위 이력 탭 1개를 보고, 미존재 ID 안내·목록 복귀가 동작한다.

**Independent Test**: quickstart V-13~V-16·V-28~V-30.

- [X] T039 [P] [US4] `src/features/openstack-floating-ip/components/OpenstackFloatingIpUnavailable.tsx` — 031 `OpenstackSecurityGroupUnavailable` 복제: `export const OPENSTACK_FLOATING_IP_PATH = '/openstack/network/floating-ips'`(단일 출처, T031 통일), `<div role="status" …>` `FLOATING_IP_NOT_FOUND_MESSAGE` + `<Link to={OPENSTACK_FLOATING_IP_PATH}>목록으로 이동</Link>`. 빈 카드·빈 탭을 그리지 않는다
- [X] T040 [US4] `src/pages/openstack/OpenstackFloatingIpDetailPage.tsx` — 031 상세 페이지 골격: repository 주입 1줄, `const { floatingIpId = '' } = useParams()`, `model = useMemo(selectFloatingIpScreenModel(repository, floatingIpId, renderFloatingIpStatus))`, `null` → `<OpenstackFloatingIpUnavailable />`. 정상: 루트 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6` 안 `<div className="flex items-center gap-1.5"><Button color="secondary" variant="iconNext" disabled title>액션</Button></div>` → `<ContentCard title="상세 정보"><KeyValueTable items={model.detailItems} fullWidthLastRow /></ContentCard>` → `<Tabs labels={DETAIL_PAGE_TABS.map(label)} components={[<FloatingIpHistoryTab key={floatingIpId} histories={model.histories} />]} />`. "프로젝트에 IP 할당"·우측 아이콘·"상세 보기" 없음(FIP-DIFF-008). 페이지 안에 제목 텍스트 중복 렌더 없음
- [X] T041 [US4] `src/app/router.tsx` — 031 상세 라우트 바로 뒤, `openstack/*` 앞에 `{ path: 'openstack/network/floating-ips/:floatingIpId', element: <OpenstackFloatingIpDetailPage />, handle: { breadcrumb: ['OPENSTACK','네트워크','유동 IP','상세'], title: '유동 IP 상세' } satisfies AppRouteHandle }` 추가(주석: specs/032 R-02, FIP-DIFF-007)
- [X] T042 [US4] 브라우저 V-13(URL·breadcrumb 4단계·제목 "유동 IP 상세"·"액션" 1개 비활성·카드 7항목 = 목록(**(a)** IP 주소·Fixed·Badge 동일)·탭 1개 행위 이력·"상세 보기" 없음·LNB 활성), V-14(상세 페이지 이력 탭이 V-06~V-08과 동일 동작), V-15(뒤로 가기/LNB → 목록 초기 상태), V-16(`/not-exist` → `role=status` 안내 + 목록 링크, 빈 카드·탭 없음), V-28~V-30(pushState 직접 진입·새로고침·fixture 순서 변경 시 ID 매핑 — 030·031과 같이 스텁 세션 제약은 기록)를 확인하고 기록

**Checkpoint**: 두 화면 완성.

---

## Phase 7: User Story 5 — 화면 전환과 격리 (P3) (사용자 항목 ⑦-1)

**Goal**: 플랫폼 전환·메뉴 이동·직접 진입에서 레이아웃·활성 메뉴·breadcrumb·데이터가 올바르고 028~031·CMP가 불변이다.

**Independent Test**: quickstart V-24·V-25·V-27.

- [X] T043 [US5] 브라우저 V-24(보안 그룹 "전체 26"·가상서버 "전체 23"·사양 "전체 26"·이미지 "전체 27" 화면 동작·데이터 불변, 유동 IP 복귀 시 초기 상태), V-25(CMP 전환 → CMP 화면 불변·Openstack 메뉴 미노출), V-27(창 폭 1280에서 이력 9컬럼 가로 스크롤·레이아웃 유지 — 최대화 창 resize 무효 시 DevTools 디바이스 모드로 대체하고 기록)를 확인하고 기록
- [X] T044 [US5] `npm test`로 기존 `tests/navigation`·`tests/openstack-virtual-server`·`tests/openstack-flavor`·`tests/openstack-image`·`tests/openstack-security-group` 전부 통과를 확인하고, `git diff --stat`으로 변경 파일이 `src/app/router.tsx`·`specs/002-layout-redesign/contracts/routes.md`·신규 `openstack-floating-ip` 경로·`pages/openstack/OpenstackFloatingIp*`·`tests/openstack-floating-ip`·`specs/032-*`뿐임을 확인(SC-008, 헌장 V)

---

## Phase 8: Polish — 빈 상태·미할당·접근성·가짜 성공 금지·게이트·Figma 시각 비교 (사용자 항목 ⑥·⑦-2)

- [X] T045 [P] 빈 상태·미할당 전수 확인: 목록 0건 문구는 fixture에서 발생하지 않으므로 `OpenstackFloatingIpTable`에 `floatingIps=[]`·`searchApplied=false`를 임시 주입해 "데이터가 존재하지 않습니다." 렌더를 확인 후 원복; 검색 0건·이력 0건·미존재 ID·미할당(Down/Error → Fixed "-"·회색 Badge, 목록·상세 동일) 경로는 V-04·V-06·V-16·V-17에서 확인된 기록을 `quickstart.md`에 교차 참조
- [X] T046 [P] 접근성 점검: 비활성 버튼 전부(목록 할당·액션·엑셀, 이력 상세보기 ×2위치, 상세 페이지 액션) `disabled` + `title`, `IconButton` `tooltip`, 미존재 안내 `role="status"`, 상세보기 셀 `aria-label`, "상세 보기" 버튼 포커스 가능, 상태 Badge 텍스트가 색 없이도 읽힘(Active/Down/Error 문자열). 결과를 `quickstart.md` 「검증 기록」에 기록
- [X] T047 **(d) 가짜 IP 할당 성공 표시 금지 전수 확인**: V-22 — "프로젝트에 IP 할당"·"액션"(목록·상세)·엑셀·이력 상세보기를 클릭·호버·키보드 포커스해도 드롭다운 펼침·모달·토스트·목록 행 변화·상태/Fixed 주소 변화·"할당되었습니다"류 문구·네트워크 요청 0건(인증 validate 제외)임을 브라우저에서 확인하고, `rg`로 `src/features/openstack-floating-ip/**`·`src/pages/openstack/OpenstackFloatingIp*.tsx`에 `Toast`·`AlertDialog`·`Modal`·`DropdownMenu`·`useMutation`·`fetch(`·`axios`·"할당되었습니다"·"해제되었습니다"·"연결되었습니다"·"성공적으로"·"적용" 0건을 재확인(T020 단언과 교차). 결과를 기록
- [X] T048 품질 게이트: `npm run build`(tsc -b + vite build)·`npm run lint`·`npm test` 오류 0. 실패 시 수정 후 재실행. 결과(테스트 건수 포함)를 `quickstart.md` 「검증 기록」에 기록
- [X] T049 Figma 대조 체크(R-18): 1920 폭에서 `figma-screens/01~04` 4장과 구현 화면을 영역별로 대조 — 목록(툴바 6요소·5컬럼·Badge·페이징), 하단 상세(탭 2개·밑줄 색·"상세 보기" 위치·4행 7항목·설명 전폭·라벨 폭 160), 하단 이력(툴바·9컬럼·상세보기 정렬 없음·본문 높이), 별도 상세(제목·"액션" 1개·카드·탭 1개·이력 툴바·9컬럼). 의도된 차이(값·ID·목록과 **같은** IP 주소·Active/Error 행·Fixed 실값·할당/액션 비활성 색·이력 샘플 행·breadcrumb 4단계·"상세 보기" 없음) 외 불일치는 수정. 결과를 `quickstart.md`에 기록
- [X] T050 [P] `specs/032-openstack-floating-ip/quickstart.md` 「검증 기록」 섹션 완성(게이트·V-01~V-33 PASS/미실측·Figma 대조·접근성·설치본 제약) 및 `plan.md` 「남은 문제」에 구현 중 발견한 추가 항목 반영

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1(Setup)**: 즉시 시작. T002~T004 병렬.
- **Phase 2(Foundational)**: Phase 1 완료 후. T005·T006·T009·T010·T011·T012 병렬 → T007 → T008 → T013(T009 후) → T014 → 테스트 T015~T020 병렬. **모든 스토리 차단**.
- **Phase 3(US1)**: Phase 2 완료 후. T021·T022·T023·T024 병렬(T024는 T021 후) → T025·T026·T027 → T028.
- **Phase 4(US2)**: US1 완료 후(목록 페이지에 패널 연결). T029 → T030 → T031 → T032. T039(Unavailable, 경로 상수 단일 출처)는 T031 전에 먼저 만들어도 된다.
- **Phase 5(US3)**: US2 완료 후(패널 자리 교체). T033·T034·T035 병렬 → T036 → T037 → T038. 탭 공용부(T033~T035)는 US2와 병렬 착수 가능.
- **Phase 6(US4)**: US3 완료 후(이력 탭 컴포넌트 재사용). T039 → T040 → T041 → T042.
- **Phase 7(US5)**: US1~US4 완료 후.
- **Phase 8(Polish)**: 전부 완료 후. T045·T046·T050 병렬, T047 → T048 → T049.

### User Story Dependencies

- **US1**: Foundational만.
- **US2**: US1(목록 페이지 소유 선택 상태).
- **US3**: US2(패널 탭 자리) — 탭 공용부는 US2와 병렬 착수 가능.
- **US4**: US3(이력 탭 컴포넌트 재사용). Unavailable(T039)·라우트(T041)는 US2 이후 언제든 가능.
- **US5**: 전부.

### Parallel Opportunities

- Phase 2: 타입·인터페이스·포맷·검색·탭 모델·선택 규칙 6개 파일 동시 작성, 테스트 6개 동시 작성.
- Phase 3: Badge·TruncatedText·툴바·표 동시 작성.
- Phase 5: 탭 상태 훅·탭 툴바·탭 표 동시 작성(US2 진행 중에도 가능).
- Phase 8: 빈 상태·접근성·기록 문서 동시.

---

## Parallel Example: Phase 2

```bash
Task: "types/openstackFloatingIp.ts (T005)"
Task: "repository/openstackFloatingIpRepository.ts (T006)"
Task: "model/openstackFloatingIpPresentation.ts (T009)"
Task: "model/openstackFloatingIpSearch.ts (T010)"
Task: "model/detailTabs.ts (T011)"
Task: "model/floatingIpSelection.ts (T012)"
# 이후 T007 → T008 → T013 → T014, 그다음
Task: "tests/.../fixtureIntegrity.test.ts (T015)" … "platformSeparation.test.ts (T020)"
```

---

## Implementation Strategy

### MVP First (US1)

1. Phase 1·2 완료 → `npm test` green.
2. Phase 3 완료 → `/openstack/network/floating-ips` 목록(상태 Badge)·검색·정렬·페이지·새로고침 동작, 하단은 안내만.
3. V-01·V-02·V-17·V-19~V-21·V-26 확인 후 중단 가능.

### Incremental Delivery

1. US2 → 행 선택·상세 탭 7항목·"상세 보기"(미연결 라우트는 US4까지 `openstack/*` 미구현 안내로 떨어짐 — US4 전에는 버튼을 눌러도 안전). **(a)·(c) 회귀 검증의 핵심 지점**.
2. US3 → 이력 탭(목록과 독립 상태). **(b) 회귀 검증의 핵심 지점**.
3. US4 → 상세 페이지·직접 진입.
4. US5 + Polish → 회귀·게이트·**(d)** 가짜 성공 금지·Figma 대조.

### 회귀 검증 매핑 (사용자 요구)

| 회귀 | 단위 테스트 | 브라우저 |
|---|---|---|
| (a) 목록·상세 IP 값 불일치 | T017(27건 전수 detailItems IP 주소·Fixed·Pool·상태 인자 = floatingIp 필드), T015(Figma 상충 IP 0건·IP 유일) | T032 V-03·V-04·V-05·V-23, T042 V-13 |
| (b) 다른 행 선택 후 이전 이력 잔존 | T017(셀렉터 A→B 이력 id 교집합 0·IP 주소 상이) | T032 V-10, T038 V-09 |
| (c) 검색·페이지 전환 후 잘못된 행 강조 | T018(reconcileSelection 페이지 전환 유지·검색 축소 해제) | T032 V-18·V-31~V-33 |
| (d) 가짜 IP 할당 성공 표시 | T015(repository 쓰기 키 0개), T020(소스 텍스트 단언) | T047 V-22, T023·T036 onClick 없음 |

---

## Notes

- 028~031·CMP 파일은 읽기만 한다. 수정 대상은 `router.tsx`·002 routes.md·신규 파일뿐.
- 모든 비활성 버튼은 `onClick` 없이 `disabled` + `title`. "액션"은 펼침 항목을 두지 않는다. 할당·해제·성공 문구를 어디에도 쓰지 않는다.
- model 계층(`.ts`)에 JSX·`.tsx` import 금지 — Badge는 `renderFloatingIpStatus` 주입, span은 `createElement`.
- 목록 "Fixed 주소"·상세 "Fixed IP"는 라벨만 다르고 같은 필드·같은 `textOrDash`(clarify FIP-DIFF-003).
- 브라우저 검증은 포그라운드 탭, 계정 없이 검증 시 authStore 세션 주입 + `/api/*` 404 스텁(403 금지).
