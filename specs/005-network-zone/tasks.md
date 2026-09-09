# Tasks: 네트워크 구역 관리 UI

> Phase 1(T001~T028, 2026-08-31 완료)과 Phase 2 API 연동(T029~T065, 2026-09-09 추가)을 한 파일에 둔다. Phase 1 항목은 수정하지 않는다.

**Input**: Design documents from `/specs/005-network-zone/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 테스트 러너 미도입 프로젝트 — 자동 테스트 태스크 없음. 각 스토리의 검증은 quickstart.md의 수동 시나리오(B1~B7)와 정적 게이트(`npm run lint` / `npm run build`)로 수행한다.

**Organization**: spec.md의 US1~US6 기준. 각 스토리는 체크포인트에서 독립 검증 가능하다.

**공통 규칙** (모든 구현 태스크에 적용):
- innogrid-ui 컴포넌트만 사용, 미문서화 export 금지 (constitution I). 직접 구현 허용 3종은 research.md R-8에 한정
- Figma 임시 asset URL(`figma.com/api/mcp/asset/...`) 참조 금지 (R-10)
- 생성·편집·삭제 확정 시 데이터 불변, 성공 메시지·setTimeout 금지 (FR-018/026)
- Table `cell` 콜백 파라미터 타입 `{ row: TableRow<T> }` 명시 (R-2)

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

**Purpose**: feature 디렉터리 골격 (기존 프로젝트라 설정 작업 없음)

- [X] T001 `src/features/network-zone/{components,model,types}` 디렉터리 생성 및 plan.md Project Structure와 일치 확인 (hooks/·api/는 만들지 않음)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: 모든 스토리가 공유하는 타입·fixture. 이 단계 완료 전 스토리 착수 불가

- [X] T002 [P] `src/features/network-zone/types/networkZone.ts`에 `NetworkZoneViewModel`, `SubnetViewModel`, `NetworkZoneFormValue`, `SearchColumn('name'|'description'|null)` 타입 정의 — data-model.md 필드·규칙 그대로, API 계약 아님을 주석 1줄로 명시
- [X] T003 [P] `src/features/network-zone/model/fixtures.ts`에 `NETWORK_ZONE_FIXTURES` 12건(설명 null 2건 이상, 컬럼 구분 검색 키워드, 정렬 가능한 상이한 일시)·`SUBNET_FIXTURES` 5건(이용률 0/5/50/100% 근처, 서브넷 0건 구역 존재) 작성 — data-model.md Mock Fixture 규칙 준수, `as const` 아닌 명시 타입 배열

**Checkpoint**: `npm run build` 통과 — 스토리 착수 가능

---

## Phase 3: User Story 1 - 네트워크 구역 목록 확인 (Priority: P1) 🎯 MVP

**Goal**: 메뉴 진입 → 브레드크럼/제목 + 4컬럼 테이블(정렬·페이징·"-"·빈 상태)

**Independent Test**: quickstart B1 — LNB 클릭으로 목록 12건이 페이징·정렬과 함께 표시

- [X] T004 [US1] `src/features/network-zone/components/NetworkZoneTable.tsx` 생성 — Table + `useTableSort` + `useTablePagination({pageIndex:0,pageSize:10})`, `useClientPagination`, `getRowId=row.id`, 컬럼 이름/설명/생성 일시/수정 일시(전 컬럼 정렬), 설명 null→"-" cell 렌더, `emptyMessage`/`emptySearchMessage` 문구 구분. 참조 패턴: `src/features/network-topology/components/TopologyTable.tsx`
- [X] T005 [US1] `src/pages/NetworkZonePage.tsx` 생성 — fixture를 NetworkZoneTable에 전달, 레이아웃 `flex h-full flex-col gap-4 px-6 pb-6` + 테이블 래퍼 `grid min-h-0 flex-1` (Table 가상 스크롤 높이 확정, 참조: `src/pages/NetworkTopologyPage.tsx:28`)
- [X] T006 [US1] `src/app/router.tsx` 수정 — `pageElements['/network/zone'] = <NetworkZonePage/>`, `pageHandles['/network/zone'] = { breadcrumb:['CMP','네트워크','네트워크 구역'], title:'네트워크 구역' }` (menuTree는 수정하지 않음 — 리프 기존재)

**Checkpoint**: quickstart B1 + A1/A3/A5 통과 → MVP 데모 가능

---

## Phase 4: User Story 2 - 검색과 필터 (Priority: P2)

**Goal**: 검색 컬럼 Select + SearchInput + 새로고침으로 목록 좁히기

**Independent Test**: quickstart B2 — 키워드·컬럼 한정 검색, 검색 결과 없음 문구, 새로고침 초기화

- [X] T007 [US2] **[R-11b 선행 확인]** 설치본 `node_modules/@innogrid/ui/dist/components/table/type.d.ts`의 `globalFilterFn?: FilterFnOption<T>` 시그니처로 컬럼 한정 검색 구현 가능 여부 확인 — 불가하면 페이지에서 데이터 사전 필터링으로 전환하고 그 경우 empty 문구 분기(검색어 유무로 `emptyMessage` 내용 교체)를 T009에 반영, 결정을 research.md R-11b에 1줄 추기
- [X] T008 [US2] `src/features/network-zone/components/NetworkZoneToolbar.tsx` 생성 — 좌측: 생성(primary)/편집/삭제(secondary, `selectedZone` null이면 disabled) Button + 구분선 + 검색 컬럼 Select(`customSize={{width:140}}`, options 이름/설명, placeholder "선택해주세요.") + SearchInput(`customSize={{width:260}}`, placeholder "검색어를 입력해주세요.", onSearch 확정) / 우측: IconButton `icon="refresh"`. 클릭 핸들러는 props로 위임(후속 스토리에서 연결). 참조: `src/features/network-topology/components/TopologyToolbar.tsx`
- [X] T009 [US2] `src/pages/NetworkZonePage.tsx` 수정 — `searchColumn`/`searchKeyword` 상태 추가, T007 결정 방식으로 NetworkZoneTable에 검색 적용(`globalFilter`+`globalFilterFn` 또는 사전 필터링), 새로고침 시 검색·선택 상태 초기화

**Checkpoint**: quickstart B2 + A2 통과 (US1 회귀 없음)

---

## Phase 5: User Story 3 - 행 선택과 하단 패널 (Priority: P2)

**Goal**: 단일 선택 하이라이트 + 하단 탭 패널(상세 탭 key-value) + 상세 보기 버튼

**Independent Test**: quickstart B3 — 행 클릭 → 패널 표시·편집/삭제 활성, 선택 소실 시 해제

- [X] T010 [P] [US3] `src/features/network-zone/components/KeyValueTable.tsx` 생성 — **직접 구현(R-8 확인 완료)**: `rows: {label,value}[][]`(행당 좌/우 2쌍), 라벨 160px SemiBold gray-900·값 Medium gray-600, 행 42px, 상하 `#CFCFCF`·행간 `#F2F2F2` 테두리 (Figma `1:47994` 기준, Tailwind만 사용)
- [X] T011 [P] [US3] `src/features/network-zone/components/EmptyTabContent.tsx` 생성 — 내용 미정의 탭용 빈 상태 안내 1개 컴포넌트 (문구: "표시할 데이터가 없습니다." 수준의 중립 안내)
- [X] T012 [US3] `src/features/network-zone/components/NetworkZoneBottomPanel.tsx` 생성 — Tabs(`labels: ['상세','서브넷','네트워크 인터페이스','행위 이력']`, 상세 탭=KeyValueTable로 이름/설명/생성자/생성 일시/수정자/수정 일시, 나머지=EmptyTabContent), "상세 보기" tertiary Button은 래퍼 `relative` + `absolute right-0 top-0` 배치(R-5 결정), `onClickDetail(zone)` 호출
- [X] T013 [US3] `src/pages/NetworkZonePage.tsx` 수정 — `rowSelection`/`setRowSelection`을 NetworkZoneTable에 연결(단일 선택, `useMultiSelect` 미설정), `selectedZone` 파생 + 검색 결과에서 선택 행 소실 시 선택 해제, 하단 패널 조건부 렌더, 툴바 `selectedZone` 연결(편집/삭제 활성화), 상세 보기 → `useNavigate`로 `/network/zone/${zone.id}` 이동(라우트는 US5에서 등록 — 등록 전에는 PlaceholderPage/404 허용을 체크포인트에 명시)

**Checkpoint**: quickstart B3(6번 상세 이동은 US5 후 재확인) + A4/A6 통과

---

## Phase 6: User Story 4 - 네트워크 구역 생성 (Priority: P2)

**Goal**: 생성 모달(이름 필수 검증, 확정 시 닫힘만)

**Independent Test**: quickstart B4 — 비활성→활성 전환, 확정/취소/X 모두 목록 불변·메시지 없음

- [X] T014 [US4] `src/features/network-zone/components/NetworkZoneFormModal.tsx` 생성 — Modal(`size={{width:480}}`, `title` mode별 "네트워크 구역 생성"/"네트워크 구역 편집", `action`→`onClose()`만, `buttonTitle` "생성"/"확인", `buttonDisabled = name.trim()===''`, `subButton` 취소, `onRequestClose`) + 이름 라벨 행(텍스트 `*` red 필수 표시 — 선례 `TopologyCreateModal.tsx` 방식) + Input(placeholder "네트워크 구역 이름을 입력해주세요.") + 설명 라벨 + Textarea(placeholder "설명을 입력해주세요."). `mode:'create'|'edit'`·`initialValue?` props로 편집 재사용 대비(edit 연결은 US6)
- [X] T015 [US4] `src/pages/NetworkZonePage.tsx` 수정 — `formModal` 상태(`{mode:'create'}|{mode:'edit';target}|null`) 추가, 툴바 생성 버튼 → create 모드 오픈, `isOpen && <NetworkZoneFormModal/>` 조건부 마운트로 재오픈 시 입력 초기화 보장

**Checkpoint**: quickstart B4 + A7 통과

---

## Phase 7: User Story 5 - 네트워크 구역 상세 (Priority: P3)

**Goal**: 상세 라우트 + 기본 정보 카드 + 서브넷 탭(7컬럼·IP 이용률·툴바)

**Independent Test**: quickstart B6 — 상세 진입·새로고침 유지·미존재 zoneId 안내·서브넷 0건 빈 상태

- [X] T016 [US5] **[R-11a 선행 확인]** `src/features/navigation/hooks/useMenuActivation.ts` 매칭 로직 열람 — `/network/zone/:zoneId`에서 "네트워크 구역" 메뉴 활성이 유지되는지 확인, 안 되면 prefix 매칭 최소 수정(변경 파일·이유를 research.md R-11a에 1줄 추기하고 완료 보고에 포함)
- [X] T017 [P] [US5] `src/features/network-zone/components/ContentCard.tsx` 생성 — **직접 구현(R-8 확인 완료)**: 헤더 44px(제목 SemiBold 14px, 하단 `#E8E8E8` 테두리) + 본문 `p-5`, 카드 테두리 `#DEDEDE` `rounded-md` (Figma `1:44271` 기준, Tailwind만 사용)
- [X] T018 [P] [US5] `src/features/network-zone/components/SubnetTable.tsx` 생성 — Table 7컬럼: 서브넷(CIDR)/IP 주소 범위/IP 주소 이용/기본 게이트웨이/설명/생성 일시/수정 일시(전 컬럼 정렬, null→"-"), IP 주소 이용 cell = 상단 라벨 행("`{ipUsed} / {ipTotal}`" gray-300 좌측 + "`{pct}%`" gray-600 우측) + `<Progress value={pct} color="#0066FF" customSize={{height:4,width:'100%'}}/>` (pct=round(used/total×100)), `useClientPagination`·검색·빈 상태는 NetworkZoneTable과 동일 구조
- [X] T019 [P] [US5] `src/features/network-zone/components/SubnetToolbar.tsx` 생성 — 생성(secondary·활성)/편집·삭제(secondary·disabled) Button + 구분선 + 검색 컬럼 Select + SearchInput + 우측 IconButton `icon="excel"`·`icon="refresh"` (Figma `1:44317`). 서브넷 생성/편집/삭제/excel은 **UI 노출까지만**(핸들러 no-op 금지 — 버튼은 disabled이거나 refresh처럼 실동작만 연결; 활성인 생성 버튼은 클릭 시 아무 UI도 열지 않으므로 disabled로 두고 사유 주석 1줄) — spec FR-022
  - **구현 정정(analyze I1 해소)**: 생성 버튼은 Figma·spec US5-4·quickstart A9대로 **활성 + 핸들러 미연결(표시 전용)**으로 구현 — 표시 전용 활성 버튼은 TopologyToolbar 편집/삭제와 동일한 기존 선례(FR-022 "UI 노출까지만"과 정합)
- [X] T020 [US5] `src/pages/NetworkZoneDetailPage.tsx` 생성 — `useParams().zoneId`로 fixture 조회: 존재 시 편집/삭제 secondary Button 행 + ContentCard("상세 정보", KeyValueTable 6필드) + 하단 Tabs(`['서브넷','네트워크 인터페이스','행위 이력']`, 서브넷 탭=SubnetToolbar+SubnetTable(zoneId 필터)+검색 상태, 나머지=EmptyTabContent); 미존재 시 안내 문구 + 목록(`/network/zone`) Link. 편집/삭제 버튼 활성 상태로 렌더하되 핸들러 연결은 US6
- [X] T021 [US5] `src/app/router.tsx` 수정 — children에 `{ path:'network/zone/:zoneId', element:<NetworkZoneDetailPage/>, handle:{ breadcrumb:['CMP','네트워크','네트워크 구역','상세'], title:'네트워크 구역 상세' } }` 1건 추가 (leafRoutes 자동 파생 구조는 변경하지 않음 — R-9)

**Checkpoint**: quickstart B6(1~4·5·6·7) + A8/A9/A10 통과, B3-6(상세 이동) 재확인

---

## Phase 8: User Story 6 - 편집·삭제 확인 UI (Priority: P3)

**Goal**: 편집 모달(프리필) + 삭제 확인 AlertDialog — 확정 시 닫힘만

**Independent Test**: quickstart B5 — 프리필·필수 검증·확정/취소 후 목록 불변

- [X] T022 [P] [US6] `src/features/network-zone/components/NetworkZoneDeleteDialog.tsx` 생성 — AlertDialog 직접 렌더(R-6: Provider 훅 미사용): `isOpen={target!=null}`, `title` "네트워크 구역 삭제", children에 `target.name` 포함 확인 문구, `confirmButtonText` "삭제"·`cancelButtonText` "취소", `onClickConfirm`/`onClickClose` 모두 `onClose()`만 호출
- [X] T023 [US6] `src/pages/NetworkZonePage.tsx` 수정 — 툴바 편집 버튼 → `formModal={mode:'edit', target:selectedZone}`(FormModal에 `initialValue` 전달·프리필), 삭제 버튼 → `deleteTarget=selectedZone`, NetworkZoneDeleteDialog 렌더
- [X] T024 [US6] `src/pages/NetworkZoneDetailPage.tsx` 수정 — 상세 화면 편집/삭제 버튼에 동일한 FormModal(edit)·DeleteDialog 연결 (대상 = 현재 zone)

**Checkpoint**: quickstart B5 통과 (목록·상세 양쪽), 전 스토리 기능 완성

---

## Phase 9: Polish & Cross-Cutting

**Purpose**: 정적 게이트·전 시나리오 검증·문서 정리

- [X] T025 `npm run lint` 및 `npm run build` 실행 — 오류 0건까지 수정 (typecheck 스크립트 없음, build의 tsc -b가 타입 게이트)
- [X] T026 quickstart.md B7 금지 사항 스팟 체크 — `src/features/network-zone`·관련 페이지에서 `figma.com/api/mcp/asset`(0건), `setTimeout`(0건), 성공 토스트/메시지(0건) 확인
- [X] T027 `npm run dev`로 quickstart.md A1~A10 시각 대조 + B1~B6 상호작용 전 항목 수행 — Figma Dev Mode 나란히 비교, 차이 항목은 quickstart 합격 기준대로 기록. R-11c(Tabs small 스타일)도 이 단계에서 판정
- [X] T028 완료 보고 작성 — 변경 파일 목록, R-11a/b/c 확인 결과, 직접 구현 3종의 대응 컴포넌트 부재 확인 문구(constitution I 보고 의무), 시각 차이 잔여 항목

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 → 2**: T001 후 T002/T003 (T002·T003은 서로 [P])
- **Phase 2 → 3+**: T002·T003 완료가 전 스토리의 전제
- **스토리 간**: US1 → US2 → US3 → US4 순차 권장(모두 `NetworkZonePage.tsx`를 수정하므로 같은 파일 충돌 — 병렬 불가). US5는 US1(테이블 패턴)·US3(KeyValueTable T010, EmptyTabContent T011) 산출물 재사용 → US3 이후 착수. US6은 US4(FormModal)·US3(선택)·US5(상세 페이지 T024) 이후
- **Phase 9**: 전 스토리 완료 후

### 주의: 스토리 독립성 예외 (명시)

- US3의 "상세 보기" 이동(T013)은 US5의 라우트(T021) 전까지 미등록 경로 — 체크포인트에서 B3-6만 유보
- US5의 편집/삭제 버튼(T020)은 US6(T024) 전까지 핸들러 미연결 — 체크포인트에서 B5는 US6 후 검증
- FormModal(T014)은 edit 모드 props를 처음부터 갖추지만 연결은 T023 — 파일 재수정 최소화 목적

### Parallel Opportunities

- Phase 2: T002 ∥ T003
- Phase 5: T010 ∥ T011 (이후 T012)
- Phase 7: T017 ∥ T018 ∥ T019 (T016 확인은 독립 선행 가능, 이후 T020)
- Phase 8: T022는 T023 전 [P] 선행 가능

## Parallel Example: User Story 5

```text
# T016 확인 후, 컴포넌트 3건 동시 착수:
Task: "ContentCard.tsx 생성 (T017)"
Task: "SubnetTable.tsx 생성 (T018)"
Task: "SubnetToolbar.tsx 생성 (T019)"
# 완료 후 T020 → T021
```

## Implementation Strategy

**MVP = Phase 1~3 (T001~T006)**: 메뉴 진입·목록·정렬·페이징까지. 이 시점에 데모 가능.

**증분 순서**: MVP → US2(검색) → US3(선택·패널) → US4(생성) → [중간 검증: 목록 화면 Figma 대조 A1~A7] → US5(상세) → US6(편집·삭제) → Polish. 각 체크포인트에서 quickstart 해당 절 수행 후 다음 단계 진행.

## Notes

- 전 태스크가 신규 파일 또는 `NetworkZonePage/NetworkZoneDetailPage/router` 3개 기존·신규 파일 수정에 한정 — constitution V
- 커밋 단위: 스토리 체크포인트별 권장

---

# Phase 2: API 연동 (2026-09-09 추가)

**Input**: spec.md Phase 2(FR-026 개정·FR-027~033, Clarifications 2026-09-09), plan.md Phase 2, contracts/api-contract.md, contracts/api-query-contract.md, data-model.md §Phase 2, api-ui-differences.md(DIFF-001~018), quickstart.md §C

Phase 1 태스크 T001~T028과 완료 체크는 그대로 보존한다. Phase 2 태스크는 T029부터 부여하며, 사용자 지정 작업 순서(1 기반 확인 → 2 DTO·mapper·key → 3 목록 → 4 하단 패널·상세 → 5 CRUD Mutation → 6 하위 탭 조회 → 7 토스트·오류·pending → 8 cache·삭제 후 처리 → 9 차이 주석 → 10 검증)를 Phase 10~19로 배치한다.

**공통 규칙(Phase 2)**: 023 `apiClient`만 사용(토큰·헤더 미접촉), 조회는 TanStack Query, 컴포넌트에 HTTP 금지, API 오류 시 fixture fallback 금지, 실측에 없는 필드·정책 추측 금지, DIFF 주석은 `// NETWORK-ZONE-API-UI-DIFF-0NN: <요구> ↔ <계약> → <처리·제한>` 형식으로 api-ui-differences.md와 동일 ID. **변경 API가 없는 항목(생성·편집·삭제·토스트 적용)은 구현하지 않고 `[ ]`로 남긴다.**

## Phase 10: 기반 확인 (작업 순서 1)

- [X] T029 Swagger MCP·실서버 실측·Figma 439-78069 비교 → `specs/005-network-zone/contracts/api-contract.md`, `api-ui-differences.md`, `research.md` R-12~R-15 기록 (2026-09-09 조사·clarify·plan 단계에서 완료)
- [X] T030 [FR-033] (2026-09-09 재확인: zones GET 4개·변경 API 없음·전용 서브넷 endpoint 403 유지 — quickstart §C 기록) 구현 착수 직전 재확인 — Swagger `list-api-endpoints`에서 `network/zones` 관련 path가 GET 4개인지, `POST/PUT/DELETE`가 추가되지 않았는지, `GET /network/zones/{id}/subnets`가 여전히 403인지 확인해 결과를 `specs/005-network-zone/quickstart.md` §C 상단에 1줄 기록. 변경이 있으면 구현 전에 api-contract.md·DIFF-002/005를 갱신하고 사용자에게 보고
- [X] T031 공통 기반 확인 — `src/shared/api/index.ts` export(`apiClient`·`ApiError`·`isAbortError`), `src/shared/notification/mutationToast.ts` export(`mutationToast`·`toastMessages`), 022 `src/features/virtual-server-group/api/vsgQueries.ts`의 `shouldRetry`·`GROUP_ID_PATTERN` 패턴을 열람해 재사용 대상을 확정(코드 변경 없음)

## Phase 11: DTO·mapper·query key (작업 순서 2)

- [X] T032 [P] `src/features/network-zone/api/networkZoneApi.ts` 생성 — `ZoneResponse`·`InterfaceResponse` DTO(전 필드 optional, api-contract §1·§3 키 그대로), `fetchZones(signal)`=`GET /api/v1/network/zones`, `fetchZone(zoneId, signal)`=`GET /api/v1/network/zones/{encodeURIComponent(zoneId)}`, `fetchZoneInterfaces(zoneId, signal)`. `apiClient.get<T>`만 사용. 파일 헤더에 DIFF-001, `fetchZoneInterfaces`에 DIFF-009 주석
- [X] T033 [P] `src/features/subnet/api/subnetApi.ts` 생성 — `SubnetResponse` DTO(api-contract §2), `fetchSubnets({ networkId }, signal)`=`GET /api/v1/network/subnets` params `{networkId}`. 주석에 DIFF-005(`/network/zones/{id}/subnets` 403 대체, 복구 시 교체 지점) 병기
- [X] T034 `src/features/network-zone/api/networkZoneMapper.ts` 생성 — `MappingError(field, reason)`(022 동형), `requireId`(정수→String)·`requireString`·`stringOrEmpty`·`formatServerDateTime`(ISO→로컬 `YYYY-MM-DD HH:mm:ss`, 파싱 불가 원문, 빈 값 `''`), `mapZone(raw, field)`→`NetworkZoneViewModel`(description `undefined|null|''`→`null`; `subnetCount`·`interfaceCount` 미매핑), `mapZones`, `mapInterfaces`→`ZoneInterfaceViewModel[]`(datacenter null 보존). DIFF-011·013·017 주석
- [X] T035 `src/features/subnet/api/subnetMapper.ts` 생성 — `mapSubnets(raw, networkId)`→`SubnetViewModel[]`: `id/zoneId` String, `zoneId !== networkId` 행 제외(DIFF-005), `ipRange = first && last ? \`${first} ~ ${last}\` : ''`(DIFF-006), `ipUsed=usedCount`·`ipTotal=totalHosts`(숫자 아니면 MappingError), `usagePercent`는 숫자면 그대로 보존(선택 필드), 날짜 변환은 T034와 동일 규칙 — 포맷터는 022 동형으로 feature 내 헬퍼에 둔다(공통화는 별도 정리 작업, constitution V)
- [X] T036 [P] `src/features/network-zone/types/networkZone.ts` 수정 — `ZoneInterfaceViewModel { id; deploymentZone; networkName; openstackNetworkId; datacenter: string|null }` 추가, 파일 헤더 "API 계약 아님" 주석을 "Phase 2: contracts/api-contract.md DTO의 mapper 출력"으로 갱신
- [X] T037 [P] `src/features/subnet/types/subnet.ts` 수정 — `SubnetViewModel`에 `usagePercent?: number`(서버 제공 시) 선택 필드 추가, 주석에 DIFF-006. fixture는 미지정
- [X] T038 `src/features/network-zone/api/networkZoneQueries.ts` 생성 — `zoneKeys{all,list,detail(id),interfaces(id)}`(api-query-contract §2, 검색·정렬·페이지 미포함 사유 DIFF-014 주석), `ZONE_ID_PATTERN=/^\d+$/`(DIFF-011), `shouldRetry`(401/403/404·MappingError 미재시도, 그 외 1회), `ZoneErrorKind`·`classifyZoneError`·`zoneErrorMessage`(§4 문구, DIFF-016)
- [X] T039 [P] `src/features/subnet/api/subnetQueries.ts` 생성 — `subnetKeys{all, byZone(zoneId)}`, `shouldRetry`(동일 규칙, `MappingError`는 subnetMapper의 것)

**Checkpoint**: `npx tsc -p tsconfig.app.json --noEmit` 통과. 아직 화면 변경 없음

## Phase 12: 목록·검색·정렬·페이지네이션 (작업 순서 3, US1·US2)

- [X] T040 [US1] `src/features/network-zone/hooks/useNetworkZoneQueries.ts` 생성 — `COMMON={retry:shouldRetry, refetchOnWindowFocus:false, refetchOnReconnect:false}`, `useNetworkZonesQuery()`(`zoneKeys.list`, `fetchZones→mapZones`), `useNetworkZoneQuery(zoneId)`(`enabled: ZONE_ID_PATTERN.test`, `initialData: () => queryClient.getQueryData(zoneKeys.list)?.find(z=>z.id===zoneId)`, `staleTime:0`), `useZoneInterfacesQuery(zoneId, enabled)`. 헤더에 DIFF-018(mutation 대기) 주석
- [X] T041 [US1] `src/features/network-zone/components/NetworkZoneTable.tsx` 수정 — props `isLoading?: boolean`·`isError?: boolean`·`errorMessage?: string` 추가해 innogrid Table `isLoading`/`isError`/`errorMessage`로 전달. 기존 `emptyMessage` 분기(데이터 없음/검색 결과 없음) 유지. DIFF-014·016 주석
- [X] T042 [US1] `src/pages/NetworkZonePage.tsx` 수정 — `NETWORK_ZONE_FIXTURES` import 제거 → `useNetworkZonesQuery()`; `zones = data ?? []`; 검색 필터·정렬·페이지는 기존 클라이언트 로직 유지(`matchesZoneSearch`), 전체 건수 = 필터 결과 길이(FR-030); Table에 `isLoading={isPending}`·`isError`·`errorMessage={zoneErrorMessage(error)}`; 오류 시 `rowSelection={}`. 파일 헤더 DIFF-001 주석
- [X] T043 [US2] `src/pages/NetworkZonePage.tsx`·`src/features/network-zone/components/NetworkZoneToolbar.tsx` 수정 — 새로고침 = 검색·선택 초기화 + `refetch()`; 툴바 `isRefreshing` prop으로 refresh IconButton 비활성(요청 중 중복 방지). DIFF-015 주석

**Checkpoint**: quickstart C1·C2·C4·C12·C13 통과 → MVP(실서버 목록) 데모 가능

## Phase 13: 하단 패널·상세 조회 (작업 순서 4, US3·US5)

- [X] T044 [US3] `src/pages/NetworkZonePage.tsx` 수정 — `selectedZone = zones.find(id)`(query 데이터 기준), 재조회·검색 후 소실 시 `setRowSelection({})`, 하단 패널은 목록 항목 그대로 전달(추가 요청 없음, FR-031). `src/features/network-zone/components/NetworkZoneBottomPanel.tsx` 서브넷·네트워크 인터페이스 탭은 빈 상태 유지 + DIFF-008 주석, 행위 이력 탭 문구 "행위 이력 API가 제공되지 않아 표시할 수 없습니다." + DIFF-004 주석
- [X] T045 [US5] [FR-028] `src/pages/NetworkZoneDetailPage.tsx` 수정 — `NETWORK_ZONE_FIXTURES`·`SUBNET_FIXTURES` import 제거. `zoneId` 패턴 불일치 → 요청 없이 기존 미존재 안내(DIFF-011). `useNetworkZoneQuery(zoneId)`로 4상태 분기: 로딩 문구 / `classifyZoneError==='not-found'` 미존재 안내+목록 링크 / `'forbidden'` 권한 문구+목록 링크 / 그 외 오류 문구+"다시 시도"(`refetch`) 버튼 / 성공 시 ContentCard+KeyValueTable(`createdBy/updatedBy` 그대로, FR-029). DIFF-016 주석
- [X] T046 [US5] `src/pages/NetworkZoneDetailPage.tsx` — 편집·삭제 Button `disabled` + 사유 텍스트(툴바와 동일 문구, T049와 통일). `formModal`·`deleteTarget` 상태·모달 렌더는 유지(항상 null). DIFF-002 주석

**Checkpoint**: quickstart C3·C6(상세 진입 요청 수)·C10·C11 통과

## Phase 14: 생성·편집·삭제 Mutation (작업 순서 5, US4·US6) — **계약 부재, 구현 보류**

- [X] T047 [US4] **[2026-09-09 오후 Swagger 갱신본에서 POST 확인 → 구현]** `POST /api/v1/network/zones` 계약이 Swagger에 추가되면: `src/features/network-zone/hooks/useNetworkZoneMutations.ts`에 `useCreateZone`(`meta: mutationToast({success: toastMessages.created('네트워크 구역'), failure: toastMessages.failed('네트워크 구역 생성')})`, 성공 시 `zoneKeys.list` invalidate + `detail(id)` setQueryData), 폼 검증을 서버 required·길이 계약에 맞게 조정, `NetworkZoneFormModal` 생성 모드 연결·`isSubmitting`·실패 시 입력 유지. 계약 확인 전에는 `[ ]` 유지(api-query-contract §6)
- [X] T048 [US6] **[2026-09-09 오후 Swagger 갱신본에서 PUT/DELETE 확인 → 구현]** `PUT/PATCH`·`DELETE /api/v1/network/zones/{id}` 계약 추가 시: `useUpdateZone`(편집 모달 열기 전 `useNetworkZoneQuery` 최신값 프리필, 전체 교체면 전 필드 보존)·`useDeleteZone`(성공 시 `detail/interfaces/byZone(id)` remove + `list` invalidate, 하위 자원 존재 오류는 서버 message 토스트, 연쇄 삭제 금지 DIFF-003, 삭제 후 `pageIndex > lastPage`면 보정, 선택·패널 정리), `NetworkZoneDeleteDialog` `onClickConfirm` `return false`. 계약 확인 전 `[ ]` 유지
- [X] T049 [US4] [US6] `src/features/network-zone/components/NetworkZoneToolbar.tsx` 수정 — 생성·편집·삭제 Button `disabled` 고정 + 우측 안내 텍스트 "생성·편집·삭제 API가 아직 제공되지 않습니다."(Clarify 2026-09-09 Q1=A). 클릭 핸들러 props는 유지(연결 시 재활성). `NetworkZoneFormModal.tsx`·`NetworkZoneDeleteDialog.tsx` 헤더에 DIFF-002·003 "유지·미연결" 주석

**Checkpoint**: quickstart C5 통과(모달 미오픈, 요청 0건)

## Phase 15: 서브넷·확정된 하위 탭 조회 (작업 순서 6, US5)

- [X] T050 [P] [US5] `src/features/subnet/hooks/useSubnetQueries.ts` 생성 — `useZoneSubnetsQuery(zoneId, enabled)`(`subnetKeys.byZone`, `fetchSubnets({networkId: zoneId})→mapSubnets(raw, zoneId)`, `enabled && /^\d+$/`), COMMON 옵션 동일
- [X] T051 [P] [US5] `src/features/subnet/components/SubnetTable.tsx` 수정 — `isLoading?`·`isError?`·`errorMessage?` 선택 props 추가(006 화면은 기본값으로 무영향). `src/features/subnet/components/IpUsageIndicator.tsx` 수정 — `usagePercent` prop(선택)이 있으면 `Math.floor` 후 0~100 보정해 사용, 없으면 기존 `ipUsagePercent(used,total)`; `total<=0` → 0%; `Number.isSafeInteger(total)` 아니면 라벨은 원문 문자열. DIFF-006 주석
- [X] T052 [US5] `src/pages/NetworkZoneDetailPage.tsx` `SubnetTabContent` 수정 — `useZoneSubnetsQuery(zoneId, activeTab==='서브넷')`, 검색은 클라이언트(`matchesSubnetSearch`) 유지, 새로고침 = 검색 초기화 + `refetch()`, Table에 로딩·오류 전달, 빈 배열 "서브넷이 없습니다."(정상). `SubnetTabToolbar`는 생성·편집·삭제·excel 비활성 유지 + DIFF-010 주석(`src/features/subnet/components/SubnetTabToolbar.tsx`)
- [X] T053 [US5] [FR-032] `src/features/network-zone/components/ZoneInterfaceTable.tsx` 생성 — innogrid Table 표준형 4컬럼(배포영역/네트워크 이름/OpenStack 네트워크 ID/데이터센터, null·''→"-"), `useTableSort`·`useTablePagination(pageSize 10)`·`useClientPagination`, `getRowId=id`, `isLoading/isError/errorMessage`, `emptyMessage` "네트워크 인터페이스가 없습니다.", 툴바 없음. 헤더에 DIFF-009(Clarify Q2=B, 디자인 미정·임시 표) 주석
- [X] T054 [US5] `src/pages/NetworkZoneDetailPage.tsx` — 네트워크 인터페이스 탭에 `useZoneInterfacesQuery(zoneId, activeTab==='네트워크 인터페이스')` + `ZoneInterfaceTable` 연결(고정 높이 래퍼 `grid h-[400px]`, 서브넷 탭과 동일). 행위 이력 탭 `EmptyTabContent` 문구 "행위 이력 API가 제공되지 않아 표시할 수 없습니다." + DIFF-004 주석. 탭 전환은 `Tabs` `onValueChange`로 활성 탭 상태를 페이지가 소유(지연 조회용)

**Checkpoint**: quickstart C7·C8·C9·C14·C15 통과

## Phase 16: 공통 토스트·오류·pending (작업 순서 7)

- [X] T055 오류·pending 처리 점검 — 목록·상세·서브넷·인터페이스 4개 조회의 로딩(`isPending`)·오류(`zoneErrorMessage`) 표시가 api-query-contract §4 매트릭스와 일치하는지 코드 검토, `refetch` 중 새로고침 버튼 비활성 확인. 권한(403)·미존재(404)·네트워크(0)·서버(5xx)·계약(MappingError) 5분류 문구 확인
- [X] T056 **[연동]** 공통 Mutation 토스트 적용 — 변경 mutation이 없어 적용 대상 없음. T047/T048 구현 시 `meta: mutationToast` 선언으로 연결하고 inline 완료·실패 문구를 추가하지 않는다(`.claude/rules/api.md` "Mutation 결과 토스트"). 계약 확인 전 `[ ]` 유지, DIFF-018

## Phase 17: cache 갱신·삭제 후 선택/페이지 처리 (작업 순서 8)

- [X] T057 조회 cache 정책 확정 — `staleTime` 기본(0)·자동 refetch 차단(COMMON)·목록→상세 `initialData` 동작을 브라우저에서 확인(상세 보기 이동 시 `zones/{id}` 1건만 추가). 다른 구역 간 캐시 혼선 없음(`detail(id)`·`byZone(id)`·`interfaces(id)` 키 분리) 확인
- [X] T058 **[구현: NetworkZoneTable pageIndex 파생 보정 + 삭제 성공 시 선택 해제]** 삭제 후 처리 — 삭제 API 도입 시 T048 내 규칙(관련 key remove + list invalidate, 선택·패널 정리, 마지막 페이지 보정)을 `src/pages/NetworkZonePage.tsx`에 구현하고 quickstart에 "마지막 행 삭제 후 페이지 보정" 시나리오 추가. 계약 확인 전 `[ ]` 유지

## Phase 18: 차이 주석과 문서 연결 (작업 순서 9)

- [X] T059 `src/features/network-zone/model/fixtures.ts` 헤더 주석 갱신 — "005 운영 경로 미사용. 006 Phase 1(`pages/SubnetPage.tsx`·`SubnetDetailPage.tsx`)이 구역 옵션으로 소비 중 → 006 Phase 2에서 제거" + DIFF-012. fallback 용도 import 금지 명시
- [X] T060 DIFF 주석 교차 확인 — `grep -rn "NETWORK-ZONE-API-UI-DIFF" src`로 api-query-contract §7 매트릭스(001~006·008~016·018)의 각 ID가 코드에 1회 이상 존재하고, 코드에만 있는 ID가 없는지 확인. 누락은 추가, 구현 중 발견한 새 차이는 `api-ui-differences.md`에 019부터 새 ID로 추가 후 코드 주석
- [X] T061 문서 갱신 — `api-ui-differences.md` "관련 코드 위치" 열을 실제 경로로 확정, `spec.md` Phase 2 상태를 "구현 완료(조회)"로, `contracts/api-contract.md`에 T030 재확인 결과 반영

## Phase 19: 기능 검증·build·lint (작업 순서 10)

- [X] T062 `npm run lint`·`npm run build` 0 오류. `src/features/network-zone`·`src/pages/NetworkZone*`에서 `fixtures` import 0건 확인(quickstart C17·C18)
- [X] T063 quickstart §C 실행 기록 — 실서버(확인된 테스트 환경) 조회 시나리오 C1~C11·C16, fetch 대체로 C12~C15 수행 결과를 `specs/005-network-zone/quickstart.md` "실행 기록(2026-MM-DD)"에 기록. 검증 항목: 목록·상세 데이터 일치(같은 id 6필드 동일), 직접 상세 URL 접근, 검색 조건과 전체 건수 일치(필터 결과 길이), null·빈 설명 "-"·일시 로컬 변환, IP 사용률 0·누락·정밀도, API 실패 시 fixture fallback 없음(오류 표시), 토스트 미표시(mutation 없음). **미검증 항목은 `[ ]` 유지**
- [X] T066 [US5] [FR-035] 행위 이력 탭 연동(사용자 지시 2026-09-09, DIFF-004) — `api/networkZoneApi.ts fetchZoneHistories`·`HistoryResponse`, `mapHistories`→`ZoneHistoryViewModel`, `zoneKeys.histories`, `useZoneHistoriesQuery`, `components/ZoneHistoryTable.tsx`(8컬럼 임시 표), 상세 페이지 탭 연결, 편집 성공 시 histories invalidate, 삭제 시 remove
- [X] T067 [US3] [FR-035] 하단 패널 행위 이력 탭 연동(사용자 요구 2026-09-09, DIFF-008 개정) — `NetworkZoneBottomPanel.tsx`에 Tabs 제어 상태 + `HistoryPanelTab`(`useZoneHistoriesQuery` 탭 활성 시, `ZoneHistoryTable` 재사용, 고정 높이 260px)
- [X] T064 **[fetch 대체로 UI 검증 완료 — quickstart C19~C25; 실서버 실제 변경(C24)은 승인 대기로 `[ ]` 별도 유지]** 변경 계열 검증 — 생성/수정 실패 시 입력 보존, 하위 자원 존재 시 삭제 오류 안내, 마지막 행 삭제 후 페이지 보정, 성공/실패 토스트 중복 없음. 변경 API 도입·확인된 테스트 대상 승인 후 수행. 계약 확인 전 `[ ]` 유지
- [ ] T068 실서버 실제 생성→편집→삭제 검증(C24) — 사용자 승인 후 테스트 구역으로 수행·정리
- [X] T065 완료 보고 — 연동한 기능·API, AI 판단 변경(DIFF-002·005·006·009·011·012·014)과 근거, DIFF 주석 파일 위치, 미지원·미확정(생성·편집·삭제·행위 이력·전용 서브넷 endpoint 403·nullable), 검증 결과·미검증 항목

## Dependencies (Phase 2)

- Phase 10(T030·T031) → Phase 11(T032·T033·T036·T037·T039 병렬 → T034·T035 → T038) → Phase 12(T040 → T041 ∥ T042 → T043) → Phase 13(T044 ∥ T045 → T046) → Phase 14(T049만 실행, T047·T048 대기) → Phase 15(T050 ∥ T051 ∥ T053 → T052 → T054) → Phase 16(T055; T056 대기) → Phase 17(T057; T058 대기) → Phase 18(T059 ∥ T060 → T061) → Phase 19(T062 → T063 → T065; T064 대기)
- 006 파일 수정(T033·T035·T037·T039·T050·T051)은 006 화면 동작을 바꾸지 않는 선택 props·신규 파일에 한정한다.

## Implementation Strategy (Phase 2)

- MVP = Phase 10~12(실서버 목록·검색·새로고침). 이후 상세(13) → 버튼 비활성(14-T049) → 하위 탭(15) → 점검·문서(16~18) → 검증(19).
- 완료 처리 규칙: T047·T048·T056·T058·T064는 **변경 API 계약이 Swagger에 확인된 뒤에만** 진행·체크한다. T063은 실행 기록이 문서에 남은 뒤 체크한다. 인증정보·토큰은 어디에도 기록하지 않는다.
