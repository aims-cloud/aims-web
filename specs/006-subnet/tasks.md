# Tasks: 서브넷 관리 UI

> Phase 1(T001~T030, 2026-09-01 완료)과 Phase 2 API 연동(T031~T068, 2026-09-09 추가)을 한 파일에 둔다. Phase 1 항목은 수정하지 않는다.

**Input**: Design documents from `/specs/006-subnet/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 테스트 러너 미도입 — 자동 테스트 태스크 없음. 검증은 quickstart.md 수동 시나리오(A/B)와 정적 게이트(`npm run lint` / `npm run build`).

**Organization**: spec.md의 US1~US6 기준. Phase 2(Foundational)는 005 서브넷 코드의 이관을 포함하므로 완료 시 구역 기능 회귀 확인이 필수다.

**공통 규칙** (모든 구현 태스크):
- innogrid-ui만 사용, 미문서화 export 금지(constitution I). 직접 구현 허용은 research R-06 목록 한정
- Figma 임시 asset URL 잔존 금지(R-08) — openstack.png는 로컬 import만
- 생성·수정·삭제 확정 시 데이터 불변, 성공 메시지·setTimeout 금지(Q1, FR-019/028)
- CIDR/IP 형식·중복·범위 검증 코드 작성 금지 — 필수 입력 여부만(FR-017)
- Table `cell` 콜백 파라미터 타입 `{ row: TableRow<T> }` 명시
- `features/subnet`에서 `features/network-zone` import 금지(R-02) — 구역 옵션은 페이지가 주입

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

**Purpose**: feature 골격 + 만료성 asset 확보

- [X] T001 `src/features/subnet/{assets,components,model,types}` 디렉터리 생성 (plan.md Project Structure — hooks/·api/는 만들지 않음)
- [X] T002 OpenStack 아이콘 asset 확보 — Figma `get_design_context`(노드 `1:52998`)로 새 asset URL을 받아 `src/features/subnet/assets/openstack.png`로 다운로드-커밋 (R-08; 기존 URL은 만료 가능하므로 반드시 재호출)

---

## Phase 2: Foundational (Blocking Prerequisites) — 이관 포함

**Purpose**: 공용 컴포넌트 shared 승격 + 서브넷 도메인 이관(R-01/R-07). 이 단계 완료 전 스토리 착수 불가, 완료 시 구역 기능 회귀 확인 필수

- [X] T003 KeyValueTable·ContentCard·EmptyTabContent를 `src/features/network-zone/components/` → `src/shared/components/`로 이동(코드 무변경) 후 `NetworkZoneBottomPanel.tsx`·`NetworkZoneDetailPage.tsx`의 import 경로 수정 (R-07)
- [X] T004 `src/features/subnet/types/subnet.ts` 생성 — `SubnetViewModel`(기존 필드 + `zoneName`·`creator`·`updater` 추가), `IpAddressViewModel`, `SubnetFormValue`, `SubnetSearchColumn`, `IpAddressSearchColumn` (data-model.md 그대로, API 계약 아님 주석 1줄)
- [X] T005 `src/features/subnet/model/fixtures.ts` 생성 — `SUBNET_FIXTURES` 12건(기존 5건 승계+zoneName·creator·updater 보강+7건 추가; zoneId/zoneName은 `NETWORK_ZONE_FIXTURES` 실제 구역과 일치, 최소 3개 구역 분산, gateway·description null 각 1건+, 이용률 0/5/50/98/100% 유지, CIDR·설명 구분 검색어) + `IP_ADDRESS_FIXTURES` 8건(subnet-01에 6건, 타 서브넷 2건, IP 0건 서브넷 존재, status 전부 'allocated', resourceType openstack/null 혼재) — data-model.md Mock Fixture 규칙
- [X] T006 [P] `src/features/subnet/model/subnetSearch.ts` 생성 — 기존 `network-zone/model/subnetSearch.ts` 이관 + `matchesIpAddressSearch`(ip/description 대상) 추가
- [X] T007 `src/features/subnet/components/SubnetTable.tsx` 이관 — 기존 `network-zone/components/SubnetTable.tsx`를 옮기고 import를 subnet 내부 경로로 교체. props `searchApplied: boolean`(empty 문구 분기 — 기존 searchKeyword 방식을 구역 필터까지 포괄하도록 개선), 컬럼·IP 이용 셀은 유지 (showZoneColumn 확장은 T011에서)
- [X] T008 [P] `src/features/subnet/components/SubnetTabToolbar.tsx` 생성 — 기존 `network-zone/components/SubnetToolbar.tsx`를 이관·개명(구역 상세 서브넷 탭 전용, 코드 동일)
- [X] T009 network-zone 정리 — `NetworkZoneDetailPage.tsx`의 서브넷 탭 import를 `features/subnet`(SubnetTable·SubnetTabToolbar·fixtures·subnetSearch)으로 교체하고 **SubnetTable의 변경된 props(`searchApplied: boolean`)에 맞춰 호출부 수정**(analyze I1), `features/network-zone/model/fixtures.ts`에서 SUBNET_FIXTURES 제거, `types/networkZone.ts`에서 Subnet 관련 타입 제거, 이관 원본 3파일(`SubnetTable.tsx`·`SubnetToolbar.tsx`·`subnetSearch.ts`) 삭제
- [X] T010 **[회귀 체크포인트]** `npm run build` 통과 + `/network/zone/zone-01` 상세의 서브넷 탭 동작 확인(quickstart B7-1: 7컬럼·검색·빈 상태·IP 이용 셀)

**Checkpoint**: 이관 완료·구역 회귀 무결 — 스토리 착수 가능

---

## Phase 3: User Story 1 - 서브넷 목록 확인 (Priority: P1) 🎯 MVP

**Goal**: 메뉴 진입 → 8컬럼 테이블(정렬·페이징·IP 이용률·구역 링크 셀)

**Independent Test**: quickstart B1 — 목록 12건·페이징·구역 링크 이동

- [X] T011 [US1] `src/features/subnet/components/SubnetTable.tsx` 확장 — `showZoneColumn?: boolean` prop 추가(R-03): true면 cidr 다음에 zoneName 컬럼(정렬 가능) 삽입, 셀은 `<span data-skip-row-click>`(TBL-SYS-GUARD) 안에 `text-status-positive` 버튼으로 렌더해 `onClickZone(zoneId)` 호출 — 행 선택 미유발(FR-005, R-10b: 미차단 시 stopPropagation 보강)
- [X] T012 [US1] `src/pages/SubnetPage.tsx` 생성 — `SUBNET_FIXTURES`를 SubnetTable(`showZoneColumn`)에 전달, `onClickZone` → `navigate('/network/zone/'+zoneId)`, 레이아웃 `flex h-full flex-col gap-4 px-6 pb-6` + 테이블 래퍼 `grid min-h-0 flex-1` (005 NetworkZonePage 패턴)
- [X] T013 [US1] `src/app/router.tsx` 수정 — `pageElements['/network/subnet'] = <SubnetPage/>`, `pageHandles['/network/subnet'] = { breadcrumb:['CMP','네트워크','서브넷'], title:'서브넷' }` (menuTree 리프 기존재 — 수정 없음, R-09)

**Checkpoint**: quickstart B1 + A1/A3 통과 → MVP 데모 가능

---

## Phase 4: User Story 2 - 네트워크 구역 필터와 검색 (Priority: P2)

**Goal**: 구역 필터(240px label Select) + 컬럼 한정 검색 + 새로고침

**Independent Test**: quickstart B2 — 구역 1회 선택으로 좁힘, AND 검색, 초기화

- [X] T014 [US2] `src/features/subnet/components/SubnetToolbar.tsx` 생성 — 생성(primary)/편집·삭제(secondary, `selectedSubnet` null이면 disabled) + 구분선 + **구역 필터 Select(`label="네트워크 구역"`, `customSize={{width:240}}`, `zoneOptions` prop + '전체' 옵션, 기본값 '전체' 선택 상태 — placeholder 아님)** + 구분선 + 검색 컬럼 Select(140px, 옵션 서브넷 (CIDR)/설명) + SearchInput(260px) + 우측 refresh IconButton. 클릭 핸들러는 props 위임 (Figma `1:45465`)
- [X] T015 [US2] `src/pages/SubnetPage.tsx` 수정 — `zoneFilter`/`searchColumn`/`searchKeyword`/`toolbarKey` 상태, `filteredSubnets` = zoneFilter AND `matchesSubnetSearch` 사전 필터링(R-04), `searchApplied` = 필터 또는 검색어 존재, `zoneOptions`는 `NETWORK_ZONE_FIXTURES`에서 페이지가 생성·주입(R-02), 새로고침 = 전부 초기화+툴바 재마운트

**Checkpoint**: quickstart B2 + A2 통과

---

## Phase 5: User Story 3 - 행 선택과 하단 패널 (Priority: P2)

**Goal**: 단일 선택 + 하단 탭 패널(상세 10필드) + 상세 보기

**Independent Test**: quickstart B3

- [X] T016 [P] [US3] `src/features/subnet/components/SubnetBottomPanel.tsx` 생성 — Tabs(`['상세','IP 주소','행위 이력']`, 상세=shared KeyValueTable 10필드: CIDR/네트워크 구역/IP 주소 범위/IP 주소 이용(라벨+Progress ReactNode — 005 셀 구성 재사용)/기본 게이트웨이/설명/생성자/생성 일시/수정자/수정 일시, 나머지=EmptyTabContent), "상세 보기" tertiary Button 래퍼 absolute 우상단(005 패턴), `onClickDetail(subnet)` (Figma `1:52784`)
- [X] T017 [US3] `src/pages/SubnetPage.tsx` 수정 — `useTableSelection` 단일 선택 연결, `selectedSubnet` 파생 + 필터·검색 변경 핸들러에서 결과 미포함 시 선택 해제(US3-5), 하단 패널 조건부 렌더, 툴바 `selectedSubnet` 연결, 상세 보기 → `/network/subnet/${subnet.id}` (라우트는 US5 T021 — 등록 전 404 허용을 체크포인트에 명시)

**Checkpoint**: quickstart B3(4번 상세 이동은 US5 후 재확인) + A4/A5 통과

---

## Phase 6: User Story 4 - 서브넷 생성 (Priority: P2)

**Goal**: 생성 모달 — 필수 3항목(구역 Select·CIDR·게이트웨이) + 안내문, 형식 검증 없음

**Independent Test**: quickstart B4

- [X] T018 [US4] `src/features/subnet/components/SubnetFormModal.tsx` 생성 — Modal(`size={{width:480}}`, title mode별 "서브넷 생성"/"서브넷 편집", `action`→`onClose()`만, buttonTitle "생성"/"확인", `buttonDisabled = zoneId==null || cidr.trim()==='' || gateway.trim()===''`, subButton 취소) + 필드 4종: 네트워크 구역 FieldLabel(required)+Select(`zoneOptions` prop, placeholder "선택해주세요."), 서브넷 (CIDR) FieldLabel(required)+Input(placeholder "192.168.0.0/24", **`description`="서브넷의 주소 범위를 지정하는 CIDR을 입력합니다."**), 기본 게이트웨이 FieldLabel(required)+Input(`description`="서브넷 내 트래픽이 외부와 통신할 때 사용할 기본 게이트웨이를 입력합니다."), 설명 FieldLabel+Textarea. FieldLabel은 005 FormModal 방식(텍스트 `*` red). `mode`/`initialValue?` props로 edit 대비(연결은 US6) — **형식 검증 코드 금지**(FR-017)
- [X] T019 [US4] `src/pages/SubnetPage.tsx` 수정 — `formModal` 상태 추가, 생성 버튼 → create 오픈(조건부 마운트로 재오픈 초기화), `zoneOptions` 주입

**Checkpoint**: quickstart B4 + A6 통과

---

## Phase 7: User Story 5 - 상세 화면과 IP 주소 (Priority: P3)

**Goal**: 상세 라우트 + 10필드 카드 + IP 주소 탭(다중 선택·상태 Badge·자원 아이콘)

**Independent Test**: quickstart B6

- [X] T020 [P] [US5] `src/features/subnet/components/IpAddressTable.tsx` 생성 — Table `useMultiSelect` + select 컬럼 `{id:'select', size:45, header: HeaderCheckbox, cell: CellCheckbox, meta:{enableTooltip:false}}`(MCP 다중 선택 예제 그대로) + 데이터 컬럼: IP 주소/상태/MAC 주소/자원 종류/할당된 자원/별칭/연결된 포트 그룹/설명/생성 일시/수정 일시(정렬 가능, null→"-"). 상태 셀 = `<Badge color={...}>할당됨</Badge>`(**R-10a: 렌더 대조로 초록 계열 color 판별 후 확정, 판정 결과를 research.md에 1줄 추기**) + `meta:{enableTooltip:false}`, 자원 종류 셀 = `<img src={openstackPng} className="size-4">`+텍스트, 할당된 자원 셀 = `text-status-positive` 텍스트(클릭 이동 없음 — Q3, button 아닌 span). `useClientPagination`·`searchApplied` empty 분기 (Figma `1:52989`/`1:52998`)
- [X] T021 [P] [US5] `src/features/subnet/components/IpAddressToolbar.tsx` 생성 — 생성(secondary 활성·표시 전용, 005 SubnetTabToolbar 방식)/편집·삭제(secondary, `selectedCount === 0`이면 disabled — US5-6, 활성이어도 클릭 동작 없음) + 구분선 + 검색 컬럼 Select(IP 주소/설명) + SearchInput + 우측 IconButton excel(표시 전용)·refresh(onClickRefresh) (Figma `1:48645`)
- [X] T022 [US5] `src/pages/SubnetDetailPage.tsx` 생성 — `useParams().subnetId` fixture 조회(미존재 → 안내+`/network/subnet` Link — FR-026), 편집/삭제 Button 행 + shared ContentCard("상세 정보", KeyValueTable 10필드) + Tabs(`['IP 주소','행위 이력']`, IP 주소 탭=IpAddressToolbar+IpAddressTable(`filteredIps`=subnetId AND matchesIpAddressSearch, 다중 rowSelection, 고정 높이 `h-[400px]` 래퍼 — 005 검증 제약)+검색 상태, 행위 이력=EmptyTabContent). 편집/삭제 핸들러 연결은 US6 T024
- [X] T023 [US5] `src/app/router.tsx` 수정 — children에 `{ path:'network/subnet/:subnetId', element:<SubnetDetailPage/>, handle:{ breadcrumb:['CMP','네트워크','서브넷','상세'], title:'서브넷 상세' } }` 1건 추가 (R-09)

**Checkpoint**: quickstart B6(1~5) + A7/A8/A9 통과, B3-4(상세 이동)·B6-6(LNB 활성) 재확인

---

## Phase 8: User Story 6 - 수정·삭제 확인 UI (Priority: P3)

**Goal**: 수정 모달(프리필) + 삭제 확인 대화상자 — 닫힘까지만

**Independent Test**: quickstart B5

- [X] T024 [P] [US6] `src/features/subnet/components/SubnetDeleteDialog.tsx` 생성 — AlertDialog 직접 렌더(005 패턴): `isOpen={target!=null}`, type="error", title "서브넷 삭제", children에 `target.cidr` 포함 확인 문구, confirmButtonText "삭제"/cancelButtonText "취소", 확인·취소 모두 `onClose()`만 (Q2, FR-027)
- [X] T025 [US6] `src/pages/SubnetPage.tsx` 수정 — 편집 → `formModal={mode:'edit', target}`(initialValue: zoneId·cidr·gateway·description 프리필), 삭제 → `deleteTarget`, SubnetDeleteDialog 렌더
- [X] T026 [US6] `src/pages/SubnetDetailPage.tsx` 수정 — 상세 화면 편집/삭제 버튼에 SubnetFormModal(edit)·SubnetDeleteDialog 연결(대상=현재 subnet, `zoneOptions` 주입)

**Checkpoint**: quickstart B5 통과(목록·상세 양쪽) — 전 스토리 완성

---

## Phase 9: Polish & Cross-Cutting

- [X] T027 `npm run lint` + `npm run build` — 오류 0건까지 수정 (typecheck 스크립트 없음 — build의 tsc -b가 타입 게이트)
- [X] T028 quickstart B8 금지 사항 스팟 체크 — `figma.com/api/mcp/asset` 0건(openstack.png는 로컬 import), `setTimeout` 0건, 성공 메시지 0건, CIDR/IP 형식 검증 코드 0건
- [X] T029 `npm run dev`로 quickstart A1~A9 시각 대조(Figma Dev Mode 나란히) + B1~B7 상호작용 전 항목 수행 — **B7 구역 기능 회귀(005 quickstart B1~B6 스팟) 필수**, R-10a/b/c 판정 결과 기록, 차이 항목은 수정 또는 합격 기준대로 기록
- [X] T030 완료 보고 — 변경·이동·삭제 파일 목록, R-10a/b/c 판정, 직접 구현 항목의 대응 컴포넌트 부재 확인 문구(constitution I), 잔여 차이

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1**: T001 → T002 (디렉터리 후 asset 저장)
- **Phase 2**: T003(shared 승격)은 독립 선행 가능. T004 → T005(타입 후 fixture) ∥ T006. T007·T008은 T004 이후. T009는 T003~T008 전부 완료 후. T010은 T009 후
- **스토리 간**: US1 → US2 → US3 → US4 순차(모두 `SubnetPage.tsx` 공유 수정 — 병렬 불가). US5는 Foundational + shared 승격 산출물만 필요하나 상세 이동 검증을 위해 US3 이후 권장. US6은 US4(FormModal)·US5(상세 페이지 T026) 이후
- **Phase 9**: 전 스토리 완료 후

### 스토리 독립성 예외 (명시)

- US3의 상세 이동(T017)은 US5 라우트(T023) 전까지 미등록 — 체크포인트에서 B3-4만 유보
- US5의 편집/삭제 버튼(T022)은 US6(T026) 전까지 핸들러 미연결
- SubnetFormModal(T018)은 edit props를 처음부터 갖추되 연결은 T025/T026

### Parallel Opportunities

- Phase 2: T006 ∥ (T004→T005), T007 ∥ T008(T004 후)
- Phase 5: T016 선행 [P] 후 T017
- Phase 7: T020 ∥ T021 (이후 T022 → T023)
- Phase 8: T024는 T025 전 [P] 선행 가능

## Parallel Example: User Story 5

```text
# Foundational 완료 후:
Task: "IpAddressTable.tsx 생성 (T020)"
Task: "IpAddressToolbar.tsx 생성 (T021)"
# 완료 후 T022 → T023
```

## Implementation Strategy

**MVP = Phase 1~3 (T001~T013)**: 이관·회귀 확인 + 목록·구역 링크까지. 이 시점에 데모 가능.

**증분 순서**: Setup·Foundational(회귀 체크 T010) → US1(MVP) → US2(필터) → US3(선택·패널) → US4(생성) → [목록 화면 Figma 대조 A1~A6] → US5(상세·IP) → US6(수정·삭제) → Polish. 각 체크포인트에서 quickstart 해당 절 수행.

## Notes

- 기존 파일 수정은 `router.tsx`, `NetworkZoneDetailPage.tsx`, `NetworkZoneBottomPanel.tsx`(import), network-zone fixtures·types(서브넷 제거)로 한정 — constitution V
- 이관(T003~T009)은 한 커밋으로 묶어 리뷰 가능하게 유지 권장, 이후 스토리 체크포인트별 커밋

---

# Phase 2: API 연동 (2026-09-09 추가)

**Input**: spec.md Phase 2(FR-016~019·025·027·028 개정, FR-029~035, Clarifications 2026-09-09), plan.md Phase 2, contracts/api-contract.md, contracts/api-query-contract.md, data-model.md §Phase 2, api-ui-differences.md(SUBNET-API-UI-DIFF-001~021), quickstart.md §C

Phase 1 태스크 T001~T030과 완료 체크는 그대로 보존한다. Phase 2 태스크는 T031부터 부여하며 사용자 지정 작업 순서(1 기반 확인 → 2 DTO·mapper·key → 3 구역 선택지·필터 → 4 목록 → 5 하단 패널·상세 → 6 CRUD → 7 IP·하위 탭 → 8 토스트·오류·pending → 9 cache 정합성 → 10 주석·문서 → 11 검증)를 Phase 10~20으로 배치한다.

**공통 규칙(Phase 2)**: 023 `apiClient`만 사용(토큰 미접촉), 조회는 TanStack Query·변경은 Mutation, 컴포넌트에 HTTP 금지, feature 간 import 금지(subnet ↔ network-zone ↔ ip-address, pages가 조합), API 오류 시 fixture fallback 금지, 계약에 없는 정책(CIDR 형식·중복·삭제 제한) 추측 금지, DIFF 주석은 `// SUBNET-API-UI-DIFF-0NN: <요구> ↔ <계약> → <처리·제한>`. **실서버 변경 검증은 승인된 테스트 서브넷으로만, IP 해제·삭제 금지. 미검증 항목은 `[ ]` 유지.**

## Phase 10: 기반 확인 (작업 순서 1)

- [X] T031 `/v3/api-docs` 직접 재조회·GET 실측·Figma 444-78073 비교 → `specs/006-subnet/contracts/api-contract.md`, `api-ui-differences.md`, `research.md` R-11~R-14 (2026-09-09 조사·clarify·plan 단계 완료)
- [X] T032 [FR-035] 구현 착수 직전 재확인 — `/v3/api-docs`에서 `/network/subnets*` 6개·`/network/ip-addresses/by-subnet/{subnetId}`·`/network/subnets/{id}/histories`의 method·파라미터·스키마가 api-contract §0과 같은지, `SubnetRequest`에 required가 추가되지 않았는지 확인해 `quickstart.md` §C 상단에 1줄 기록. 변경 시 계약·DIFF를 먼저 갱신하고 보고
- [X] T033 공통 기반 확인(코드 변경 없음) — `src/shared/api/index.ts`, `src/shared/notification/mutationToast.ts`, 005 `src/features/network-zone/hooks/useNetworkZoneQueries.ts useNetworkZonesQuery`·`api/networkZoneQueries.ts zoneKeys`, 006 기존 `src/features/subnet/api/*`·`hooks/useSubnetQueries.ts`, 007 `src/features/ip-address/types/ipAddress.ts`·`components/SubnetIpAddressTable.tsx`·`IpStatusBadge.tsx` 열람해 확장 지점 확정

## Phase 11: DTO·mapper·query key (작업 순서 2)

- [X] T034 [P] `src/shared/api/historyMapper.ts` 생성 — 005 `features/network-zone/api/networkZoneMapper.ts`의 `mapHistories`와 `types/networkZone.ts`의 `ZoneHistoryViewModel`을 `HistoryResponse`·`HistoryViewModel`·`mapHistories`로 이동(로직 무변경, `MappingError`는 shared용 최소 정의). `src/shared/components/HistoryTable.tsx` 생성 — `features/network-zone/components/ZoneHistoryTable.tsx` 이동(props 동일). 005의 import 경로만 교체하고 원본 삭제, 005 화면 동작 무변경(DIFF-017, R-14)
- [X] T035 [P] `src/features/subnet/api/subnetApi.ts` 확장 — `fetchSubnet(subnetId, signal)`=`GET /api/v1/network/subnets/{id}`, `createSubnet(body: SubnetRequest)`=POST, `updateSubnet(subnetId, body)`=PUT, `deleteSubnet(subnetId)`=DELETE, `fetchSubnetHistories(subnetId, signal)`=`GET .../histories`, `SubnetRequest{zoneId:number; cidr; gateway; description}` DTO. 헤더에 DIFF-001·021, `updateSubnet`에 DIFF-010("CIDR·구역 불변") 주석
- [X] T036 [P] `src/features/subnet/types/subnet.ts` 수정 — `ipUsed: number | null`, `ipTotal: number | null`(DIFF-019 "미제공을 0으로 바꾸지 않음"), 헤더 주석을 Phase 2 mapper 출력으로 갱신. 영향: `SubnetTable` ipUsage accessor·`IpUsageIndicator`·`SubnetBottomPanel`·`SubnetDetailPage`·fixtures(값 그대로, 타입 호환)
- [X] T037 [FR-032] `src/features/subnet/api/subnetMapper.ts` 확장(DIFF-003 일시 주석 유지) — `mapSubnet(raw, field)`(단건, `mapSubnets` 내부 재사용), `usedCount/totalHosts` 누락·null → `null`(숫자 아닌 값은 MappingError), `toSubnetRequest(form: SubnetFormValue): SubnetRequest`(`zoneId: Number(form.zoneId)`, `cidr·gateway trim`, description 그대로 — DIFF-009·010 주석). 기존 `mapSubnets(raw, networkId?)` 시그니처 유지(005 구역 탭 사용 중)
- [X] T038 `src/features/subnet/api/subnetQueries.ts` 확장 — `subnetKeys.list(zoneFilter: string|null)`→`['subnets','list', zoneFilter ?? 'all']`, `detail(id)`, `histories(id)`(기존 `all`·`byZone` 유지), `SUBNET_ID_PATTERN=/^\d+$/`(DIFF-002), `SubnetErrorKind`·`classifySubnetError`·`subnetErrorMessage` 확장(404 "존재하지 않는 서브넷입니다." / 403 / 0 / MappingError / 4xx message / 기본, DIFF-020), `ZONE_CACHE_KEYS={ list:['network-zones','list'], detail:(zoneId)=>['network-zones','detail',zoneId] }` 상수 + "005 zoneKeys와 동기화" 주석(DIFF-004·R-14). key에 검색·정렬·페이지를 넣지 않는 사유(DIFF-004·006) 주석
- [X] T039 [P] `src/features/ip-address/api/ipAddressApi.ts` 생성(007 소유) — `IpRowResponse` DTO(api-contract §2 18필드 optional), `fetchIpsBySubnet(subnetId, signal)`=`GET /api/v1/network/ip-addresses/by-subnet/{id}`. 헤더에 DIFF-014·021(`/ips/*` IP 관리·`list_5` 미사용 사유·동기화 부작용) 주석
- [X] T040 [P] `src/features/ip-address/types/ipAddress.ts` 수정 — `status: 'allocated' | 'reserved' | 'unknown'`, `statusRaw: string`, `resourceKind: string | null` 추가(DIFF-015). fixture는 `statusRaw`·`resourceKind` 채움(`'ALLOCATED'`/`'RESERVED'`, `'INSTANCE'`/null)
- [X] T041 [FR-033] `src/features/ip-address/api/ipAddressMapper.ts` 생성 — `MappingError`, `mapIpRows(raw): IpAddressViewModel[]`: id/subnetId/zoneId `String(정수)`, `ip=ipAddress`, `subnetCidr=cidr`, status `ALLOCATED→allocated`·`RESERVED→reserved`·그 외 `unknown`+`statusRaw`, `resourceType` 값 있으면 `'openstack'` + `resourceKind=원문`, null 필드 → null, `portGroupId=null`, 일시 로컬 변환(005 규칙). DIFF-015 주석
- [X] T042 [P] `src/features/ip-address/api/ipAddressQueries.ts` 생성 — `ipKeys{all, bySubnet(id)}`, `shouldRetry`, `ipErrorMessage`(기본 "IP 주소를 불러오지 못했습니다.")

**Checkpoint**: `npx tsc -p tsconfig.app.json --noEmit` 통과, 005 구역 화면(서브넷 탭·행위 이력 탭) 회귀 없음(quickstart C19)

## Phase 12: 구역 선택지·목록 필터 연결 (작업 순서 3, US2)

- [X] T043 [US2] `src/features/subnet/hooks/useSubnetQueries.ts` 확장 — `COMMON` 옵션, `useSubnetsQuery(zoneFilter: string|null)`(`subnetKeys.list(zoneFilter)`, `fetchSubnets({zoneId: zoneFilter ?? undefined})`→`mapSubnets(raw, zoneFilter ?? undefined)`), `useSubnetQuery(subnetId)`(`detail`, `enabled: SUBNET_ID_PATTERN`, `initialData`는 `list('all')`→`list(zoneId)` 캐시에서 `find`, `staleTime 0`), `useSubnetHistoriesQuery(subnetId, enabled)`. 기존 `useZoneSubnetsQuery` 유지
- [X] T044 [US2] `src/features/subnet/components/SubnetToolbar.tsx` 수정 — `zonesLoading?: boolean`·`zonesError?: boolean`·`isRefreshing?: boolean` props: 구역 필터 Select `isLoading`/`isError`/`isDisabled`(오류 시 placeholder "구역을 불러오지 못했습니다."), refresh IconButton `disabled={isRefreshing}`. DIFF-005·007 주석
- [X] T045 [US2] `src/pages/SubnetPage.tsx` 수정(구역 부분) — `NETWORK_ZONE_FIXTURES` import 제거 → `useNetworkZonesQuery()`(005 훅, pages 계층 import 허용)로 `zoneOptions={value:String(id), label:name}` 생성·주입(전체 목록, 페이지 없음), `zonesLoading/zonesError` 전달. `zoneFilter` 변경 → `useSubnetsQuery(zoneFilter)` 재조회, 선택 행 소실 시 해제. "전체"는 `null`(파라미터 생략). DIFF-004·005 주석

**Checkpoint**: quickstart C2·C3 통과(구역 필터 = 서버 요청, 전체 = 캐시)

## Phase 13: 서브넷 목록·검색·정렬·페이지네이션 (작업 순서 4, US1)

- [X] T046 [US1] `src/features/subnet/components/SubnetTable.tsx` 수정 — `ipUsage` accessor를 null 허용(`ipUsed/ipTotal` null이면 정렬값 -1), `IpUsageIndicator`에 null 전달, 마지막 페이지 보정(`pageIndex > lastPage`면 lastPage — 005 `NetworkZoneTable` 동일 파생), `emptyMessage` "등록된 서브넷이 없습니다." / "검색 결과가 없습니다." 유지. DIFF-006·019 주석. `showZoneColumn` 링크 셀의 `data-skip-row-click` 유지(행 선택 분리)
- [X] T047 [P] [US1] [FR-032] `src/features/subnet/components/IpUsageIndicator.tsx` 수정 — `used: number|null`, `total: number|null`: 둘 중 하나라도 null이면 라벨 "-", 막대 미표시(0 위장 금지). `Number.isSafeInteger(total)` 아니면 라벨 원문 문자열. 백분율 우선순위: `usagePercent` floor → `used/total` 버림(total≤0 → 0). DIFF-019 주석
- [X] T048 [US1] `src/pages/SubnetPage.tsx` 수정(목록 부분) — `SUBNET_FIXTURES` import 제거 → `useSubnetsQuery(zoneFilter)`; `subnets = isError ? [] : data ?? []`(재조회 실패 시 이전 행 미표시, 005 DIFF-019); 검색(`matchesSubnetSearch`)·정렬·페이지·전체 건수는 클라이언트 유지(FR-030·DIFF-006); Table `isLoading/isError/errorMessage(subnetErrorMessage)`; 새로고침 = 필터·검색·선택 초기화 + `refetch()`(DIFF-007). 헤더 DIFF-001 주석

**Checkpoint**: quickstart C1·C4·C8·C9 통과 → MVP(실서버 목록) 데모 가능

## Phase 14: 하단 패널·상세 조회 (작업 순서 5, US3·US5)

- [X] T049 [US3] `src/features/subnet/components/SubnetBottomPanel.tsx` 수정 — Tabs 제어 상태(`value={String(activeTab)}`·`onValueChange`), 상세 탭은 목록 항목 그대로(요청 0건, DIFF-008), `IpUsageIndicator` null 대응. 헤더 DIFF-008·018 주석(IP·이력 탭 내용은 T057·T058에서 연결)
- [X] T050 [US5] [FR-031] `src/pages/SubnetDetailPage.tsx` 수정(상세 부분) — `SUBNET_FIXTURES`·`NETWORK_ZONE_FIXTURES`·`IP_ADDRESS_FIXTURES` import 제거. `subnetId` 패턴 불일치 → 요청 없이 미존재 안내(DIFF-002). `useSubnetQuery(subnetId)`로 로딩 / 404 미존재+목록 링크 / 403 권한+목록 링크 / 그 외 오류+"다시 시도" / 성공(ContentCard+KeyValueTable 10항목, `createdBy/updatedBy`) 5상태 분기(DIFF-020). 구역 옵션은 `useNetworkZonesQuery()` 주입(수정 모달용)

**Checkpoint**: quickstart C5·C14(상세 진입·404·abc) 통과

## Phase 15: 생성·수정·삭제 Mutation 및 검증 (작업 순서 6, US4·US6)

- [X] T051 [US4] [US6] [FR-019] [FR-027] `src/features/subnet/hooks/useSubnetMutations.ts` 생성 — `useCreateSubnet()`(`createSubnet(toSubnetRequest(v))→mapSubnet`, `meta: mutationToast({success: toastMessages.created('서브넷'), failure: toastMessages.failed('서브넷 생성')})`, onSuccess: `setQueryData(detail)`, invalidate `list('all')`·`list(zoneId)`·`byZone(zoneId)`·`ZONE_CACHE_KEYS.list`·`ZONE_CACHE_KEYS.detail(zoneId)`), `useUpdateSubnet(subnetId)`(PUT, 성공 문구 수정, invalidate 동일 + `histories(id)`), `useDeleteSubnet()`(DELETE, 삭제 문구, remove `detail/histories(id)`·`ipKeys.bySubnet(id)`(리터럴 `['ip-addresses','by-subnet',id]`), invalidate 목록·구역 캐시). 헤더에 DIFF-009~012 주석, 025 규칙(성공 토스트는 API 성공 직후, 재조회 실패는 화면 조회 오류가 담당)
- [X] T052 [US4] [US6] `src/features/subnet/components/SubnetFormModal.tsx` 수정 — props `isSubmitting: boolean`, `onSubmit(value: SubnetFormValue)`, `zonesLoading?/zonesError?`; 검증은 존재 검증만 유지(FR-017, DIFF-009·013 주석 — 형식·중복·게이트웨이 정책은 서버 판정); `mode==='edit'`면 구역 Select `isDisabled` + CIDR Input `disabled` + 두 필드 아래 "생성 후 변경할 수 없습니다." 안내(`description`, Clarify Q1=A, DIFF-010); 저장 버튼 `isButtonLoading`, 요청 중 닫기·취소 차단; 실패 시 입력 유지(inline 오류 없음, 토스트가 안내)
- [X] T053 [P] [US6] `src/features/subnet/components/SubnetDeleteDialog.tsx` 수정 — `isPending`·`onConfirm(target)`, `onClickConfirm` `return false`(실패 시 유지), 확인 문구 "'{cidr}' 서브넷을 삭제하시겠습니까? 할당·예약된 IP 주소는 함께 삭제되지 않으며, 남아 있으면 서버가 삭제를 거부할 수 있습니다."(DIFF-011 — IP 해제·삭제 임의 실행 금지 주석)
- [X] T054 [US4] [US6] `src/pages/SubnetPage.tsx` 수정(변경 부분) — 생성: `useCreateSubnet` 성공 시 필터·검색 초기화·새 행 선택·모달 닫기. 수정: `EditSubnetModal`(target별 `useUpdateSubnet(target.id)`, 최신 목록 항목 프리필). 삭제: `useDeleteSubnet` 성공 시 선택 해제·닫기(마지막 페이지 보정은 SubnetTable 파생). 툴바 `isRefreshing`
- [X] T055 [US6] `src/pages/SubnetDetailPage.tsx` 수정(변경 부분) — 편집: `useUpdateSubnet(subnetId)` + 최신 상세 응답 프리필, 삭제: `useDeleteSubnet` 성공 시 `navigate('/network/subnet')`

**Checkpoint**: quickstart C10~C13·C18(fetch 대체) 통과

## Phase 16: 서브넷별 IP 주소와 확정된 하위 탭 조회 (작업 순서 7, US3·US5)

- [X] T056 [US5] `src/features/ip-address/hooks/useIpAddressQueries.ts` 생성 — `useSubnetIpsQuery(subnetId, enabled)`: `ipKeys.bySubnet`, `fetchIpsBySubnet→mapIpRows`, `enabled && /^\d+$/`, `staleTime: Infinity`, `refetchOnWindowFocus/Reconnect false`(DIFF-014 동기화 부작용 — 명시적 `refetch`만)
- [X] T057 [US5] [FR-033] `src/features/ip-address/components/SubnetIpAddressTable.tsx` 수정 — `isLoading/isError/errorMessage` props, 자원 종류 셀 텍스트를 `resourceKind ?? '-'`(아이콘은 `resourceType==='openstack'`), `IpStatusBadge`에 `unknown`(중립색, 라벨 `알 수 없음 · {statusRaw}`) 분기(`src/features/ip-address/components/IpStatusBadge.tsx`), `emptyMessage` "등록된 IP 주소가 없습니다."; `SubnetIpAddressToolbar.tsx`에 `isRefreshing` + DIFF-016 주석(생성·편집·삭제·내보내기 비활성 유지 — 007 범위). DIFF-015 주석
- [X] T058 [US5] [FR-034] `src/pages/SubnetDetailPage.tsx` IP 탭 수정 — `IpAddressTabContent`가 `useSubnetIpsQuery(subnetId, activeTab===IP)` 사용, 검색은 클라이언트(`matchesIpAddressSearch`), 새로고침 = 검색·선택 초기화 + `refetch()`, `rowSelection`은 `subnetId` 변경 시 초기화(다른 서브넷으로 선택 이월 금지), 페이지 이동 시 유지. 행위 이력 탭 = `useSubnetHistoriesQuery(subnetId, activeTab===HISTORY)` + `HistoryTable`(shared, DIFF-017). Tabs 제어 상태로 탭 활성 시에만 조회
- [X] T059 [US3] [FR-034] `src/features/subnet/components/SubnetBottomPanel.tsx` IP·이력 탭 연결 — Clarify Q2=A: IP 주소 탭 `useSubnetIpsQuery(subnet.id, activeTab===IP)` + `SubnetIpAddressTable`(작업 버튼 비활성 툴바 포함, 고정 높이 260px), 행위 이력 탭 `useSubnetHistoriesQuery` + `HistoryTable`. **feature 간 import 금지**: `SubnetBottomPanel`은 features/subnet 소유라 007 컴포넌트를 직접 import할 수 없음 → 패널에 `renderIpTab?: (subnet) => ReactNode` 등 slot props를 두고 `pages/SubnetPage.tsx`가 007 훅·컴포넌트로 채운다(DIFF-018 주석에 구조 명시)

**Checkpoint**: quickstart C6·C7·C15·C16 통과

## Phase 17: 공통 토스트·오류·pending 처리 (작업 순서 8)

- [X] T060 점검 — 3개 mutation의 `meta` 문구·실패 fallback, `isPending` 가드(모달 저장 버튼·취소·AlertDialog return false), 조회 5분류 문구(`subnetErrorMessage`·`ipErrorMessage`)가 api-query-contract §6과 일치하는지 코드 검토. inline 완료·실패 문구·`useToast` 직접 호출 0건 확인. 취소(Abort)·401은 공통 계층이 생략함을 주석으로 확인

## Phase 18: 005/006/007 cache 정합성 (작업 순서 9)

- [X] T061 cache 정합성 검토·기록 — 생성/수정/삭제 후 invalidate 대상이 실제 영향 query만인지 확인: 006 `list('all')`·`list(zoneId)`·`detail(id)`, 005 `byZone(zoneId)`(구역 상세 서브넷 탭)·`['network-zones','list']`·`['network-zones','detail',zoneId]`(subnetCount), 007 `ipKeys.bySubnet(id)`는 삭제 시 remove만. 전체 캐시 초기화 없음. `ZONE_CACHE_KEYS` 리터럴이 005 `zoneKeys`와 동일함을 grep으로 확인하고 양쪽 주석에 상호 참조
- [X] T062 `src/features/subnet/model/fixtures.ts`·`src/features/ip-address/model/fixtures.ts` 헤더 주석 — "006 페이지 미참조(실서버). 007 페이지·IP fixture가 소비 중 → 007 Phase 2에서 제거. fallback import 금지"(DIFF-001)

## Phase 19: 차이 주석·문서 갱신 (작업 순서 10)

- [X] T063 DIFF 주석 교차 확인 — `grep -rn "SUBNET-API-UI-DIFF" src`로 api-query-contract §8 매트릭스(001~021, 003·019·008·018 병기 포함)와 코드가 1:1인지 확인. 구현 중 새 차이는 `api-ui-differences.md`에 022부터 추가 후 주석
- [X] T064 문서 갱신 — `api-ui-differences.md` "관련 코드 위치" 실제 경로 확정, `spec.md` Phase 2 상태 "구현 완료", `contracts/api-contract.md`에 T032 재확인 결과, 005 `specs/005-network-zone/api-ui-differences.md` DIFF-004·009 코드 위치를 shared 경로로 갱신

## Phase 20: 기능 검증·build·lint (작업 순서 11)

- [X] T065 `npm run lint`·`npm run build` 0 오류. `src/features/subnet`·`src/pages/Subnet*`에서 fixture import 0건, 005·007 화면 회귀(quickstart C19·C20·C21)
- [X] T066 quickstart §C 실행 기록 — 실서버 조회(C1~C9·C14·C15·C19·C20)와 fetch 대체(C10~C13·C16~C18)를 수행하고 결과를 `specs/006-subnet/quickstart.md` "실행 기록(2026-MM-DD)"에 기록. 검증 항목: CIDR/IP 형식·버전은 **클라이언트 검증 없음을 확인**(서버 400 message 토스트), 게이트웨이 null/생략 → "-", 수정 불가 필드 비활성 + 서버 거부 message, 삭제 거부 시 다이얼로그·데이터 유지, 구역 필터 결과와 전체 건수 일치, 구역 링크 클릭 시 행 선택 없음, 상세 URL 직접 접근, IP 사용량 0·누락·큰 수, IP 선택이 다른 서브넷으로 이월되지 않음, CRUD 후 006 목록·상세·005 구역 탭 갱신, 토스트 중복 없음. **미검증은 `[ ]` 유지**
- [ ] T067 실서버 실제 생성→수정→삭제 검증 — **사용자 승인 후** 테스트 구역 아래 테스트 서브넷(예 `10.250.250.0/24`)으로 수행·정리. IP 해제·삭제 금지. 승인 전 `[ ]`
- [X] T068 완료 보고 — 연동한 기능·API, AI 판단 변경(DIFF-004·009·010·011·014·015·017·018·019)과 근거, DIFF 주석 파일 위치, 미지원·미확정(§E), 검증 결과·미검증

## Dependencies (Phase 2)

- Phase 10(T032·T033) → Phase 11(T034·T035·T036·T039·T040·T042 병렬 → T037·T038·T041) → Phase 12(T043 → T044 ∥ T045) → Phase 13(T046 ∥ T047 → T048) → Phase 14(T049 ∥ T050) → Phase 15(T051 → T052 ∥ T053 → T054 ∥ T055) → Phase 16(T056 → T057 → T058 ∥ T059) → Phase 17(T060) → Phase 18(T061 ∥ T062) → Phase 19(T063 → T064) → Phase 20(T065 → T066 → T068; T067 승인 대기)
- T034(shared 승격)는 005 파일을 건드리므로 005 회귀(C19)를 Phase 11 체크포인트에서 즉시 확인한다.
- 007 파일 수정(T039~T042·T056·T057)은 조회 계층 신규·타입 2필드·배지 1분기·표/툴바 선택 props에 한정하며 007 화면 동작을 바꾸지 않는다.

## Implementation Strategy (Phase 2)

- MVP = Phase 10~13(실서버 목록·구역 필터·검색). 이후 상세(14) → CRUD(15) → IP·이력 탭(16) → 점검·정합성·문서(17~19) → 검증(20).
- 완료 처리 규칙: T066은 실행 기록이 문서에 남은 뒤, T067은 사용자 승인·수행 후에만 체크. 인증정보는 어디에도 기록하지 않는다.
