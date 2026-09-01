# Tasks: 네트워크 구역 관리 UI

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
