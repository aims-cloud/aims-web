# Tasks: Openstack 네트워크 > 보안 그룹 UI

**Input**: Design documents from `/specs/031-openstack-security-group/`

**Prerequisites**: plan.md(D-1~D-15, 구현 순서 7단계), spec.md(US1~US6, FR-001~075, clarify 3건), research.md(R-01~R-18), data-model.md(§1~§8), contracts/(ui-contract §1~§11 · repository-contract C-1~C-8), quickstart.md(V-01~V-35, Figma 대조 체크 5영역), figma-screens/01~05

**Tests**: 저장소 러너는 `node --test "tests/**/*.test.ts"`(순수 함수만, React 렌더 불가). 사용자가 요구한 네 회귀 — (a) 다른 보안 그룹을 선택했는데 이전 그룹의 규칙이 남음, (b) 목록과 상세의 값 불일치, (c) 페이지 이동 후 잘못된 행 강조, (d) 규칙 생성·삭제를 가짜 성공으로 표시 — 는 순수 함수 단위 테스트(화면 모델 셀렉터·선택 정리 규칙·repository 쓰기 메서드 부재)와 quickstart 브라우저 검증(V-03·V-10·V-24·V-25·V-33~V-35)으로 나누어 포함한다.

**Organization**: 사용자가 지정한 7개 항목을 phase에 대응시켰다. ① Figma 인벤토리·innogrid 매핑 → Phase 1 / ② fixture·화면 모델 → Phase 2 / ③ 목록·검색·정렬·페이지네이션 → Phase 3(US1) / ④ 행 선택·하단 상세·규칙·이력 탭 → Phase 4(US2)·Phase 5(US3)·Phase 6(US4) / ⑤ 상세 경로·직접 진입 → Phase 7(US5) / ⑥ 빈 상태·잘못된 ID·접근성·작은 화면 → 각 phase 내 + Phase 9 / ⑦ 시각 비교·회귀 → Phase 8(US6) + Phase 9.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 다른 파일·미완료 의존 없음 → 병렬 가능
- **[Story]**: US1~US6(스토리 phase만)

---

## Phase 1: Setup — Figma 인벤토리·innogrid 매핑 확정 (사용자 항목 ①)

**Purpose**: specify·plan 단계 조사 결과를 구현 직전에 재확인하고 계약 문서에 고정한다. 코드 수정 없음.

- [X] T001 `specs/031-openstack-security-group/figma-screens/01~05` 5장을 `spec.md` 「Figma 화면 상태 인벤토리」·`contracts/ui-contract.md` §2~§5와 다시 대조해 목록 툴바 6요소(생성·삭제·구분선·검색·엑셀·새로고침, 편집·액션 없음), 3컬럼 라벨·순서, 하단 탭 3개 라벨·순서(상세·보안 그룹 규칙·행위 이력), 상세 2행 4항목 좌우 배치(배포영역·ID / 보안 그룹명·설명), 규칙 탭 툴바(생성·삭제·구분선·검색 260·새로고침, 엑셀 없음)·7컬럼 라벨·순서, 이력 탭 9컬럼, 상세 페이지 툴바(삭제 1개)·카드·탭 2개(규칙 활성)를 확인하고 차이가 있으면 ui-contract.md를 수정한다
- [X] T002 [P] `node_modules/@innogrid/ui/dist/*.d.ts`에서 `TableProps`(`rowSelection`·`setRowSelection`·`emptyMessage`·`useClientPagination`·`getRowId`·`totalCount`)·`TabsProps`(`labels`·`components`)·`IconButtonProps.icon`에 `excel`·`refresh`·`SearchInputProps.onSearch`·`customSize`·`ButtonProps`(`color: primary|secondary|tertiary`, `size: small`, `disabled`)가 029·030 사용 형태 그대로 존재하는지 확인하고 `research.md` R-16 아래에 "설치본 재확인 {날짜}" 한 줄을 기록한다(헌장 I: MCP·설치본 미검증 API 사용 금지). Badge는 이 feature에서 쓰지 않으므로 확인 대상이 아니다
- [X] T003 [P] `src/pages/openstack/OpenstackFlavorPage.tsx`·`OpenstackFlavorDetailPage.tsx`·`src/features/openstack-flavor/components/{OpenstackFlavorDetailPanel,OpenstackFlavorTabTable,OpenstackFlavorTabToolbar,FlavorHistoryTab}.tsx`·`components/tabs/useTabTableState.ts`·`model/{detailTabs,flavorSelection}.ts`와 `src/features/openstack-image/components/{OpenstackImageToolbar,OpenstackImageTable,OpenstackImageUnavailable}.tsx`를 읽어 복제할 관례(`setRowSelectionKeepingCurrent`, `pageResetKey`, `refreshKey`, `grid h-[520px]`/`h-[300px]`, 절대 배치 "상세 보기", 탭 콘텐츠 `key={id}`, `DETAIL_PAGE_TABS = filter(id !== 'detail')`, `HISTORY_COLUMN_LABELS` 9종, 탭 `key={refreshKey}`)가 `plan.md` D-2~D-9와 일치하는지 확인하고 다르면 plan을 갱신한다. 028~030 파일은 수정하지 않는다
- [X] T004 [P] `src/shared/components/{KeyValueTable,ContentCard}.tsx`의 props(`items: {label, value: ReactNode}`·`fullWidthLastRow` / `title`)를 확인해 `data-model.md` §2(4항목·짝수 → `fullWidthLastRow` 불필요, 값 셀 `truncate`)와 맞는지 검증하고, `src/shared/components/HistoryTable.tsx`가 8컬럼(CMP용)이라 Figma 9컬럼과 불일치함을 재확인한다(D-15)

---

## Phase 2: Foundational — 타입·fixture·repository·화면 모델·선택 규칙 (사용자 항목 ②, 모든 스토리 선행)

**Purpose**: 모든 화면이 공유하는 데이터 경계·포맷·규칙 표시 변환·화면 모델·선택 규칙. 이 phase 완료 전에는 어떤 스토리도 시작하지 않는다.

- [X] T005 [P] `src/features/openstack-security-group/types/openstackSecurityGroup.ts` — data-model.md §1 그대로: `OsSecurityGroup`(id·deploymentZone·name·description: string|null), `OsRuleDirection = 'ingress'|'egress'`, `OsRuleEtherType = 'IPv4'|'IPv6'`, `OsRuleIpProtocol = 'tcp'|'udp'|'icmp'`, `OsSecurityGroupRule`(id·securityGroupId·direction·etherType·ipProtocol: OsRuleIpProtocol|null·portRangeMin: number|null·portRangeMax: number|null·remoteIpPrefix: string|null·remoteSecurityGroupName: string|null), `OsSecurityGroupRuleView`(id·deploymentZone·direction·etherType·ipProtocol·portRange·remoteIpPrefix·remoteSecurityGroup — 모두 string), `OsHistoryResult = '성공'|'실패'|'진행 중'`, `OsSecurityGroupHistory`(id·targetId·user·clientIp·operation·content·result·description: string|null·createdAt·completedAt: string|null), `OsSecurityGroupDetailTabId = 'detail'|'rules'|'history'`. 028~030·CMP 타입을 import하지 않는다
- [X] T006 [P] `src/features/openstack-security-group/repository/openstackSecurityGroupRepository.ts` — repository-contract.md 인터페이스 4메서드(`listSecurityGroups`·`getSecurityGroup`·`listRules(securityGroupId)`·`listHistories(securityGroupId)`), `readonly` 반환, 쓰기 메서드 없음(C-2). JSDoc에 C-5(주입 1줄)·C-7(Neutron 매핑 책임)·C-8(이력은 실제 필터 결과) 명시
- [X] T007 `src/features/openstack-security-group/mocks/openstackSecurityGroupFixtures.ts` — data-model.md §4 분포대로 상수 배열 3개를 `satisfies readonly T[]`로 정의. **보안 그룹 26건**: ID `00000000-0000-4000-8002-0000000000NN`(01~26), `Openstack-A팜` 14·`Openstack-B팜` 12, `default`가 A팜(설명 "기본 보안 그룹")·B팜(설명 null)에 각 1건, 접두어 `web-`·`db-`·`k8s-`·`bastion-`·`monitoring-`로 `"web"` ≥ 3건, `description: null` ≥ 6건, 60자 초과 설명 1건·40자 초과 이름 1건. **규칙 약 45건**: ID `-8012-`, `web-frontend-a`(A팜)에 12건, 규칙 0건 보안 그룹 ≥ 5, ingress ≈ 30·egress ≈ 15, IPv6 ≥ 5, ipProtocol null ≥ 8·tcp 다수·udp ≥ 4·icmp ≥ 3, portRange null 쌍 ≥ 8·단일(22·80·443·3306·6443) ≥ 10·범위(30000-32767·8000-8999) ≥ 4, remoteIpPrefix만 ≥ 25(`0.0.0.0/0`·`::/0`·`10.0.0.0/8`·`192.168.10.0/24`)·remoteSecurityGroupName만 ≥ 8(fixture 보안 그룹명 참조)·둘 다 null ≥ 3, 둘 다 non-null 0건, min/max 한쪽만 null 0건. **이력 약 12건**: ID `-8022-`, 보안 그룹 ≈ 8개에 1건×5·2건×2·3건×1, `user` = `fixture-user-01~03`, `clientIp` = `192.0.2.x`/`198.51.100.x`, `operation` ∈ {보안 그룹 생성, 규칙 추가, 규칙 삭제, 설명 변경}, `result` 3종 각 ≥ 1, `description` null ≥ 2, `completedAt` null ≥ 1(진행 중), 일시는 `2026-05-DD HH:mm:ss` 고정 문자열. `EMPTY_RULES`·`EMPTY_HISTORIES` 공유 빈 배열 export. Figma 행(`Openstack-A팜`/`default`/null) 전 필드 일치 0건. `Math.random`·`Date.now` 금지, 생성 헬퍼 없이 명시 배열(R-07)
- [X] T008 `src/features/openstack-security-group/repository/fixtureOpenstackSecurityGroupRepository.ts` — 모듈 로드 시 `Map<string, OsSecurityGroup>`·`Map<string, readonly OsSecurityGroupRule[]>`(securityGroupId로 그룹화)·`Map<string, readonly OsSecurityGroupHistory[]>`(targetId로 그룹화) 각 1회 생성. `listSecurityGroups()` 시드 동일 참조, `getSecurityGroup(id)` Map 조회(미존재 `undefined`), `listRules(id)`·`listHistories(id)`는 Map 값 또는 공유 `EMPTY_*`(C-3). `export const fixtureOpenstackSecurityGroupRepository: OpenstackSecurityGroupRepository`
- [X] T009 [P] `src/features/openstack-security-group/model/openstackSecurityGroupPresentation.ts` — `textOrDash(v: string|null|undefined)`, `formatIpProtocol(p)`(null → "전체", 그 외 `toUpperCase()`), `formatPortRange(min, max)`(둘 다 null → "전체"; `min === max` → `${min}`; 그 외 `${min} - ${max}`), 고정 문구(ui-contract §8: `SELECT_HINT_MESSAGE`="보안 그룹을 선택하면 상세 정보가 표시됩니다.", `EMPTY_LIST_MESSAGE`="데이터가 존재하지 않습니다.", `EMPTY_SEARCH_MESSAGE`="검색 결과가 없습니다.", `EMPTY_RULES_MESSAGE`="보안 그룹 규칙이 없습니다.", `EMPTY_HISTORY_MESSAGE`="행위 이력이 없습니다.", `SECURITY_GROUP_NOT_FOUND_MESSAGE`="존재하지 않는 보안 그룹입니다.", `SEARCH_PLACEHOLDER`="검색어를 입력해주세요.", `DISABLED_TITLE_UNDEFINED`="후속 화면이 정의되지 않아 이 단계에서는 제공하지 않습니다.")
- [X] T010 [P] `src/features/openstack-security-group/model/openstackSecurityGroupSearch.ts` — `normalizeKeyword(k)`(trim·소문자), `matchesByFields(keyword, fields: readonly string[])`(빈 keyword true, 하나라도 `toLowerCase().includes`), `matchesSecurityGroupSearch(group, keyword)` = `matchesByFields(keyword, [group.name])`(R-03). 규칙·이력 검색은 탭 컴포넌트가 `matchesByFields`에 각자의 필드 배열을 넘긴다(D-4)
- [X] T011 [P] `src/features/openstack-security-group/model/securityGroupRuleView.ts` — `toRuleView(rule, group): OsSecurityGroupRuleView`(deploymentZone = group.deploymentZone, ipProtocol = `formatIpProtocol`, portRange = `formatPortRange`, remoteIpPrefix·remoteSecurityGroup = `textOrDash`), `ruleSearchFields(view): readonly string[]` = `[direction, etherType, ipProtocol, portRange, remoteIpPrefix, remoteSecurityGroup]`(배포영역 제외, R-04)
- [X] T012 [P] `src/features/openstack-security-group/model/detailTabs.ts` — `OsSecurityGroupDetailTab {id,label,figmaNode}`, `LIST_PANEL_TABS` 3개(상세 611:21873 · 보안 그룹 규칙 611:22384 · 행위 이력 611:23143), `DETAIL_PAGE_TABS = LIST_PANEL_TABS.filter(id !== 'detail')`, `RULE_COLUMN_LABELS = ['배포영역','Direction','Ether Type','IP Protocol','Port Range','Remote IP Prefix','Remote Security Group'] as const`, `HISTORY_COLUMN_LABELS` 9종(029 동일: 사용자·접속 IP·작업·내용·결과·설명·생성 일시·완료 일시·상세보기), `SECURITY_GROUP_COLUMN_LABELS = ['배포영역','보안 그룹명','설명'] as const`
- [X] T013 `src/features/openstack-security-group/model/securityGroupDetailItems.ts` — `buildSecurityGroupDetailItems(group): KeyValueItem[]` data-model.md §2 순서 4개(배포영역·ID·보안 그룹명·설명). 보안 그룹명·설명 값은 `<span title={text} className="block truncate">{text}</span>`(설명은 `textOrDash`). model 계층에 JSX를 두지 않기 위해(메모리 030 노트) span 생성은 `components/TruncatedText.tsx`로 분리하고 model은 그 컴포넌트를 import한다. `SECURITY_GROUP_DETAIL_LABELS` export
- [X] T014 `src/features/openstack-security-group/model/securityGroupScreenModel.ts` — `OsSecurityGroupScreenModel {group, detailItems, rules: readonly OsSecurityGroupRuleView[], histories}`와 `selectSecurityGroupScreenModel(repository, id): OsSecurityGroupScreenModel | null`(data-model §7, R-14). `getSecurityGroup` 미존재 → `null`. `rules = repository.listRules(id).map(r => toRuleView(r, group))`, `histories = repository.listHistories(id)`. 하단 패널·상세 페이지의 유일한 입력 — **(a) 잔존 방지·(b) 값 불일치 방지의 단일 지점**
- [X] T015 [P] `src/features/openstack-security-group/model/securityGroupSelection.ts` — 순수 함수 `reconcileSelection(rowSelection, visibleIds)`, `selectedIdOf`, `keepCurrentIfEmpty`(029·030과 같은 규칙, import 없이 재작성, R-12). JSDoc에 "shared 승격 후보(plan 남은 문제)" 명시
- [X] T016 [P] `tests/openstack-security-group/fixtureIntegrity.test.ts` — data-model §5 전부: 보안 그룹 ≥ 21건·ID 유일·`^00000000-0000-4000-8002-\d{12}$`, 규칙·이력 ID 형식(`-8012-`/`-8022-`)·유일·세 집합 간 겹침 0, 모든 규칙 `securityGroupId`·이력 `targetId`가 보안 그룹에 존재, 규칙 min/max 둘 다 null 또는 둘 다 숫자(min ≤ max), remote 둘 다 non-null 0건, `remoteSecurityGroupName`은 fixture 보안 그룹명, 분포(배포영역 ≥ 2, 같은 이름·다른 배포영역 ≥ 1, 설명 null ≥ 1, 규칙 0건 그룹 ≥ 1, 규칙 > 10건 그룹 ≥ 1, direction·etherType 각 2종, ipProtocol null·tcp·udp·icmp 각 ≥ 1, portRange 3형태 각 ≥ 1, remote 3형태 각 ≥ 1, 이력 0건·≥ 1건 그룹 각 ≥ 1, result 3종 각 ≥ 1), 이력 `user` `fixture-user-` 접두어·`clientIp` `192.0.2.`/`198.51.100.` 접두어, Figma 행 전 필드 일치 0건, `getSecurityGroup(id) === listSecurityGroups()` 요소 참조, `listRules(id)` 같은 인자 같은 참조, `listRules('not-exist')`·`listHistories('not-exist')`가 길이 0, 029·030 ID 세그먼트와 겹침 0, **(d) repository 객체에 `create`·`delete`·`remove`·`add`·`update`로 시작하는 키 0개**
- [X] T017 [P] `tests/openstack-security-group/securityGroupRuleView.test.ts` — `toRuleView`: ipProtocol null → "전체", `'tcp'` → "TCP"; portRange (null,null) → "전체", (22,22) → "22", (80,443) → "80 - 443"; remote null → "-", 값 있으면 원문; deploymentZone = group.deploymentZone(규칙 자체 필드 없음); `ruleSearchFields` 길이 6·배포영역 미포함; fixture 전수 변환 시 "전체"·"-"·단일·범위 각 ≥ 1건
- [X] T018 [P] `tests/openstack-security-group/securityGroupScreenModel.test.ts` — **(b) 값 불일치 방지**: 26건 전수에 대해 `detailItems` 라벨 순서 === `SECURITY_GROUP_DETAIL_LABELS`, ID 값 === id, 배포영역 === deploymentZone, 보안 그룹명·설명 span의 `title` === name / `textOrDash(description)`; 규칙 전부 `deploymentZone === group.deploymentZone`이고 원본 규칙의 `securityGroupId === group.id`; 이력 전부 `targetId === group.id`; 규칙 0건 그룹 → `rules.length === 0`, 이력 0건 그룹 → `histories.length === 0`; 미존재 → `null`. **(a) 잔존 방지**: 규칙·이력이 모두 있고 서로 다른 두 그룹 A·B에 대해 A 조회 후 B 조회 시 B.rules의 어떤 id도 A.rules id 집합에 없고 B.histories도 동일, B.group.id !== A.group.id
- [X] T019 [P] `tests/openstack-security-group/securityGroupSelection.test.ts` — **(c) 잘못된 강조 방지**: `reconcileSelection({A:true}, set(B,C))` → `{}`; `reconcileSelection({A:true}, set(A,B))` → 동일 참조; `keepCurrentIfEmpty({A:true},{A:false})` → `{A:true}`; `selectedIdOf({})` → null; 페이지 전환 시나리오(visibleIds = 26건 전체, 선택이 3페이지 행이어도 유지); 검색으로 visibleIds 축소 시 `{}`
- [X] T020 [P] `tests/openstack-security-group/openstackSecurityGroupSearch.test.ts` — 목록: 공백만 → 전체, 대소문자 무시(`DEFAULT` 2건), 배포영역(`Openstack-A팜`)·설명 문자열은 0건, `web` ≥ 3건; 규칙(`matchesByFields` + `ruleSearchFields`): `tcp` 매칭, `전체` 매칭, `-` 매칭, `0.0.0.0` 매칭, `Openstack-A팜` 0건, `INGRESS` 대소문자 무시; 이력(`[user]`): `fixture-user-01` 매칭, 작업명 0건
- [X] T021 [P] `tests/openstack-security-group/platformSeparation.test.ts` — 030 `platformSeparation.test.ts`와 같은 소스 텍스트 방식: `openstackMenuTree.ts`에 `/openstack/network/security-groups` 포함, `resolvePlatformId('/openstack/network/security-groups/00000000-0000-4000-8002-000000000001')`==='openstack'; `src/features/openstack-security-group/**`·`src/pages/openstack/OpenstackSecurityGroup*.tsx` 소스에 `openstack-virtual-server`·`openstack-flavor`·`openstack-image`·`virtual-server-group`·`virtual-assets`·`resource-explorer`·`shared/components/HistoryTable` import 문자열 없음(C-6, D-15)

**Checkpoint**: `npm test` 통과(T016~T021 green). 이후 스토리 착수.

---

## Phase 3: User Story 1 — 보안 그룹 목록 조회 (P1) 🎯 MVP (사용자 항목 ③)

**Goal**: `/openstack/network/security-groups`가 미구현 안내 대신 3컬럼 목록·툴바·페이지네이션을 보여주고 검색·정렬·페이지 이동·새로고침이 fixture에서 동작한다.

**Independent Test**: quickstart V-01·V-02·V-19·V-21·V-22·V-23·V-28.

- [X] T022 [US1] `src/app/router.tsx` — `openstackPageElements`에 `'/openstack/network/security-groups': <OpenstackSecurityGroupPage />`, `openstackPageHandles`에 `{ breadcrumb: ['OPENSTACK','네트워크','보안 그룹'], title: '보안 그룹' }` 추가(주석: specs/031, Figma 611:20882). import 추가. CMP 맵·028~030 항목·`openstackMenuTree.ts`는 수정하지 않는다(D-1)
- [X] T023 [P] [US1] `src/features/openstack-security-group/components/OpenstackSecurityGroupToolbar.tsx` — ui-contract §2.1: 생성(`Button color="primary" disabled title`)·삭제(`secondary disabled title`)·구분선(`div.h-7.w-px.bg-gray-75`)·`SearchInput`(value 로컬 state, `onSearch`, placeholder, `customSize={{width:240}}`)·우측 `IconButton icon="excel" disabled title tooltip="엑셀 내보내기"`·`IconButton icon="refresh" tooltip="새로고침" onClick={onRefresh}`. props `{ onSearch, onRefresh }`. 편집·액션 없음. 030 툴바 구조 복제(import 금지)
- [X] T024 [P] [US1] `src/features/openstack-security-group/components/OpenstackSecurityGroupTable.tsx` — props `{ groups, searchApplied, pageResetKey, rowSelection, setRowSelection }`. `ColDef<OsSecurityGroup>[]` 3개(ui-contract §2.2): deploymentZone 원문, name `TruncatedText`, description `accessorFn: textOrDash` + `TruncatedText`. `useTableSort`·`useTablePagination({pageIndex:0,pageSize:10})`, `pageResetKey` 변경 시 `pageIndex: 0` effect, `Table` props(`getRowId=row.id`, `rowSelection/setRowSelection`, `useClientPagination`, `totalCount={groups.length}`, `emptyMessage = searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_LIST_MESSAGE`). `ColDef.size` 미지정
- [X] T025 [US1] `src/pages/openstack/OpenstackSecurityGroupPage.tsx` — 029·030 페이지 골격: `const repository: OpenstackSecurityGroupRepository = fixtureOpenstackSecurityGroupRepository`(C-5 주입 1줄), `useTableSelection`, `searchKeyword`·`pageResetKey`·`refreshKey` state, `filtered = useMemo(groups.filter(matchesSecurityGroupSearch))`, `visibleIds = useMemo(Set)`, `reconcileSelection` effect, `setRowSelectionKeepingCurrent`, `handleSearch`(keyword·선택 `{}`·pageResetKey++), `handleRefresh`(keyword ''·선택 `{}`·pageResetKey++·refreshKey++). 루트 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6`, 툴바 `key=toolbar-{refreshKey}`, `grid h-[520px] shrink-0` 안 Table `key=table-{refreshKey}`. 하단 영역은 이 단계에서 `SELECT_HINT_MESSAGE` 안내 div(`min-h-[120px]`)만(US2에서 패널 연결)
- [X] T026 [US1] `specs/002-layout-redesign/contracts/routes.md` — 네트워크 그룹 행의 "없음 — 빈 그룹"을 "2 leaf"로, 리프 표에 보안 그룹(`/openstack/network/security-groups`, **구현 — specs/031**, `OpenstackSecurityGroupPage`, handle, 상세 `/openstack/network/security-groups/:securityGroupId` → `OpenstackSecurityGroupDetailPage`, handle `[…,'상세']`/`보안 그룹 상세`)·유동 IP(`/openstack/network/floating-ips`, 미구현 안내) 행을 추가하고, 하단 (기록) 문단의 "나머지 정합은 별도 작업" 중 네트워크 부분을 갱신한다(FR-005, D-10)
- [X] T027 [US1] `npm run dev`로 V-01(LNB 네트워크 펼침·보안 그룹 활성·breadcrumb·제목·미구현 안내 없음), V-02(툴바 6요소·3컬럼·"-" 행·10행·"전체 26"·"1 / 3"), V-19(검색 `web`/`DEFAULT`/`Openstack-A팜`/공백), V-21(설명·이름 정렬 토글, 정렬 후 2페이지 유지), V-22(페이지 크기·번호·범위 보정), V-23(새로고침 전체 초기화), V-28(유동 IP 리프 미구현 유지)을 확인하고 결과를 `quickstart.md` 「검증 기록」에 기록

**Checkpoint**: US1 단독 동작. 하단 영역은 안내만.

---

## Phase 4: User Story 2 — 행 선택과 하단 상세 탭 (P1) (사용자 항목 ④-1)

**Goal**: 행 클릭 시 하이라이트 + 하단 패널(탭 3개, 상세 활성)·"상세 보기" 버튼, 상세 탭 4항목이 선택 행과 일치, 다른 행 전환·재클릭·필터 이탈 처리.

**Independent Test**: quickstart V-03·V-14·V-20·V-25·V-33~V-35.

- [X] T028 [P] [US2] `src/features/openstack-security-group/components/TruncatedText.tsx` — `{ text: string }` → `<span title={text} className="block truncate">{text}</span>`. T013·T024가 사용(T013보다 먼저 완료되어야 하므로 Phase 2 착수 시 함께 만들어도 됨)
- [X] T029 [P] [US2] `src/features/openstack-security-group/components/SecurityGroupDetailTab.tsx` — `{ items: KeyValueItem[] }` → `<KeyValueTable items={items} />` 래퍼(`pt-2`)
- [X] T030 [US2] `src/features/openstack-security-group/components/OpenstackSecurityGroupDetailPanel.tsx` — props `{ model: OsSecurityGroupScreenModel, onClickDetail(id) }`. `<div className="relative">` 안 `Tabs labels={LIST_PANEL_TABS.map(label)} components={[<SecurityGroupDetailTab key={id} …/>, <SecurityGroupRulesTab key={id} …/>, <SecurityGroupHistoryTab key={id} …/>]}` + 절대 배치 `Button color="tertiary"` "상세 보기". 이 단계에서는 규칙·이력 탭 자리에 임시로 `<div key={id} />`를 두고 US3·US4에서 교체. JSDoc에 "재마운트 금지 — 활성 탭 유지, 탭 콘텐츠 key로 상태 초기화(R-01, D-2)" 명시
- [X] T031 [US2] `src/pages/openstack/OpenstackSecurityGroupPage.tsx` — `selectedId = selectedIdOf(rowSelection)`, `model = useMemo(selectedId && visibleIds.has(selectedId) ? selectSecurityGroupScreenModel(repository, selectedId) : null)`, `model === null ? 안내 : <OpenstackSecurityGroupDetailPanel model onClickDetail={(id) => navigate(`${OPENSTACK_SECURITY_GROUP_PATH}/${id}`)} />`(패널에 key 없음). `OPENSTACK_SECURITY_GROUP_PATH`는 T040의 Unavailable 컴포넌트에서 export하므로 이 단계에서는 `model/paths.ts`에 상수로 두고 T040이 재export하거나 동일 상수를 사용
- [X] T032 [US2] 브라우저 V-03(3번째 행 하이라이트, 탭 3개·상세 활성·주황 밑줄, "상세 보기", 4항목 값 = 목록 행, ID `-8002-`), V-14(재클릭 유지), V-20(선택 행 빠지는 검색 → 안내), V-25(A팜·B팜 `default` 번갈아 선택 → ID·배포영역 다름), **(c) V-33~V-35**(정렬로 3페이지 이동 시 패널 유지·1페이지 하이라이트 없음·3페이지에서 표시 / 페이지 크기 50 유지 / 검색 Enter는 항상 해제)를 확인하고 기록

**Checkpoint**: US1+US2. 규칙·이력 탭은 빈 자리.

---

## Phase 5: User Story 3 — 보안 그룹 규칙 탭 (P1) (사용자 항목 ④-2)

**Goal**: 규칙 탭에 선택 보안 그룹의 규칙만 7컬럼으로 표시, 탭 자체 검색·정렬·페이지네이션·새로고침, 생성·삭제 비활성, 다른 보안 그룹 전환 시 새 대상 데이터·탭 상태 초기화.

**Independent Test**: quickstart V-04~V-10.

- [X] T033 [P] [US3] `src/features/openstack-security-group/components/tabs/useTabTableState.ts` — 029 훅 복제 + 변경: `useTabTableState<T>(rows, pick: (row: T) => readonly string[])`, `filtered = useMemo(rows.filter(r => matchesByFields(keyword, pick(r))))`, `searchApplied`, `pageResetKey`, `refreshKey`, `onSearch`, `onRefresh`(keyword ''·pageResetKey++·refreshKey++). JSDoc: "탭 새로고침은 이 탭만 초기화하고 목록 선택은 건드리지 않는다(R-05)"
- [X] T034 [P] [US3] `src/features/openstack-security-group/components/SecurityGroupTabToolbar.tsx` — props `{ leading?: ReactNode, onSearch, onRefresh }`. `flex items-center justify-between gap-3`; 좌측 `flex items-center gap-3`에 `leading`(있으면 그 뒤 구분선 `div.h-7.w-px.bg-gray-75`) + `SearchInput`(260, placeholder); 우측 `IconButton icon="refresh" tooltip="새로고침"`. 규칙·이력 탭 공용(R-12)
- [X] T035 [P] [US3] `src/features/openstack-security-group/components/SecurityGroupTabTable.tsx` — 029 `OpenstackFlavorTabTable` 복제: `{ columns, rows, getRowId, emptyMessage, pageResetKey }`, `useTableSort`·`useTablePagination({0,10})`, pageResetKey effect, `<div className="grid h-[300px]"><Table … useClientPagination totalCount={rows.length} /></div>`
- [X] T036 [US3] `src/features/openstack-security-group/components/SecurityGroupRulesTab.tsx` — `{ rules: readonly OsSecurityGroupRuleView[] }`. `useTabTableState(rules, ruleSearchFields)`. `ColDef<OsSecurityGroupRuleView>[]` 7개(`RULE_COLUMN_LABELS` 순, 모두 `accessorKey` 문자열, enableSorting 기본). `<div key={state.refreshKey} className="flex flex-col gap-4 pt-2">` 안 `SecurityGroupTabToolbar leading={<><Button color="secondary" disabled title>생성</Button><Button color="secondary" disabled title>삭제</Button></>}` + `SecurityGroupTabTable emptyMessage={state.searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_RULES_MESSAGE}`. 체크박스 컬럼 없음(SG-DIFF-003). **(d)** 생성·삭제에 onClick 없음, 모달·토스트 import 없음
- [X] T037 [US3] `OpenstackSecurityGroupDetailPanel.tsx`의 규칙 탭 자리를 `<SecurityGroupRulesTab key={id} rules={model.rules} />`로 교체
- [X] T038 [US3] 브라우저 V-04(규칙 탭 툴바·7컬럼 "배포영역"·선택 그룹 규칙만·배포영역 = 그룹 배포영역·"전체 N"), V-05("전체"·"22"·"80 - 443"·Remote "-"/이름 행), V-06(`web-frontend-a` 12건·2페이지, 목록 페이지 불변), V-07(규칙 0건 그룹 → 빈 문구·"전체 0"), V-08(탭 검색 `tcp`/`0.0.0.0`/`Openstack-A팜` 0건/공백, 목록 선택·정렬·페이지 불변), V-09(탭 새로고침 → 탭만 초기화·선택·활성 탭 유지), **(a) V-10**(규칙 탭 활성·검색어 입력 상태에서 다른 그룹 클릭 → 탭 유지·새 그룹 규칙·검색어/정렬/페이지 초기화·이전 그룹 규칙 잔존 0건 — 이전 그룹 고유 Remote 값으로 확인), **(d) V-24 일부**(규칙 탭 생성·삭제 클릭·호버 → 변화 없음·title·성공 문구 0건)를 확인하고 기록

**Checkpoint**: US1~US3. 이력 탭은 빈 자리.

---

## Phase 6: User Story 4 — 행위 이력 탭 (P2) (사용자 항목 ④-3)

**Goal**: 행위 이력 탭에 선택 보안 그룹을 대상 ID로 갖는 샘플 행만 9컬럼으로 표시, 사용자 검색·새로고침, 상세보기 셀 비활성, 0건 빈 문구.

**Independent Test**: quickstart V-11·V-12·V-13.

- [X] T039 [US4] `src/features/openstack-security-group/components/SecurityGroupHistoryTab.tsx` — `{ histories: readonly OsSecurityGroupHistory[] }`. `useTabTableState(histories, (row) => [row.user])`. `ColDef<OsSecurityGroupHistory>[]` 9개(`HISTORY_COLUMN_LABELS` 순): user·clientIp·operation·content·result 원문, description·completedAt `textOrDash`, createdAt 원문, 상세보기 `enableSorting:false` + `meta:{enableTooltip:false}` + `cell: <Button size="small" color="tertiary" disabled title={DISABLED_TITLE_UNDEFINED} aria-label={`${operation} 상세보기`}>상세보기</Button>`. `SecurityGroupTabToolbar`(leading 없음) + `SecurityGroupTabTable emptyMessage={searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_HISTORY_MESSAGE}`
- [X] T040 [US4] `OpenstackSecurityGroupDetailPanel.tsx`의 이력 탭 자리를 `<SecurityGroupHistoryTab key={id} histories={model.histories} />`로 교체하고 임시 div 제거
- [X] T041 [US4] 브라우저 V-11(툴바 검색·새로고침만, 9컬럼, 상세보기 정렬 아이콘 없음·비활성, 이력 있는 그룹은 `fixture-user-*`·`192.0.2.*` 행만, 없는 그룹은 빈 문구·"전체 0"), V-12(사용자 검색만 매칭, 작업명 0건), V-13(상세↔규칙↔이력 전환 시 각 탭 상태 독립·상세 불변), **(a)** 이력 탭 활성 상태에서 이력 있는 그룹 → 이력 없는 그룹 전환 시 이전 행 잔존 0건을 확인하고 기록

**Checkpoint**: 하단 패널 완성.

---

## Phase 7: User Story 5 — 별도 보안 그룹 상세 페이지 (P2) (사용자 항목 ⑤)

**Goal**: "상세 보기"·직접 URL·새로고침으로 `/openstack/network/security-groups/{id}`에 진입해 삭제(비활성)·상세 정보 카드·규칙/이력 탭 2개를 보고, 미존재 ID 안내·목록 복귀가 동작한다.

**Independent Test**: quickstart V-15~V-18·V-30~V-32.

- [X] T042 [P] [US5] `src/features/openstack-security-group/components/OpenstackSecurityGroupUnavailable.tsx` — 030 `OpenstackImageUnavailable` 복제: `export const OPENSTACK_SECURITY_GROUP_PATH = '/openstack/network/security-groups'`(T031의 `model/paths.ts` 상수를 재export 또는 단일 출처로 통일), `<div role="status" …>` `SECURITY_GROUP_NOT_FOUND_MESSAGE` + `<Link to={OPENSTACK_SECURITY_GROUP_PATH}>목록으로 이동</Link>`
- [X] T043 [US5] `src/pages/openstack/OpenstackSecurityGroupDetailPage.tsx` — 029 상세 페이지 골격: repository 주입 1줄, `const { securityGroupId = '' } = useParams()`, `model = useMemo(selectSecurityGroupScreenModel(repository, securityGroupId))`, `null` → `<OpenstackSecurityGroupUnavailable />`. 정상: 루트 `flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6` 안 `<div className="flex items-center gap-1.5"><Button color="secondary" disabled title>삭제</Button></div>` → `<ContentCard title="상세 정보"><KeyValueTable items={model.detailItems} /></ContentCard>` → `<Tabs labels={DETAIL_PAGE_TABS.map(label)} components={[<SecurityGroupRulesTab key={securityGroupId} rules={model.rules} />, <SecurityGroupHistoryTab key={securityGroupId} histories={model.histories} />]} />`. 생성·우측 아이콘·"상세 보기" 없음(SG-DIFF-006). 페이지 안에 제목 텍스트 중복 렌더 없음
- [X] T044 [US5] `src/app/router.tsx` — 030 상세 라우트 바로 뒤, `openstack/*` 앞에 `{ path: 'openstack/network/security-groups/:securityGroupId', element: <OpenstackSecurityGroupDetailPage />, handle: { breadcrumb: ['OPENSTACK','네트워크','보안 그룹','상세'], title: '보안 그룹 상세' } satisfies AppRouteHandle }` 추가(주석: specs/031 R-02, SG-DIFF-005)
- [X] T045 [US5] 브라우저 V-15(URL·breadcrumb 4단계·제목·삭제 1개 비활성·카드 4항목 = 목록·탭 2개 규칙 활성·"상세 보기" 없음·LNB 활성), V-16(상세 페이지 규칙·이력 탭이 V-04~V-12와 동일 동작), V-17(뒤로 가기/LNB → 목록 초기 상태), V-18(`/not-exist` → 안내 + 목록 링크), V-30~V-32(pushState 직접 진입·새로고침·fixture 순서 변경 시 ID 매핑 — 030과 같이 스텁 세션 제약은 기록)를 확인하고 기록

**Checkpoint**: 두 화면 완성.

---

## Phase 8: User Story 6 — 화면 전환과 격리 (P3) (사용자 항목 ⑦-1)

**Goal**: 플랫폼 전환·메뉴 이동·직접 진입에서 레이아웃·활성 메뉴·breadcrumb·데이터가 올바르고 028~030·CMP가 불변이다.

**Independent Test**: quickstart V-26·V-27·V-29.

- [X] T046 [US6] 브라우저 V-26(가상서버 "전체 23"·사양 "전체 26"·이미지 "전체 27" 화면 동작·데이터 불변, 보안 그룹 복귀 시 초기 상태), V-27(CMP 전환 → CMP 화면 불변·Openstack 메뉴 미노출), V-29(창 폭 1280에서 규칙 7컬럼·이력 9컬럼 가로 스크롤·레이아웃 유지 — 최대화 창 resize 무효 시 DevTools 디바이스 모드로 대체하고 기록)를 확인하고 기록
- [X] T047 [US6] `npm test`로 기존 `tests/navigation`·`tests/openstack-virtual-server`·`tests/openstack-flavor`·`tests/openstack-image` 전부 통과를 확인하고, `git diff --stat`으로 변경 파일이 `src/app/router.tsx`·`specs/002-layout-redesign/contracts/routes.md`·신규 `openstack-security-group` 경로·`pages/openstack/OpenstackSecurityGroup*`·`tests/openstack-security-group`·`specs/031-*`뿐임을 확인(SC-008, 헌장 V)

---

## Phase 9: Polish — 빈 상태·접근성·게이트·Figma 시각 비교 (사용자 항목 ⑥·⑦-2)

- [X] T048 [P] 빈 상태 전수 확인: 목록 0건 문구는 fixture에서 발생하지 않으므로 `OpenstackSecurityGroupTable`에 `groups=[]`·`searchApplied=false`를 임시 주입해 "데이터가 존재하지 않습니다." 렌더를 확인 후 원복; 검색 0건·규칙 0건·이력 0건·미존재 ID 4경로는 V-07·V-11·V-18·V-19에서 확인된 기록을 `quickstart.md`에 교차 참조
- [X] T049 [P] 접근성 점검: 비활성 버튼 전부(목록 3·규칙 탭 2×2위치·이력 상세보기·상세 페이지 삭제) `disabled` + `title`, `IconButton` `tooltip`, 미존재 안내 `role="status"`, 상세보기 셀 `aria-label`, "상세 보기" 버튼 포커스 가능. 결과를 `quickstart.md` 「검증 기록」에 기록
- [X] T050 **(d) 가짜 성공 금지 전수 확인**: `src/features/openstack-security-group/**`·`src/pages/openstack/OpenstackSecurityGroup*.tsx`에서 `Toast`·`AlertDialog`·`Modal`·`DropdownMenu`·`useMutation`·`fetch`·`axios`·"성공"·"삭제되었습니다"·"생성되었습니다"·"적용" 문자열이 0건임을 `rg`로 확인하고 결과를 기록. 이 검사를 `tests/openstack-security-group/platformSeparation.test.ts`에 소스 텍스트 단언으로 추가
- [X] T051 품질 게이트: `npm run build`(tsc -b + vite build)·`npm run lint`·`npm test` 오류 0. 실패 시 수정 후 재실행. 결과(테스트 건수 포함)를 `quickstart.md` 「검증 기록」에 기록
- [X] T052 Figma 대조 체크(R-17): 1920 폭에서 `figma-screens/01~05` 5장과 구현 화면을 영역별로 대조 — 목록(툴바 6요소·3컬럼·페이징), 하단 상세(탭 3개·밑줄 색·"상세 보기" 위치·2행 4항목·라벨 폭 160), 하단 규칙(툴바·7컬럼·본문 높이·페이징), 하단 이력(툴바·9컬럼·상세보기 정렬 없음), 별도 상세(제목·삭제 1개·카드·탭 2개·규칙 툴바·7컬럼). 의도된 차이(값·ID·"배포영역" 표기·Remote "-"·생성 버튼 비활성 색·이력 샘플 행·breadcrumb 4단계·"상세 보기" 없음) 외 불일치는 수정. 결과를 `quickstart.md`에 기록
- [X] T053 [P] `specs/031-openstack-security-group/quickstart.md` 「검증 기록」 섹션 완성(게이트·V-01~V-35 PASS/미실측·Figma 대조·접근성·설치본 제약) 및 `plan.md` 「남은 문제」에 구현 중 발견한 추가 항목 반영

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1(Setup)**: 즉시 시작. T002~T004 병렬.
- **Phase 2(Foundational)**: Phase 1 완료 후. T005·T006·T009·T010·T012·T015 병렬 → T007 → T008 → T011(T009 후) → T028(TruncatedText, T013 선행) → T013 → T014 → 테스트 T016~T021 병렬. **모든 스토리 차단**.
- **Phase 3(US1)**: Phase 2 완료 후. T023·T024 병렬 → T022·T025·T026 → T027.
- **Phase 4(US2)**: US1 완료 후(목록 페이지에 패널 연결). T029 → T030 → T031 → T032.
- **Phase 5(US3)**: US2 완료 후(패널 자리 교체). T033·T034·T035 병렬 → T036 → T037 → T038.
- **Phase 6(US4)**: US3 완료 후(탭 공용부 재사용). T039 → T040 → T041.
- **Phase 7(US5)**: US3·US4 완료 후(같은 탭 컴포넌트 사용). T042 → T043 → T044 → T045.
- **Phase 8(US6)**: US1~US5 완료 후.
- **Phase 9(Polish)**: 전부 완료 후. T048·T049·T053 병렬, T050 → T051 → T052.

### User Story Dependencies

- **US1**: Foundational만.
- **US2**: US1(목록 페이지 소유 선택 상태).
- **US3**: US2(패널 탭 자리) — 탭 공용부(T033~T035)는 US2와 병렬 착수 가능.
- **US4**: US3(탭 공용부).
- **US5**: US3·US4(탭 컴포넌트 재사용). Unavailable(T042)·라우트(T044)는 US2 이후 언제든 가능.
- **US6**: 전부.

### Parallel Opportunities

- Phase 2: 타입·인터페이스·포맷·검색·탭 모델·선택 규칙 6개 파일 동시 작성, 테스트 6개 동시 작성.
- Phase 3: 툴바·표 동시 작성.
- Phase 5: 탭 상태 훅·탭 툴바·탭 표 동시 작성(US2 진행 중에도 가능).
- Phase 9: 빈 상태·접근성·기록 문서 동시.

---

## Parallel Example: Phase 2

```bash
Task: "types/openstackSecurityGroup.ts (T005)"
Task: "repository/openstackSecurityGroupRepository.ts (T006)"
Task: "model/openstackSecurityGroupPresentation.ts (T009)"
Task: "model/openstackSecurityGroupSearch.ts (T010)"
Task: "model/detailTabs.ts (T012)"
Task: "model/securityGroupSelection.ts (T015)"
# 이후 T007 → T008 → T011 → T028 → T013 → T014, 그다음
Task: "tests/.../fixtureIntegrity.test.ts (T016)" … "platformSeparation.test.ts (T021)"
```

---

## Implementation Strategy

### MVP First (US1)

1. Phase 1·2 완료 → `npm test` green.
2. Phase 3 완료 → `/openstack/network/security-groups` 목록·검색·정렬·페이지·새로고침 동작, 하단은 안내만.
3. V-01·V-02·V-19·V-21~V-23·V-28 확인 후 중단 가능.

### Incremental Delivery

1. US2 → 행 선택·상세 탭·"상세 보기"(미연결 라우트는 US5까지 404 폴백이 아니라 `openstack/*` 미구현 안내로 떨어짐 — US5 전에는 버튼을 눌러도 안전).
2. US3 → 규칙 탭(두 번째 데이터 표). **(a)·(d) 회귀 검증의 핵심 지점**.
3. US4 → 이력 탭.
4. US5 → 상세 페이지·직접 진입.
5. US6 + Polish → 회귀·게이트·Figma 대조.

### 회귀 검증 매핑 (사용자 요구)

| 회귀 | 단위 테스트 | 브라우저 |
|---|---|---|
| (a) 다른 보안 그룹 선택 시 이전 그룹 규칙 잔존 | T018(셀렉터 A→B 규칙·이력 id 교집합 0) | T038 V-10, T041 |
| (b) 목록·상세 값 불일치 | T018(26건 전수 detailItems = group 필드, 규칙 배포영역 = 그룹) | T032 V-03·V-25, T045 V-15 |
| (c) 페이지 이동 후 잘못된 행 강조 | T019(reconcileSelection 페이지 전환·검색 축소) | T032 V-33~V-35 |
| (d) 규칙 생성·삭제 가짜 성공 | T016(repository 쓰기 키 0개), T050(소스 텍스트 단언) | T038·T049 V-24 |

---

## Notes

- 028~030·CMP 파일은 읽기만 한다. 수정 대상은 `router.tsx`·002 routes.md·신규 파일뿐.
- 모든 비활성 버튼은 `onClick` 없이 `disabled` + `title`. 성공·적용 문구를 어디에도 쓰지 않는다.
- model 계층(`.ts`)에 JSX 금지 — span 렌더는 `components/TruncatedText.tsx`.
- 브라우저 검증은 포그라운드 탭, 계정 없이 검증 시 authStore 세션 주입 + `/api/*` 404 스텁(403 금지).
