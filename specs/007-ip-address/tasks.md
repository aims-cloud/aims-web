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
