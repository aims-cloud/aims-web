# Tasks: 서브넷 관리 UI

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
