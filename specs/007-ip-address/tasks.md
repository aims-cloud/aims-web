# Tasks: IP 주소 관리 UI

**Input**: Design documents from `/specs/007-ip-address/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 러너 미도입 — 자동 테스트 태스크 없음. 검증은 quickstart.md 수동 시나리오(A/B)와 정적 게이트(`npm run lint` / `npm run build`).

**Organization**: spec.md의 US1~US6 기준. Phase 2(Foundational)는 006 IP 코드의 이관을 포함 — 완료 시 서브넷 상세 회귀 확인 필수.

**공통 규칙** (모든 구현 태스크):
- innogrid-ui만 사용, 미문서화 export 금지 — **예외는 Select `isDisabled` 1건**(plan Complexity Tracking, 사용처는 종속 서브넷 Select 2곳으로 한정)
- Figma 임시 asset URL 잔존 금지 — openstack.png는 shared 로컬 import만(R-10)
- 생성·편집·삭제 확정 시 데이터 불변, 성공 메시지·setTimeout 금지(Q1, FR-019/024)
- **IP 검증 코드 금지** — 옥텟 숫자·최대 3자리·포커스 이동이 전부(FR-016). 0~255·완전성·충돌 검증 작성 금지
- Table `cell` 콜백 타입 `{ row: TableRow<T> }` 명시, Record 인덱싱 시 `row.original` 명시 타입 우회(006 확립)
- `features/ip-address`에서 다른 feature import 금지(R-02) — 옵션은 페이지가 주입

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

**Purpose**: feature 골격 + 공용 asset 승격

- [X] T001 `src/features/ip-address/{components,model,types}` 디렉터리 생성 (hooks/·api/는 만들지 않음 — plan Project Structure)
- [X] T002 `git mv src/features/subnet/assets/openstack.png src/shared/assets/openstack.png` + 기존 참조(`features/subnet/components/IpAddressTable.tsx`)의 import 경로 수정 (R-01 — 2개 feature 공용·도메인 중립)

---

## Phase 2: Foundational (Blocking Prerequisites) — 이관 포함

**Purpose**: IP 도메인 이관(R-01) + 공유 타입·fixture. 완료 전 스토리 착수 불가, 완료 시 서브넷 회귀 확인 필수

- [X] T003 `src/features/ip-address/types/ipAddress.ts` 생성 — `IpAddressViewModel`(기존 필드 + zoneId/zoneName/subnetId(유지)/subnetCidr/resourceId/portGroupId/creator/updater 추가, status `'allocated'|'reserved'` 확장), `ActivityLogViewModel`, `IpAddressFormValue`(method/zoneId/subnetId/octets 4튜플/description), `IpSearchColumn`('ip'|'description'|null), `ActivityLogSearchColumn`('user'|'content'|null) — data-model.md 그대로, API 계약 아님 주석
- [X] T004 `src/features/ip-address/model/fixtures.ts` 생성 — `IP_ADDRESS_FIXTURES` 12건(기존 006 8건 승계·신규 필드 보강 + 4건 추가: zoneId/zoneName·subnetId/subnetCidr는 기존 구역·서브넷 fixture와 일치, 최소 3구역·4서브넷 분산, **reserved 3건 이상**, null 필드 행 유지, IP·설명 구분 검색어) + `ACTIVITY_LOG_FIXTURES` 6건(ip-01에 4건·타 IP 2건·이력 0건 IP 존재, result/content null 혼재) — data-model.md 규칙
- [X] T005 [P] `src/features/ip-address/model/ipSearch.ts` 생성 — 기존 `subnet/model/subnetSearch.ts`의 `matchesIpAddressSearch`·`IP_TEXT_SEARCH_COLUMNS` 이관 + `matchesActivityLogSearch`(user/content 대상) 추가
- [X] T006 [P] `src/features/ip-address/components/IpStatusBadge.tsx` 생성 — `status` → 라벨('할당됨'/'예약됨')·Badge color 매핑: allocated=`important`(기판정 초록), reserved=**`warning` 1순위로 렌더 판정 후 확정(R-08a — 판정 결과를 research.md에 1줄 추기)**
- [X] T007 `src/features/ip-address/components/SubnetIpAddressTable.tsx` 이관·개명 — 기존 `subnet/components/IpAddressTable.tsx`를 옮기고(컬럼·표현 유지 — 서브넷 상세 탭 전용) import를 ip-address 내부·shared asset 경로로 교체, 상태 셀은 IpStatusBadge 사용으로 정리
- [X] T008 [P] `src/features/ip-address/components/SubnetIpAddressToolbar.tsx` 이관·개명 — 기존 `subnet/components/IpAddressToolbar.tsx`(코드 동일, import 경로만)
- [X] T009 subnet 정리 — `src/pages/SubnetDetailPage.tsx`의 IP 탭 import를 `features/ip-address`(SubnetIpAddressTable·SubnetIpAddressToolbar·fixtures·ipSearch·types)로 교체, `features/subnet`의 `types/subnet.ts`에서 IpAddressViewModel·IpAddressSearchColumn 제거, `model/fixtures.ts`에서 IP_ADDRESS_FIXTURES 제거, `model/subnetSearch.ts`에서 IP 검색 제거, 이관 원본 2파일 삭제, `features/subnet/assets/` 정리
- [X] T010 **[회귀 체크포인트]** `npm run build` 통과 + `/network/subnet/subnet-01` IP 주소 탭 동작 확인(quickstart B7-1: 다중 선택·상태 칩·아이콘·검색)

**Checkpoint**: 이관 완료·서브넷 회귀 무결 — 스토리 착수 가능

---

## Phase 3: User Story 1 - IP 주소 목록 확인 (Priority: P1) 🎯 MVP

**Goal**: 메뉴 진입 → 12컬럼 테이블(정렬·페이징·상태 칩·구역/서브넷 링크)

**Independent Test**: quickstart B1 — 목록 12건·페이징·링크 2종 이동

- [X] T011 [US1] `src/features/ip-address/components/IpAddressTable.tsx` 생성 — Table 12컬럼: select(45, HeaderCheckbox/CellCheckbox, `useMultiSelect`) + ip/zoneName(링크 셀: `data-skip-row-click`+`text-status-positive`→`onClickZone(zoneId)`)/subnetCidr(링크 셀→`onClickSubnet(subnetId)`)/status(IpStatusBadge, `meta:{enableTooltip:false}`)/resourceType(텍스트, null→"-")/resourceName(160px, shared openstack.png 아이콘+링크 스타일 span·무동작)/alias/portGroup/macAddress/description(null→"-")/createdAt(180px) — **수정 일시 없음**(Figma). `activeRowId`+`onClickRow` props 전달(작업 대상 행), `searchApplied` empty 분기, `useClientPagination` (Figma `1:55120`/`1:55133`)
- [X] T012 [US1] `src/pages/IpAddressPage.tsx` 생성 — `IP_ADDRESS_FIXTURES`를 IpAddressTable에 전달, `onClickZone`→`/network/zone/:zoneId`·`onClickSubnet`→`/network/subnet/:subnetId` navigate, 레이아웃 `flex h-full flex-col gap-4 px-6 pb-6` + `grid min-h-0 flex-1` (선례 패턴)
- [X] T013 [US1] `src/app/router.tsx` 수정 — `pageElements['/network/ip-address'] = <IpAddressPage/>`, `pageHandles['/network/ip-address'] = { breadcrumb:['CMP','네트워크','IP주소'], title:'IP주소' }` (menuTree 리프 기존재 — R-09)

**Checkpoint**: quickstart B1 + A1/A3 통과 → MVP 데모 가능

---

## Phase 4: User Story 2 - 필터와 검색 (Priority: P2)

**Goal**: 구역→서브넷 종속 필터 + 상태 필터 + 검색(기본 "IP 주소") + 새로고침

**Independent Test**: quickstart B2 — 종속 활성화·초기화·AND·비활성 시각

- [X] T014 [US2] `src/features/ip-address/components/IpAddressToolbar.tsx` 생성 — 생성(primary)/편집(secondary, `selectedCount === 1`일 때만 활성 — spec Assumptions)/삭제(secondary, `selectedCount >= 1`) + 구분선 + 구역 필터 Select(`label="네트워크 구역"`, 200px, `zoneOptions`+전체) + **종속 서브넷 필터 Select(`label="서브넷 (CIDR)"`, 200px, `subnetOptions` prop — null이면 `isDisabled`(plan 예외·placeholder "전체"), 구역 선택 시 해당 구역 옵션+전체)** + 상태 필터 Select(`label="상태"`, 160px, 전체/할당됨/예약됨) + 구분선 + 검색 컬럼 Select(140px, 옵션 IP 주소/설명, **기본값 'IP 주소' 선택 상태**) + SearchInput(260px) + refresh (Figma `1:53597`)
- [X] T015 [US2] `src/pages/IpAddressPage.tsx` 수정 — `zoneFilter`/`subnetFilter`(구역 변경 시 초기화 — FR-008)/`statusFilter`/`searchColumn`(초기 'ip')/`searchKeyword`/`toolbarKey` 상태, `filteredIps` = 4조건 AND 사전 필터링(R-04), `zoneOptions`는 `NETWORK_ZONE_FIXTURES`·`subnetOptions`는 `SUBNET_FIXTURES.filter(zoneFilter)`로 페이지가 계산·주입(R-02), 새로고침 = 전부 초기화+재마운트. 구역 필터 변경 시 subnetFilter 초기화를 툴바 재마운트가 아닌 **controlled 방식으로 처리**(툴바의 서브넷 Select value를 페이지 상태와 동기화 — 구역 변경만으로 전체 툴바가 리셋되면 안 됨)

**Checkpoint**: quickstart B2 + A2(isDisabled 시각 R-08b 판정 기록) 통과

---

## Phase 5: User Story 3 - 다중 선택과 하단 패널 (Priority: P2)

**Goal**: 체크박스 다중 선택(버튼 활성) ∥ 행 클릭 작업 대상(하이라이트+14필드 패널)

**Independent Test**: quickstart B3

- [X] T016 [P] [US3] `src/features/ip-address/components/IpAddressBottomPanel.tsx` 생성 — Tabs(`['상세','IP 주소','행위 이력']`, 상세=shared KeyValueTable 14필드: IP 주소/네트워크 구역(Link→zone 상세)/서브넷 (CIDR)(Link→subnet 상세)/상태(IpStatusBadge)/자원 종류/할당 자원 (ID)(아이콘+링크 스타일 "이름 (resourceId)")/연결된 포트 그룹 (ID)("이름 (portGroupId)")/MAC 주소/별칭/설명/생성자/생성 일시/수정자/수정 일시, 나머지 탭=EmptyTabContent), "상세 보기" tertiary 래퍼 absolute 우상단, `onClickDetail` (Figma `1:53717`)
- [X] T017 [US3] `src/pages/IpAddressPage.tsx` 수정 — `useTableSelection`(다중)+`activeRowId` 상태, Table에 `onClickRow`(row→setActiveRowId(row.id))·`activeRowId` 연결(R-06 — 문서화 용도), `activeIp` 파생 + 필터 변경 핸들러에서 결과 미포함 시 activeRowId 해제(체크 선택은 유지 — FR-014/Edge), 하단 패널 조건부 렌더, 툴바 `selectedCount` 연결, 상세 보기 → `/network/ip-address/${ip.id}` (라우트는 US5 T022 — 등록 전 404 허용 명시). **R-08c: 체크박스·링크 셀 클릭이 activeRowId를 바꾸지 않는지 확인, 필요 시 data-skip-row-click 보강**

**Checkpoint**: quickstart B3(5번 상세 이동은 US5 후 재확인) + A4/A5(R-08d 하이라이트 판정) 통과

---

## Phase 6: User Story 4 - IP 주소 생성 (Priority: P2)

**Goal**: 생성 모달 — 배너·라디오(전환만)·종속 서브넷·4옥텟 입력·필수 판정

**Independent Test**: quickstart B4

- [X] T018 [P] [US4] `src/features/ip-address/components/IpOctetInput.tsx` 생성 — **직접 구현(R-05 부재 확인)**: 한 개의 보더 박스(w-[246px] h-8, border #DEDEDE rounded, Figma `3:57486`) 안에 native `<input inputMode="numeric">` 4개 + "." 텍스트 구분자. props `value: [string,string,string,string]`/`onChange`. 동작(FR-016의 전부): 숫자 외 입력 무시, 옥텟당 최대 3자리, 3자리 입력 시 다음 옥텟 포커스(useRef 배열). **0~255·완전성 검증 코드 금지**
- [X] T019 [US4] `src/features/ip-address/components/IpAddressFormModal.tsx` 생성 — Modal(`size={{width:480}}`, title "IP 주소 생성"/"IP 주소 편집", `action`→`onClose()`, buttonTitle "생성"/"확인", `buttonDisabled` = 구역·서브넷 미선택 또는 옥텟 하나라도 빈 값, subButton 취소) + 제목 하단 **안내 배너**(직접 구현 R-07: `bg-gray-25 rounded px-3.5 py-2.5 text-[13px]` gray-400, "IP 주소를 생성하면 예약 상태로 관리되며, 자원에 즉시 할당되지 않습니다.") + 생성 방식 FieldLabel(required)+**RadioGroupButton**(`id="ip-create-method"`, options 단일/범위, `orientation="vertical"`, 기본 'single' — 전환만 동작 Q3) + 네트워크 구역 FieldLabel(required)+Select(`zoneOptions`) + 서브넷 (CIDR) FieldLabel(required)+Select(**구역 미선택 시 `isDisabled`+placeholder "데이터가 존재하지 않습니다."**, 선택 시 해당 구역 옵션 — 구역 변경 시 초기화) + IP 주소 FieldLabel(required)+IpOctetInput(**하단 안내문 미표시** — spec Assumptions: Figma 오기) + 설명 FieldLabel+Textarea. `mode`/`initialValue?`(edit: ip를 "."로 분해해 octets 프리필) (Figma `3:57269`)
- [X] T020 [US4] `src/pages/IpAddressPage.tsx` 수정 — `formModal` 상태, 생성 버튼 → create 오픈(조건부 마운트), `zoneOptions`·구역별 서브넷 옵션 함수 주입

**Checkpoint**: quickstart B4 + A6 통과

---

## Phase 7: User Story 5 - 상세와 행위 이력 (Priority: P3)

**Goal**: 상세 라우트 + 14필드 카드 + 행위 이력 8컬럼 테이블

**Independent Test**: quickstart B6

- [X] T021 [P] [US5] `src/features/ip-address/components/ActivityLogTable.tsx` + `ActivityLogToolbar.tsx` 생성 — 테이블: 8컬럼 사용자/접속 IP/작업/내용/결과/설명/시작 일시/완료 일시(전 컬럼 정렬, null→"-", **결과는 일반 텍스트** — Figma `3:58517`/`3:58526`), `useClientPagination`·`searchApplied` 분기. 툴바: **작업 버튼 없음** — 검색 컬럼 Select(140px, 옵션 사용자/내용) + SearchInput + refresh만 (Figma `3:57641`)
- [X] T022 [US5] `src/pages/IpAddressDetailPage.tsx` 생성 — `useParams().ipId` 조회(미존재 → 안내+`/network/ip-address` Link — FR-022), 편집/삭제 Button 행 + shared ContentCard("상세 정보", KeyValueTable 14필드 — BottomPanel과 동일 구성이므로 항목 배열 생성을 공유 고려: `features/ip-address/model/detailItems.tsx`류 헬퍼 또는 BottomPanel 내부 재사용 판단은 구현 시 중복 2회 기준으로) + 하단 Tabs(`['행위 이력']` 단독, 내용=ActivityLogToolbar+ActivityLogTable(`filteredLogs`=ipAddressId AND matchesActivityLogSearch, `h-[400px]` 래퍼)+검색 상태). 편집/삭제 핸들러 연결은 US6 T025
- [X] T023 [US5] `src/app/router.tsx` 수정 — children에 `{ path:'network/ip-address/:ipId', element:<IpAddressDetailPage/>, handle:{ breadcrumb:['CMP','네트워크','IP주소','상세'], title:'IP 주소 상세' } }` 1건 추가 (R-09)

**Checkpoint**: quickstart B6(1~2) + A7/A8 통과, B3-5(상세 이동)·LNB 활성 재확인

---

## Phase 8: User Story 6 - 편집·삭제 확인 UI (Priority: P3)

**Goal**: 편집(1건 프리필)·삭제(다중, 건수 표기) — 닫힘까지만

**Independent Test**: quickstart B5

- [X] T024 [P] [US6] `src/features/ip-address/components/IpAddressDeleteDialog.tsx` 생성 — AlertDialog 표준형(type="error", title "IP 주소 삭제"): `targets: IpAddressViewModel[] | null`, 본문 = 1건이면 `'{ip}' IP 주소를 삭제하시겠습니까?`, 다중이면 `'{ip}' 외 {n-1}건의 IP 주소를 삭제하시겠습니까?`(spec Assumptions — 건수 표기), 확인/취소 모두 `onClose()`만
- [X] T025 [US6] `src/pages/IpAddressPage.tsx` 수정 — 편집(체크 선택 정확히 1건) → `formModal={mode:'edit', target}` 프리필, 삭제 → `deleteTargets`=체크 선택 전체, IpAddressDeleteDialog 렌더
- [X] T026 [US6] `src/pages/IpAddressDetailPage.tsx` 수정 — 상세 편집/삭제 버튼에 FormModal(edit)·DeleteDialog(단건) 연결(대상=현재 IP, 옵션 주입)

**Checkpoint**: quickstart B5 통과 — 전 스토리 완성

---

## Phase 9: Polish & Cross-Cutting

- [X] T027 `npm run lint` + `npm run build` — 오류 0건까지 수정 (build의 tsc -b가 타입 게이트)
- [X] T028 quickstart B8 금지 사항 스팟 체크 — asset URL 0건·setTimeout 0건·성공 메시지 0건·**IP 범위/완전성 검증 코드 0건**·`isDisabled` 사용처 2곳(필터·모달) 한정 확인
- [X] T029 `npm run dev`로 quickstart A1~A8 시각 대조 + B1~B7 상호작용 전 항목 — **B7 이관 회귀(서브넷 상세 IP 탭 + 006 표본) 필수**, R-08a(예약 칩 색)/R-08b(isDisabled 시각)/R-08c(클릭 분리)/R-08d(하이라이트) 판정 결과를 research.md에 기록, 차이 항목 수정 또는 합격 기준대로 기록
- [X] T030 완료 보고 — 변경·이동·삭제 파일 목록, R-08 판정 4건, isDisabled 예외 사용 보고(constitution I), 직접 구현 항목의 부재 확인 문구, 잔여 차이

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1**: T001 ∥ T002
- **Phase 2**: T003 → T004 ∥ T005 ∥ T006(T003 후). T007은 T002·T003·T006 후, T008은 T003 후 [P]. T009는 T003~T008 전부 후. T010은 T009 후
- **스토리 간**: US1 → US2 → US3 → US4 순차(`IpAddressPage.tsx` 공유 수정 — 병렬 불가). US5는 US3 이후 권장(상세 이동 검증), US6은 US4(FormModal)·US5(T026) 이후
- **Phase 9**: 전 스토리 후

### 스토리 독립성 예외 (명시)

- US3의 상세 이동(T017)은 US5 라우트(T023) 전까지 미등록
- US5의 편집/삭제 버튼(T022)은 US6(T026) 전까지 미연결
- FormModal(T019)은 edit props를 갖추되 연결은 T025/T026

### Parallel Opportunities

- Phase 1: T001 ∥ T002 / Phase 2: T004 ∥ T005 ∥ T006, T007 ∥ T008
- Phase 5: T016 선행 [P] / Phase 6: T018 선행 [P] 후 T019 / Phase 7: T021 [P] 후 T022 / Phase 8: T024 선행 [P]

## Parallel Example: User Story 4

```text
# Foundational 완료 후:
Task: "IpOctetInput.tsx 생성 (T018)"   # FormModal과 독립
# 완료 후 T019(FormModal) → T020(페이지 연결)
```

## Implementation Strategy

**MVP = Phase 1~3 (T001~T013)**: 이관·회귀 확인 + 12컬럼 목록·링크 2종까지. 데모 가능.

**증분 순서**: Setup·Foundational(회귀 T010) → US1(MVP) → US2(종속 필터) → US3(선택 이원화·패널) → US4(생성) → [목록 Figma 대조 A1~A6] → US5(상세·이력) → US6(편집·삭제) → Polish.

## Notes

- 기존 파일 수정: `router.tsx`, `SubnetDetailPage.tsx`, subnet feature의 types/fixtures/subnetSearch(IP 제거), subnet IpAddressTable(asset 경로 — T002) — constitution V
- 이관(T002~T009)은 한 커밋으로 묶어 리뷰 가능하게 유지 권장

---

# Phase 2: API 연동 (2026-09-14 추가)

**Input**: spec.md Phase 2(FR-015~019·023·024 개정, FR-025~033, Clarifications 2026-09-10 Q1~Q5), plan.md Phase 2, contracts/api-contract.md, contracts/api-query-contract.md, data-model.md §Phase 2, api-ui-differences.md(IP-ADDRESS-API-UI-DIFF-001~022), research R-11~R-15, quickstart.md §C

Phase 1 태스크 T001~T030과 완료 체크는 그대로 보존한다. Phase 2 태스크는 T031부터 부여하며 사용자 지정 작업 순서(1 기반 확인 → 2 DTO·mapper·key → 3 종속 선택지 → 4 목록 → 5 패널·상세·이력 → 6 생성 → 7 편집 → 8 삭제 → 9 토스트·pending·선택 → 10 cache → 11 주석·문서 → 12 검증)를 Phase 10~21로 배치한다. 페이지 경로는 2026-09-10 폴더 재배치 후 기준(`src/pages/network/`).

**공통 규칙(Phase 2)**: 023 `apiClient`만 사용(토큰 미접촉), 조회는 TanStack Query·변경은 Mutation, 컴포넌트에 HTTP 금지, feature 간 import 금지(ip-address ↔ network-zone ↔ subnet, pages가 조합), API 오류 시 fixture fallback 금지, 계약에 없는 정책(IP 형식·순서·상한·중복·상태별 제한) 추측 금지, `/api/v1/ips*`·포트 삭제·할당 해제 호출 금지, 범위를 IP 배열로 전개 금지, DIFF 주석은 `// IP-ADDRESS-API-UI-DIFF-0NN: <요구> ↔ <계약> → <처리·제한>`. **실서버 변경 검증은 승인된 테스트 서브넷의 예약(RESERVED) IP로만, 할당 IP 편집·삭제 금지. 미지원·미검증 항목은 `[ ]` 유지.**

## Phase 10: 최신 Figma·Swagger·공통 기반 확인 (작업 순서 1)

- [X] T031 Swagger MCP 스냅샷·006 실측 대조·Figma 456-78069 `get_metadata` 비교 → `specs/007-ip-address/contracts/api-contract.md`, `api-ui-differences.md`, `research.md` R-11~R-15, spec Clarify Q1~Q5, plan/data-model/quickstart Phase 2 (2026-09-10 조사·clarify·plan 단계 완료)
- [X] T032 [FR-033] 구현 착수 직전 재확인(quickstart C0) — 2026-09-14 `/v3/api-docs` 재조회: 7 endpoint·스키마 동일, required 미추가. GET 실측은 브라우저 세션으로 수행(quickstart §C 실행 기록 C16).  — 백엔드 복구 후 `/v3/api-docs` 직접 재조회: `/network/ip-addresses*` 7개의 method·파라미터·스키마가 api-contract §0과 같은지, `ReserveIpRequest`·`UpdateIpRequest`에 required가 추가되지 않았는지 확인. ADMIN GET 실측: `GET /network/ip-addresses/{ipId}`(존재 id·`999999`·`abc`), `GET /network/ip-addresses/histories?subnetId=`(예약 IP가 있는 서브넷), `GET /network/ip-addresses?zoneId=&status=RESERVED`. 결과를 `quickstart.md` §C 상단 1줄 + `contracts/api-contract.md` §3에 기록. 변경 시 계약·DIFF를 먼저 갱신하고 보고. **변경 요청(POST/PUT/DELETE)은 실행하지 않는다**
- [X] T033 공통 기반 확인(코드 변경 없음) — `src/shared/api/index.ts`(`apiClient`·`ApiError`), `src/shared/notification/mutationToast.ts`(`mutationToast`·`toastMessages`·`success` 함수형·`status:'issue'`), `src/shared/api/historyMapper.ts`(`HistoryResponse`·`formatHistoryDateTime`), 005 `src/features/network-zone/hooks/useNetworkZoneQueries.ts useNetworkZonesQuery`, 006 `src/features/subnet/hooks/useSubnetQueries.ts useSubnetsQuery`·`api/subnetQueries.ts subnetKeys/RELATED_CACHE_KEYS`, 007 기존 `src/features/ip-address/api/*`·`hooks/useIpAddressQueries.ts`·`components/IpStatusBadge.tsx`·`SubnetIpAddressToolbar.tsx`를 열람해 확장 지점·시그니처 불변 대상(`useSubnetIpsQuery`·`ipKeys.bySubnet`·`mapIpRows`·`fetchIpsBySubnet`) 확정

## Phase 11: DTO·mapper·query key (작업 순서 2)

- [X] T034 [P] `src/features/ip-address/types/ipAddress.ts` 수정 — `IpSearchColumn = 'ip' | 'resource' | 'description' | null`(DIFF-006), `IpAddressFormValue.endOctets: [string,string,string,string]` 추가(DIFF-010), `IpListParams{zoneId?, subnetId?, status?: 'ALLOCATED'|'RESERVED', searchField?: 'IP'|'RESOURCE'|'DESCRIPTION', keyword?}`, `DeleteIpsResult{succeeded: IpAddressViewModel[]; failed: {target; error: unknown}[]}` 추가. 헤더 주석을 "서버 IpRow mapper 출력"으로 갱신(FR-024 개정). `ActivityLogViewModel.ipAddressId` 주석에 "서브넷 단위 응답이라 `''`"(DIFF-016)
- [X] T035 [P] `src/features/ip-address/api/ipAddressApi.ts` 확장 — `fetchIps(params: IpListParams, signal)`=`GET /api/v1/network/ip-addresses`(값 있는 키만 `params`로), `fetchIp(ipId, signal)`=`GET /{ipId}`, `reserveIp(body: ReserveIpRequest)`=`POST`(응답 `number`, 해석 안 함), `updateIp(ipId, body: UpdateIpRequest)`=`PUT /{ipId}`(응답 `IpRowResponse`), `deleteIp(ipId)`=`DELETE /{ipId}`, `fetchIpHistories(subnetId, signal)`=`GET /histories?subnetId=`(응답 `HistoryResponse[]`). DTO `ReserveIpRequest{subnetId: number; ipStart: string; ipEnd?: string; description: string}`, `UpdateIpRequest{description: string}`. 헤더에 DIFF-001·005·020 주석(`/ips*`·포트·구 `/network/ips*` 사용 금지, `list_5` 전체 동기화 부작용)
- [X] T036 [FR-031] `src/features/ip-address/api/ipAddressMapper.ts` 확장 — `mapIpRow(raw, field?)` 단건(`mapIpRows` 내부 재사용, 기존 규칙·DIFF-015 주석 유지), `toReserveIpRequest(input: ReserveIpInput): ReserveIpRequest`(`ReserveIpInput = {subnetId; description} & ({kind:'single'; ipStart} | {kind:'range'; ipStart; ipEnd})` — single은 `ipEnd` 생략, `subnetId: Number()`, 주소는 옥텟 `join('.')` trim. DIFF-009·010 주석: 검증 없음·배열 전개 없음), `mapIpHistories(raw: HistoryResponse[] | undefined): ActivityLogViewModel[]`(`user=performedBy`, `accessIp=clientIp`, `action`, `content=detail`, `result`, `description=null`, `startedAt/finishedAt=formatHistoryDateTime`, `ipAddressId=''`, 배열 아님 → `MappingError`. DIFF-016 주석). `mapIpRow`에 DIFF-003(creator 원문)·004(portGroupId null) 주석
- [X] T037 `src/features/ip-address/api/ipAddressQueries.ts` 확장 — `ipKeys.list(params: IpListParams)`→`['ip-addresses','list', params]`(값 없는 키 미포함 — 호출부가 정규화), `detail(ipId)`, `histories(subnetId)`(기존 `all`·`bySubnet` 유지), `IP_ID_PATTERN=/^\d+$/`(DIFF-002), `IpErrorKind`·`classifyIpError`·`ipErrorMessage(error, fallback?)` 확장(404 "존재하지 않는 IP 주소입니다." / 403 / 0 / MappingError / 4xx message / 기본 "IP 주소를 불러오지 못했습니다.", DIFF-018), `RELATED_CACHE_KEYS={ subnets: ['subnets'] }` + "006 `subnetKeys.all`과 동기화" 주석(DIFF-021). key에 정렬·페이지를 넣지 않는 사유(DIFF-005·007, R-15) 주석. 기존 "006 `RELATED_CACHE_KEYS.ipsBySubnet` 복제" 주석 유지

## Phase 12: 구역→서브넷 종속 선택지 (작업 순서 3, US2·US4)

- [X] T038 [US2] `src/features/subnet/hooks/useSubnetQueries.ts` 수정 — `useSubnetsQuery(zoneFilter: string | null, enabled = true)`에 선택적 `enabled` 인자 1개 추가(`enabled: enabled`, 기본값으로 006 호출부 무변경). DIFF-008 주석("007이 구역 미선택 시 호출 억제용"). 006 `pages/network/SubnetPage.tsx` 동작 무변경 확인
- [X] T039 [US2] `src/features/ip-address/components/IpAddressToolbar.tsx` 수정 — props `zonesLoading?`·`zonesError?`·`subnetsLoading?`·`subnetsError?`·`isRefreshing?` 추가: 구역 Select `isLoading/isError/isDisabled(zonesError)`+`description` "네트워크 구역을 불러오지 못했습니다."(006 SubnetToolbar 동일), 서브넷 Select `isDisabled = subnetOptions === null || subnetsError`, `isLoading=subnetsLoading`, 빈 옵션 placeholder "데이터가 존재하지 않습니다.", refresh `disabled={isRefreshing}`. `SEARCH_COLUMN_OPTIONS`에 `{value:'resource', label:'할당된 자원'}`(순서 IP 주소·할당된 자원·설명, 기본 'ip' 유지, DIFF-006). 선택 건수 옆 "현재 페이지 N건 선택" 안내 텍스트(props `selectedCount`·`selectedOnPageCount`, DIFF-019). DIFF-008 주석
- [X] T040 [US4] `src/features/ip-address/components/IpAddressFormModal.tsx` 수정(옵션 부분) — props `getSubnetOptions` 제거 → `subnetOptions: FilterOption[] | null`(현재 선택 구역분, null=구역 미선택)·`subnetsLoading?`·`subnetsError?`·`onChangeZone(zoneId | null)`(페이지가 모달 구역 상태를 알고 `useSubnetsQuery(modalZoneId, modalZoneId !== null)`로 옵션을 계산해 주입) 방식으로 전환. 구역 변경 시 `subnetOption=null` 초기화 유지(FR-015). edit 모드는 옵션 조회 불필요(T049 잠금). DIFF-008 주석. 이전 구역 응답 혼선은 구역별 query key로 해소됨을 주석에 명시(R-15)

## Phase 13: 목록·필터·검색·정렬·페이지네이션 (작업 순서 4, US1·US2)

- [X] T041 [US1] `src/features/ip-address/hooks/useIpAddressQueries.ts` 확장 — `COMMON` 옵션(retry·focus/reconnect off), `useIpsQuery(params: IpListParams)`(`ipKeys.list(params)`, `fetchIps`→`mapIpRows`, **`staleTime: Infinity`, `refetchOnMount: false`** — DIFF-005 동기화 부작용), `useIpQuery(ipId)`(`detail`, `enabled: IP_ID_PATTERN`, `initialData`는 `['ip-addresses','list']`·`['ip-addresses','by-subnet']` `getQueriesData` `find`, `staleTime 0`, DIFF-015), `useIpHistoriesQuery(subnetId, enabled)`(`histories`, `fetchIpHistories`→`mapIpHistories`, 패턴+enabled, DIFF-016). 기존 `useSubnetIpsQuery` 무변경
- [X] T042 [US1] *(R-15a 판정: 설치본 HeaderCheckbox는 전체 페이지 선택 → Checkbox+toggleAllPageRowsSelected로 보정)* `src/features/ip-address/components/IpAddressTable.tsx` 수정 — props `isLoading`·`isError`·`errorMessage?` → Table 전달, `emptyMessage` "등록된 IP 주소가 없습니다." / "검색 결과가 없습니다."(`searchApplied`) 유지, 마지막 페이지 보정(`pageIndex > lastPage`면 lastPage — 005 `NetworkZoneTable` 동일 파생), `getRowId = row.id`(서버 id 문자열, IP 문자열 아님 — DIFF-019 주석), `resourceType` 컬럼은 `resourceKind` 원문 표시 확인(006 DIFF-015). **HeaderCheckbox 선택 범위 검증**: 렌더에서 현재 페이지만 선택되는지 확인, 전체 페이지가 선택되면 `HeaderCheckbox` 대신 페이지 행 기준 토글로 보정(R-15a, DIFF-019 주석 + research R-15a 판정 기록). DIFF-018·022(할당 자원 링크 이동 없음) 주석
- [X] T043 [US2] `src/pages/network/IpAddressPage.tsx` 수정(조회·필터·선택 부분) — `IP_ADDRESS_FIXTURES`·`NETWORK_ZONE_FIXTURES`·`SUBNET_FIXTURES` import 제거 → `useNetworkZonesQuery()`(구역 옵션 `{value:String(id), label:name}`), `useSubnetsQuery(zoneFilter, zoneFilter !== null)`(서브넷 옵션 `{value:String(id), label:cidr}`), `listParams` 파생(`zoneId/subnetId/status('allocated'→'ALLOCATED','reserved'→'RESERVED')/searchField('ip'→'IP','resource'→'RESOURCE','description'→'DESCRIPTION')+keyword(trim 비면 둘 다 생략)`) → `useIpsQuery(listParams)`; `ipAddresses = isError ? [] : data ?? []`를 응답 zoneId/subnetId/status 교차 필터(DIFF-005); 정렬·페이지·전체 건수는 클라이언트(`matchesFilters` 클라이언트 검색 제거 — 서버 검색); **선택 규칙**: 필터·검색 조건 변경 핸들러에서 `setRowSelection({})`(Q3=B), 페이지 이동은 Table 내부라 유지(Q2), `activeRowId`는 응답 도착 후 `data.find` 없으면 해제(`useEffect` 또는 파생, `clearActiveIfFilteredOut` 제거 — DIFF-019); 새로고침 = 필터·검색·선택·작업 대상 초기화 + `refetch()`(DIFF-007, `isRefreshing=isFetching`); Table `isLoading/isError/errorMessage(ipErrorMessage)`; 툴바 `zonesLoading/zonesError/subnetsLoading/subnetsError/selectedOnPageCount` 전달. 헤더 DIFF-001·005·006·007·019 주석

**Checkpoint**: quickstart C1~C6·C8·C9 통과 → 목록 MVP(API) 데모 가능

## Phase 14: 하단 패널·상세·행위 이력 (작업 순서 5, US3·US5)

- [X] T044 [P] [US5] `src/features/ip-address/components/ActivityLogTable.tsx` 수정 — props `isLoading`·`isError`·`errorMessage?` → Table 전달, `emptyMessage` "행위 이력이 없습니다." / "검색 결과가 없습니다.". `src/features/ip-address/components/ActivityLogToolbar.tsx` 수정 — `isRefreshing?` → refresh `disabled`. DIFF-018 주석
- [X] T045 [US3] `src/features/ip-address/components/IpAddressBottomPanel.tsx` 수정 — Tabs 제어 상태(`value/onValueChange`, 006 SubnetBottomPanel 동일), props `renderHistoryTab: (ipAddress, active: boolean) => ReactNode` slot 추가(페이지가 주입 — 훅 직접 사용 금지), "IP 주소" 탭은 `EmptyTabContent` 유지(DIFF-017). 헤더 DIFF-016·017 주석
- [X] T046 [US5] `src/pages/network/IpAddressHistoryTab.tsx` 신규(pages 계층 — 상세·하단 패널 공용, 006 `SubnetIpAddressPanelTab` 동형) — props `subnetId`·`active`·`height`: `useIpHistoriesQuery(subnetId, active)`, 상단 안내문 1줄 "이 IP가 속한 서브넷의 IP 주소 행위 이력입니다."(텍스트, `text-[13px] text-gray-600`), `ActivityLogToolbar`(검색 컬럼 사용자/내용·refresh=`refetch`) + `ActivityLogTable`(`matchesActivityLogSearch` 클라이언트 검색, `isLoading={active && isPending}`, `isError`, `errorMessage(ipErrorMessage(error, '행위 이력을 불러오지 못했습니다.'))`, `grid` 고정 높이). **IP 주소 문자열 기본 검색어·추측 필터 금지**(Q4=A). DIFF-016 주석
- [X] T047 [US3] `src/pages/network/IpAddressPage.tsx` 수정(패널 부분) — `IpAddressBottomPanel`에 `renderHistoryTab={(ip, active) => <IpAddressHistoryTab key={ip.id} subnetId={ip.subnetId} active={active} height={260} />}` 주입. 하단 패널 상세 탭은 목록 데이터 `find` 재사용(요청 0건)
- [X] T048 [US5] `src/pages/network/IpAddressDetailPage.tsx` 수정(조회 부분) — fixture 3종 import 제거 → `useIpQuery(ipId ?? '')`: `IP_ID_PATTERN` 불일치 또는 404 → 기존 "존재하지 않는 IP 주소입니다."+목록 Link, 403 → "권한이 없어 조회할 수 없습니다."+목록 Link, 로딩 문구, 그 외 오류 → 문구+재시도 Button(`refetch`), 성공 → 기존 카드(`buildIpDetailItems`) (5상태, DIFF-002·015·018). 행위 이력 탭 = `<IpAddressHistoryTab subnetId={ipAddress.subnetId} active height={400} />`(기존 `ActivityLogTabContent` 대체, DIFF-016). 편집·삭제 연동은 T050·T054

**Checkpoint**: quickstart C7·C16(조회 부분) 통과

## Phase 15: 단일 생성·범위 생성 (작업 순서 6, US4)

- [X] T049 [US4] `src/features/ip-address/components/IpAddressFormModal.tsx` 수정(입력·제출 부분) — props `isSubmitting`·`onSubmit(value: IpAddressFormValue)` 추가(`action`은 `onSubmit`, 닫기는 성공 시 페이지가 수행), `endOctets` 상태 추가; **범위 모드**(`method==='range'`)에서 IP 주소 필드를 `IpOctetInput`(시작) + "~" 텍스트 + `IpOctetInput`(끝) 가로 배치(표준형 — Figma 미정의, DIFF-010 `미확정(디자인)` 주석), single 전환 시 끝 입력 비표시·값 유지; 필수 = 구역·서브넷·`octets` 4개 + (range면 `endOctets` 4개) 비어 있지 않음 **그 외 검증 없음**(Q5=A, DIFF-014 주석 "0~255·순서·상한·중복·IPv6 검증 코드 금지"); `buttonDisabled = isIncomplete || isSubmitting`, 요청 중 `onRequestClose`·취소 차단(FR-018). **edit 모드 잠금**(DIFF-011): 생성 방식 라디오 비표시, 구역·서브넷 Select `isDisabled` + IP 주소 `IpOctetInput` `disabled`(prop 추가 — native input `disabled`) + 안내 "생성 후 변경할 수 없습니다."(`text-[13px] text-gray-400`), 설명만 편집, buttonTitle "확인". 안내 배너·라디오·서브넷 placeholder 문구 유지. `src/features/ip-address/components/IpOctetInput.tsx`에 `disabled?: boolean` prop만 추가(동작 무변경, DIFF-014 주석)
- [X] T050 [US4] `src/features/ip-address/hooks/useIpAddressMutations.ts` 신규(일부) — `useReserveIp()`: `mutationFn: (input: ReserveIpInput) => reserveIp(toReserveIpRequest(input))`, `meta: mutationToast({ success: 'IP 주소가 예약되었습니다.', failure: toastMessages.failed('IP 주소 생성') })`, `onSuccess`: `invalidateQueries(ipKeys.all)` + `invalidateQueries(RELATED_CACHE_KEYS.subnets)`. 응답 정수 미해석(DIFF-009 주석). `useUpdateIp`·`useDeleteIps`는 T052·T053
- [X] T051 [US4] `src/pages/network/IpAddressPage.tsx` 수정(생성 부분) — 생성 모달 `onSubmit`: `method==='single'` → `{kind:'single', subnetId, ipStart: octets.join('.'), description}`, `'range'` → `{kind:'range', ..., ipEnd: endOctets.join('.')}`(단일/범위 payload 분리, DIFF-009·010), `reserveIp.mutate(input, { onSuccess: () => setFormModal(null) })`, 실패 시 모달·입력 유지(토스트는 025), `isSubmitting={reserveIp.isPending}`, 모달 구역 상태 `modalZoneId`로 `useSubnetsQuery(modalZoneId, modalZoneId !== null)` 옵션 주입(T040)

**Checkpoint**: quickstart C10~C12 통과(fetch 대체)

## Phase 16: 편집 및 서버 검증 오류 처리 (작업 순서 7, US6)

- [X] T052 [US6] `src/features/ip-address/hooks/useIpAddressMutations.ts` 확장 — `useUpdateIp(ipId)`: `mutationFn: (description: string) => updateIp(ipId, { description }).then(mapIpRow)`, `meta: mutationToast({ success: toastMessages.updated('IP 주소'), failure: toastMessages.failed('IP 주소 수정') })`, `onSuccess(updated)`: `setQueryData(ipKeys.detail(ipId), updated)` + `invalidateQueries(ipKeys.all)`. DIFF-011 주석("설명만 — 요청 스키마 `{description}`, 전체 교체 아님"). 서버 필드 오류 형태 미기재 → message 토스트까지(DIFF-013 주석)
- [X] T053 [US6] `src/pages/network/IpAddressPage.tsx`·`src/pages/network/IpAddressDetailPage.tsx` 수정(편집 부분) — 편집 진입 = 체크 선택 정확히 1건(목록) / 현재 IP(상세), `initialValue` = 최신 조회값(목록 항목/상세 응답) 프리필, `onSubmit(value) → updateIp.mutate(value.description, { onSuccess: () => 닫기 })`, 실패 시 모달·입력 유지, `isSubmitting`. ALLOCATED 행도 편집 시도 허용(Q1=A — 버튼 비활성 조건에 상태 미포함, DIFF-011 주석)

**Checkpoint**: quickstart C13·C17(편집) 통과

## Phase 17: 단일/다중 삭제와 부분 실패 처리 (작업 순서 8, US6)

- [X] T054 [US6] `src/features/ip-address/hooks/useIpAddressMutations.ts` 확장 — `useDeleteIps()`: `mutationFn: async (targets: IpAddressViewModel[]) => { for (const t of targets) { try { await deleteIp(t.id); succeeded.push(t) } catch (e) { failed.push({target: t, error: e}) } } if (succeeded.length === 0) throw failed[0].error; return {succeeded, failed} }`(**순차 1건씩, 첫 실패에서 중단하지 않음, 자동 재시도 없음**), `meta: mutationToast<DeleteIpsResult, IpAddressViewModel[]>({ success: (r) => r.failed.length === 0 ? (r.succeeded.length === 1 ? toastMessages.deleted('IP 주소') : `IP 주소 ${r.succeeded.length}건이 삭제되었습니다.`) : { status: 'issue', message: `IP 주소 ${r.succeeded.length + r.failed.length}건 중 ${r.failed.length}건 삭제에 실패했습니다. ${toUserErrorMessage(r.failed[0].error, '')}`.trim() }, failure: toastMessages.failed('IP 주소 삭제') })`, `onSuccess(r)`: 성공 건 `removeQueries(ipKeys.detail(id))`, `invalidateQueries(ipKeys.all)` + `invalidateQueries(RELATED_CACHE_KEYS.subnets)`. DIFF-012·013·021 주석("일괄 endpoint 없음 · `/ips*`·포트 삭제·할당 해제 대체 금지")
- [X] T055 [US6] `src/features/ip-address/components/IpAddressDeleteDialog.tsx` 수정 — props `isPending`·`onConfirm(targets)`·`hiddenCount: number`(현재 페이지에 표시되지 않는 선택 건수)·`hasAllocated: boolean` 추가; 본문 = 기존 첫 IP+건수 문구 + (`hiddenCount>0` → " 이 중 N건은 현재 페이지에 표시되지 않습니다.") + (`hasAllocated` → " 할당된 IP 주소는 서버가 삭제를 거부할 수 있으며, 삭제해도 자원의 IP 할당은 해제되지 않습니다."); `confirmButtonText={isPending ? '삭제 중…' : '삭제'}`, `onClickConfirm: () => { if (!isPending) onConfirm(targets); return false }`, `onClickClose`는 pending 중 무시(006 SubnetDeleteDialog 동형). DIFF-012 주석(Q1=A 문구 조건)
- [X] T056 [US6] *(변경: 비표시 건수 대신 대상 전 목록 표기 — Table이 페이지 행 모델을 노출하지 않음, R-15e)* `src/pages/network/IpAddressPage.tsx`·`IpAddressDetailPage.tsx` 수정(삭제 부분) — 목록: `deleteTargets`=체크 선택 전체(`ipAddresses` 전 페이지에서 id로 조회 — 현재 페이지 외 포함), `hiddenCount`=현재 페이지 행 id 집합에 없는 선택 수(Table 페이지 상태를 페이지가 알기 위해 `IpAddressTable`에 `onPageRowsChange(ids)` 콜백 또는 `pagination` 제어 상태 노출 — 최소 변경안 선택 후 R-15 추기), `hasAllocated`=대상 중 `status==='allocated'` 존재; `onConfirm → deleteIps.mutate(targets, { onSuccess: (r) => { 성공 건 rowSelection 제거; activeRowId가 성공 건이면 해제; r.failed.length === 0 ? setDeleteTargets(null) : setDeleteTargets(r.failed.map(f => f.target)) } })`(**성공 항목은 잔여 대상에서 제외 → 재삭제 방지**), 실패 시(전부 실패 reject) 다이얼로그 유지. 상세: 단건, 전부 성공 시 `navigate('/network/ip-address')`. DIFF-012·019 주석

**Checkpoint**: quickstart C14·C15·C17(삭제) 통과(fetch 대체)

## Phase 18: 공통 토스트·pending·선택 상태 정리 (작업 순서 9)

- [X] T057 토스트·pending 점검(코드 정리) — 3 mutation 모두 `meta: mutationToast` opt-in만 사용, 컴포넌트·페이지에 `showToast` 직접 호출 0건, inline 성공/실패 문구 0건, 성공 시에만 닫기·이동, 요청 중 `buttonDisabled`·닫기 차단·`return false` 가드 확인. 취소(Abort)·401은 025가 생략함을 주석으로 확인. 재조회 실패는 화면 오류 표시(저장 실패 표현 없음) 확인. DIFF-013 주석 위치 확정
- [X] T058 선택 상태 정리(코드 정리) — `IpAddressPage.tsx`: 선택 id = 서버 id 문자열(`getRowId`), 필터·검색 변경 → `{}`, 페이지 이동 → 유지, 새로고침 → `{}`, 삭제 성공 건 제거, 작업 대상 행은 체크와 독립·응답 후 해제, 편집 활성 = 정확히 1건. 툴바 "현재 페이지 N건 선택" 값 연결. DIFF-019 주석 위치 확정

## Phase 19: 005/006/007 cache 갱신 (작업 순서 10)

- [X] T059 cache 정합성 교차 확인 — 007 `RELATED_CACHE_KEYS.subnets=['subnets']`가 006 `subnetKeys.all` 리터럴과 같은지, 006 `RELATED_CACHE_KEYS.ipsBySubnet`이 007 `ipKeys.bySubnet` 리터럴과 같은지 확인. IP 변경 후 invalidate 대상이 `ipKeys.all`(목록 전 조건·detail·bySubnet)·`['subnets']`(006 목록·상세·byZone usedCount)만이고 `['network-zones']`는 포함하지 않음을 확인(DIFF-021). `useIpsQuery`가 `staleTime Infinity`라도 `invalidateQueries`로 활성 query가 재조회됨을 quickstart C11·C15·C20으로 검증

## Phase 20: 차이 주석·문서 갱신 (작업 순서 11)

- [X] T060 fixture 제거 — `src/features/ip-address/model/fixtures.ts` 삭제, 007 페이지 2개에서 마지막 참조가 사라진 뒤 `src/features/network-zone/model/fixtures.ts`·`src/features/subnet/model/fixtures.ts` 삭제(삭제 전 `grep -rn "model/fixtures" src` 0건 확인). 005·006 `types` 헤더 주석에 남은 fixture 언급 정리(DIFF-001). 커밋 메시지에 DIFF-001·005 DIFF-012·006 DIFF-001 참조
- [X] T061 DIFF 주석 전수 확인 — `grep -rn "IP-ADDRESS-API-UI-DIFF" src`가 api-query-contract §8 매트릭스의 위치를 모두 포함하는지, 각 주석이 `<요구> ↔ <계약> → <처리·제한>` 형식인지, 대응표에 없는 ID가 코드에 없는지 확인
- [X] T062 문서 갱신 — `api-ui-differences.md` "관련 코드 위치" 실제 경로 확정(T046 `IpAddressHistoryTab.tsx`, T056 페이지 상태 노출 방식 포함), `research.md` R-15a(HeaderCheckbox 범위)·R-15b(`ipEnd` 단일 처리 — C24 후)·R-15c(범위 입력 시각)·R-15d(get_5 오류 형태 — T032) 판정 기록, `spec.md` Phase 2 상태 "구현 완료"(C24 승인 대기 시 병기), `contracts/api-contract.md` §3에 T032 실측, 005 `specs/005-network-zone/api-ui-differences.md` DIFF-012·006 `specs/006-subnet/api-ui-differences.md` DIFF-001에 "fixture 삭제 완료(007 Phase 2)" 1줄

## Phase 21: 기능 검증·build·lint (작업 순서 12)

- [X] T063 `npm run lint` + `npm run build`(tsc -b) 오류 0건. `grep -rn "model/fixtures\|setTimeout\|/api/v1/ips" src` 0건(quickstart C22·C23)
- [X] T064 quickstart §C 실행 — C1~C9(조회·필터·선택: **구역 A→B 빠른 전환 시 서브넷 옵션 혼선 없음(C3)**, 페이지 이동 유지·필터 변경 초기화(C5·C2), HeaderCheckbox 범위(C6), 동일 IP 문자열·다른 id 2행 선택 충돌 없음 — fetch 대체로 서브넷 다른 같은 IP 2행 주입), C16(상세 직접 진입·`abc`·`999999`), C7·C16 행위 이력(서브넷 단위 + 안내문, 다른 자원 이력 미혼입 — `target` 값 기록), C18·C19(unknown 상태·권한·네트워크). 결과를 quickstart §C 실행 기록 표에 `[X]`/`[ ]`로 기록 — **미검증은 `[ ]` 유지**
- [X] T065 quickstart §C 변경 경로(fetch 대체) — C10(400 message → 입력 유지·요청 1건), C11(200 → 토스트 1회·invalidate), C12(범위 payload `ipStart`·`ipEnd` 구분, 단일은 `ipEnd` 없음), C13(편집 PUT `{description}`만·실패 시 입력 유지), C14(3건 중 1건 409 → 순차 3요청·실패 1건만 잔여·issue 토스트 1회·**성공 2건 재삭제 안 됨**), C15(전부 성공·페이지 보정), C20(006 서브넷 `usedCount` 갱신·IP 탭 재조회), C21(005 회귀). 토스트 중복 0건 확인
- [ ] T066 실서버 실제 변경 검증(C24) — **사용자 승인 후**, 승인된 테스트 서브넷에서 예약 생성(단일 1건·범위 2~3건) → 설명 편집 → 삭제 후 정리. `ipEnd` 단일 처리·범위 포함 여부·응답 정수 의미·중복/범위 밖/예약 불가 주소 오류 message를 api-contract §4·§E에 실측 추기. 할당 IP는 대상으로 쓰지 않는다. 미승인·미수행 시 `[ ]` 유지
- [X] T067 완료 보고 — 변경·신규·삭제 파일 목록, DIFF-001~022 반영 상태, R-15a~d 판정, `isDisabled` 예외 사용처(종속 서브넷 2곳 + 편집 잠금 + 옵션 오류) 보고(constitution I), 미검증·미확정 항목(§E, T066)

---

## Dependencies & Execution Order (Phase 2)

- **Phase 10** T032(백엔드 복구 필요) → T033. T032가 계약 변경을 발견하면 T034 이전에 계약·DIFF 갱신
- **Phase 11** T034 ∥ T035 → T036 → T037
- **Phase 12** T038 ∥ T039(T034 후) ∥ T040(T034 후)
- **Phase 13** T041(T037 후) → T042(T034 후, [P] 가능) → T043(T038~T042 후) — **`IpAddressPage.tsx` 공유 수정: T043·T047·T051·T053·T056은 순차**
- **Phase 14** T044 ∥ T045 → T046(T041·T044 후) → T047 → T048(T041·T046 후)
- **Phase 15** T049(T040 후) → T050(T036·T037 후, [P] 가능) → T051
- **Phase 16** T052 → T053 / **Phase 17** T054 → T055 → T056
- **Phase 18~19** 구현 전부 후 / **Phase 20** T060은 T043·T048 후(마지막 참조 제거 뒤) / **Phase 21** 전부 후, T066은 승인 후

### Parallel Opportunities (Phase 2)

- Phase 11: T034 ∥ T035 / Phase 12: T038 ∥ T039 ∥ T040 / Phase 14: T044 ∥ T045 / Phase 15: T049 ∥ T050

## Implementation Strategy (Phase 2)

**MVP(API) = Phase 10~13 (T031~T043)**: 재확인 + 조회 계층 + 종속 옵션 + 목록 서버 필터·검색·선택 규칙. 이 시점에 실서버 목록 데모 가능.

**증분 순서**: 패널·상세·이력(T044~T048) → 생성(T049~T051) → 편집(T052~T053) → 삭제(T054~T056) → 토스트·선택 정리(T057~T058) → cache(T059) → fixture 삭제·주석·문서(T060~T062) → 검증(T063~T067).

## Notes (Phase 2)

- 다른 feature 수정은 006 `useSubnetQueries.ts useSubnetsQuery(enabled)` 인자 1개와 fixture 2파일 삭제(문서화된 결정)만 — constitution V
- 백엔드가 연결 거부 상태면 T032·T064~T066은 진행 불가 — `[ ]` 유지하고 T034~T062(코드)는 계약 문서 기준으로 진행 가능. 단 T032 미완 상태로 구현을 마치면 완료 보고에 "계약 재확인 미수행"을 명시
