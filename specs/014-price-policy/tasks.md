# Tasks: 가격 정책 UI

**Input**: `specs/014-price-policy/` — spec.md(US1~US8) · plan.md · research.md · data-model.md · contracts/ui-contract.md · quickstart.md

**Tests**: 테스트 러너 없음(plan R-6) — 검증은 Phase 7의 quickstart 브라우저 시나리오 + lint/build.

**Organization**: 사용자 지정 7-Phase 구조. 각 task에 [USn] 라벨로 spec User Story를 매핑. [P] = 서로 다른 파일·선행 완료 시 병렬 가능.

**공통 규칙**: innogrid-ui로 해결되는 컴포넌트(Button/SearchInput/IconButton/Table/Modal/DateField/NumberField/AlertDialog/Tabs)를 직접 구현하는 task 없음 — 직접 구현은 R-4 확정 범위(semantic 가격 표 4곳, Excel asset 버튼)뿐. Figma 코드 복사 금지, 미검증 innogrid API 금지.

## Phase 1: 조사 (완료 — /speckit-plan 산출)

**Goal**: Figma·INNOGRID UI·선례 조사와 계약 확정

- [X] T001 Figma 3노드(목록 10:104015 / 생성 Modal 10:106006 / 상세 10:107057) 및 하위 영역(툴바·테이블·하단 패널·Modal 필드·상세 카드) 조사 — `specs/014-price-policy/research.md` R-1
- [X] T002 INNOGRID UI MCP + 설치본(@innogrid/ui@0.0.54) 타입 조사 — 숫자 입력·suffix 지원 확인: **NumberField(unit '원'·min·variant 'err') 채택**, Input 폴백 불필요 — `specs/014-price-policy/research.md` R-2/R-5
- [X] T003 research.md·ui-contract.md 작성 — `specs/014-price-policy/research.md`, `specs/014-price-policy/contracts/ui-contract.md`

---

## Phase 2: 모델과 repository (Foundational — 모든 US 차단)

**Goal**: 타입·fixture·CRUD repository·순수 함수 계층

**⚠️ CRITICAL**: Phase 3+ 시작 전 완료 필수

- [X] T004 타입 정의 — ResourceType union, ResourcePrice, CatalogPrice, PricePolicy(가격은 0 이상 정수 number·원·VAT 별도 주석), PricePolicyDraft(`number | null` 가격, `Date | null` 적용일), PricePolicyRepository 인터페이스 시그니처(data-model.md) in `src/features/price-policy/types/pricePolicy.ts`
- [X] T005 [P] 자원 3종·카탈로그 3종 항목 배열(FR-024 — API 교체 대비 분리, Figma 표기 그대로: Vcore·1 Core / 메모리·1 GB / 디스크·1 GB / Rocky catalog 01 / CentOS_7.9(기본OS) / RedHat8(64bit)) in `src/features/price-policy/mocks/priceItems.ts` (의존: T004)
- [X] T006 [P] 초기 정책 fixture — 11건 이상(페이지네이션 확인), 가격 다양(900 vs 1000 정렬 케이스)·적용일 `YYYY-MM-DD`(R-1d)·생성 일시 `YYYY-MM-DD HH:mm:ss`·값 없음("-" 표시) 케이스 포함 in `src/features/price-policy/mocks/pricePolicies.ts` (의존: T004, T005)
- [X] T007 repository 인터페이스 + fixture CRUD 구현 — module `let` 배열 + `Set<listener>` + emitChange(012 선례), listPolicies 참조 안정, createPolicy가 이름 `가격 정책 YYYY-MM-DD`·id `price-policy-${Date.now()}`·creator·createdAt 부여, updatePolicy는 적용일·가격만(이름 불변), removePolicy, subscribe in `src/features/price-policy/repository/pricePolicyRepository.ts` + `src/features/price-policy/repository/fixturePricePolicyRepository.ts` (의존: T004~T006)
- [X] T008 [P] 검증 순수 함수 — `isValidPrice`(정수·0 이상·유한 — null/음수/소수/NaN/Infinity false), `isDraftSubmittable`(적용일 non-null + 전 가격 유효) in `src/features/price-policy/model/pricePolicyValidation.ts` (의존: T004)
- [X] T009 [P] presentation formatter — `formatKrw`(천 단위 콤마, 문자열 통화 계산 금지), 값 없음 "-" 헬퍼, 날짜 표시 in `src/features/price-policy/model/pricePolicyPresentation.ts` (의존: T004)
- [X] T010 [P] 이름 부분 일치 검색(대소문자 무시) 순수 함수 in `src/features/price-policy/model/pricePolicySearch.ts` (의존: T004)
- [X] T011 [P] Excel 아이콘 asset 복사(011 원본) to `src/features/price-policy/assets/excel.svg`

**Checkpoint**: 타입·repository·순수 함수 준비 — UI 작업 시작 가능

---

## Phase 3: 목록 (US1 목록 · US2 검색 · US3 선택 · US8 새로고침)

**Goal**: `/billing/price-policy` 목록 화면 — 7컬럼 표·검색·정렬·클라이언트 페이지네이션·단일 선택·버튼 활성

**Independent Test**: fixture 목록 렌더, 원 단위·"-" 표시, 숫자/날짜 정렬, 검색 축소·첫 페이지 이동·0건 문구, Row 선택 강조·재클릭 유지, 선택 전 편집/삭제 비활성

- [X] T012 [US1] PricePolicyTable — innogrid Table + 7컬럼(이름·vCore (원)·메모리 (원)·디스크 (원)·적용일·생성자·생성 일시) 정의: 가격 accessorFn number·cell formatKrw, 날짜 accessorFn timestamp(표시 문자열 정렬 금지 FR-003), 값 없음 "-", 내부 useTableSort/useTablePagination(pageSize 10)·useClientPagination·getRowId, 고정 높이 grid 래퍼, pageResetKey→1페이지, emptyMessage 분기('가격 정책이 없습니다.'/'검색 결과가 없습니다.') in `src/features/price-policy/components/PricePolicyTable.tsx` (의존: T007, T009)
- [X] T013 [US1] PricePolicyToolbar — 생성(primary)·편집(secondary)·삭제(secondary, 미선택 시 disabled)·구분선·SearchInput(240, "검색어를 입력해주세요.")·우측 Excel asset 버튼(aria-label, no-op seam)·IconButton refresh in `src/features/price-policy/components/PricePolicyToolbar.tsx` (의존: T011)
- [X] T014 [US1] PricePolicyPage 골격 + 라우트 등록 — `useSyncExternalStore(repo.subscribe, repo.listPolicies)` 구독(주입 한 줄 `const pricePolicyRepository: PricePolicyRepository = fixturePricePolicyRepository`), 툴바+표 조립(`flex h-full flex-col gap-4 px-6 pb-6` — 005 선례), router.tsx `pageElements['/billing/price-policy']`+`pageHandles`(breadcrumb `CMP>미터링/빌링>가격 정책`) 각 1줄 in `src/pages/PricePolicyPage.tsx` + `src/app/router.tsx` (의존: T012, T013)
- [X] T015 [US2] 검색 wiring — 페이지 keyword 상태 → `matchesPricePolicySearch` 사전 필터 **useMemo**(tanstack pageIndex 리셋 방지 — R-3), 적용·초기화 시 pageResetKey 증가(FR-005), 0건 시 emptySearch 문구 in `src/pages/PricePolicyPage.tsx` (의존: T010, T014)
- [X] T016 [US3] 단일 Row 선택 — useTableSelection + `setRowSelectionKeepingCurrent`(재클릭 유지 — 013 선례, FR-006), Row 클릭은 선택만(이동 없음), `selectedPolicy` 파생 → 편집·삭제 활성, 검색 제외 시 useEffect 선택 해제(FR-009) in `src/pages/PricePolicyPage.tsx` (의존: T015)
- [X] T017 [US8] 새로고침·Excel seam wiring — refresh 클릭 시 검색·정렬·페이지·선택 초기화(toolbarKey/tableKey 재마운트 + `setRowSelection({})` — 011 패턴, FR-020), Excel named no-op `handleExportPricePolicyExcel` in `src/pages/PricePolicyPage.tsx` (의존: T016)

**Checkpoint**: 목록 단독 검증 가능(quickstart US1·US2 + US3 선택 부분) — **MVP**

---

## Phase 4: 하단 상세 (US3)

**Goal**: Row 선택 시 하단 패널(기본 정보·자원 가격·카탈로그 가격) + 상세 보기 이동

**Independent Test**: 선택 시 패널 3영역 표시, 상세 보기로 `/billing/price-policy/:policyId` 이동, 선택 해제 시 패널 닫힘

- [X] T018 [P] [US3] 자원 가격 조회 표 — semantic table(R-4: 42px 행·Figma border 토큰), 컬럼 자원 구분·단위·1시간당 가격 (원, VAT 별도), formatKrw in `src/features/price-policy/components/ResourcePriceTable.tsx` (의존: T009)
- [X] T019 [P] [US3] 카탈로그 가격 조회 표 — semantic table, 컬럼 카탈로그 이름·1시간당 가격 (원, VAT 별도) in `src/features/price-policy/components/CatalogPriceTable.tsx` (의존: T009)
- [X] T020 [US3] PricePolicyDetailContent(패널·상세 페이지 공용 — R-1c) — shared KeyValueTable(이름·적용일/생성자·생성 일시) + ResourcePriceTable + CatalogPriceTable in `src/features/price-policy/components/PricePolicyDetailContent.tsx` (의존: T018, T019)
- [X] T021 [US3] PricePolicyBottomPanel — Tabs(labels ['상세']) + absolute 우측 '상세 보기' Button(tertiary — 005 선례) → `navigate('/billing/price-policy/'+id)`(FR-008), 페이지에서 선택 시에만 렌더 in `src/features/price-policy/components/PricePolicyBottomPanel.tsx` + `src/pages/PricePolicyPage.tsx` 조립 (의존: T016, T020)

**Checkpoint**: US3 전체 검증 가능(상세 이동은 라우트 등록 T031 전까지 404 — Phase 6에서 완성)

---

## Phase 5: 생성/수정 Modal (US4 생성 · US6 수정)

**Goal**: create/edit 공용 Modal — 적용일 + 가격 6개, 검증 → buttonDisabled, repository 연결

**Independent Test**: Modal 열림(제목·포커스 트랩·이름 입력 없음), 기본 가격 0, 적용일 미입력·유효하지 않은 가격 시 버튼 비활성, 생성 시 임시 이름으로 추가+선택, 편집 프리필·즉시 반영, 닫으면 폼 초기화

- [X] T022 [US4] PriceInput — **NumberField** 얇은 래퍼: size 'small'·customSize width 140·unit '원'·min 0, onChange NaN→null 정규화, 유효하지 않으면 variant 'err', id+label 연결(FR-021). HTML input 신규 제작 금지 in `src/features/price-policy/components/PriceInput.tsx` (의존: T008)
- [X] T023 [P] [US4] ResourcePriceEditor — semantic 편집 표(자원 구분·단위·PriceInput 셀), RESOURCE_PRICE_ITEMS 파생 3행 in `src/features/price-policy/components/ResourcePriceEditor.tsx` (의존: T022)
- [X] T024 [P] [US4] CatalogPriceEditor — semantic 편집 표(카탈로그 이름·PriceInput 셀), CATALOG_ITEMS 파생 3행, 가격 컬럼 220px in `src/features/price-policy/components/CatalogPriceEditor.tsx` (의존: T022)
- [X] T025 [US4] PricePolicyFormModal — Modal size {width:720}·title '가격 정책 생성'/'가격 정책 편집'·buttonTitle '생성'/'확인'·subButton 취소(secondary), `{mode:'create'} | {mode:'edit'; target}` props, 적용일 라벨(13px SemiBold+빨간 필수 마크)+DateField(단일 date·placeholder YYYY-MM-DD·width 234·미입력 시 제출 불가), Draft 상태(create: 가격 0 시드 / edit: target 프리필·이름 필드 없음), `buttonDisabled = !isDraftSubmittable(draft)`(FR-012 — 과거 날짜·기간 충돌 검증 없음), 표 헤더에 '원, VAT 별도' 표기 in `src/features/price-policy/components/PricePolicyFormModal.tsx` (의존: T008, T023, T024)
- [X] T026 [US4] 생성 연결 — 페이지 `FormModalState | null` 조건 마운트(닫으면 폼 상태 폐기 — 005 선례), 생성 확정 → `createPolicy(draft)` → 새 정책 rowSelection 선택 + 하단 패널 표시(FR-013) in `src/pages/PricePolicyPage.tsx` (의존: T021, T025)
- [X] T027 [US6] 목록 편집 연결 — 편집 버튼 → FormModal(edit, 기존 적용일·가격 프리필) → `updatePolicy` → 구독 통지로 목록·하단 패널 즉시 반영(FR-016/017) in `src/pages/PricePolicyPage.tsx` (의존: T026)

**Checkpoint**: US4·US6(목록 측) 검증 가능

---

## Phase 6: 삭제/상세/라우팅 (US5 상세 페이지 · US7 삭제)

**Goal**: AlertDialog 삭제, 상세 페이지, `:policyId` 라우트

**Independent Test**: 다이얼로그 취소 무변화·확정 제거, 목록 삭제 → 선택·패널 초기화, 상세 직접 진입·미존재 id 안내, 상세 편집/삭제 동작·삭제 후 목록 이동

- [X] T028 [P] [US7] PricePolicyDeleteDialog — AlertDialog type 'error'·title '가격 정책 삭제'·confirmButtonText '삭제'·cancelButtonText '취소'·본문에 정책 이름 인용, `target === null → return null`(012 선례) in `src/features/price-policy/components/PricePolicyDeleteDialog.tsx` (의존: T004)
- [X] T029 [US7] 목록 삭제 wiring — 삭제 버튼 → 다이얼로그 → 확정 시 `removePolicy` + 선택·하단 패널 초기화(FR-018/019), 취소 무변화 in `src/pages/PricePolicyPage.tsx` (의존: T017, T028)
- [X] T030 [US5] PricePolicyDetailPage — `useParams().policyId` + useSyncExternalStore 구독 → `getPolicyById`(세션 내 수정 즉시 반영 — Edge Case), 편집·삭제(secondary) 버튼 + ContentCard('상세 정보') 안 PricePolicyDetailContent(FR-014), 미존재 id → 안내 문구 + 목록 Link(FR-015 — 011/005 Not Found 선례) in `src/pages/PricePolicyDetailPage.tsx` (의존: T020)
- [X] T031 [US5] 상세 라우트 등록 — `...leafRoutes` 뒤 `{ path: 'billing/price-policy/:policyId', element, handle: { breadcrumb: ['CMP','미터링/빌링','가격 정책','가격 정책 상세'], title: '가격 정책 상세' } }`(011 선례), LNB active는 useMenuActivation segment-prefix로 자동 유지 — 확인만 in `src/app/router.tsx` (의존: T030)
- [X] T032 [US6] 상세 편집 wiring — 상세 편집 버튼 → FormModal(edit) 재사용 → 저장 시 상세 화면 즉시 갱신(FR-016/017) in `src/pages/PricePolicyDetailPage.tsx` (의존: T025, T031)
- [X] T033 [US7] 상세 삭제 wiring — 상세 삭제 버튼 → 다이얼로그 → 확정 시 `removePolicy` + `navigate('/billing/price-policy')`(FR-019) in `src/pages/PricePolicyDetailPage.tsx` (의존: T028, T031)

**Checkpoint**: US1~US8 전 기능 완성

---

## Phase 7: 검증 (Polish & Cross-Cutting)

- [X] T034 quickstart.md US1~US8 브라우저 시나리오 전체 수행 — 키보드 Row 선택·버튼 조작(FR-022), 생성/수정/삭제 반영, **0원 입력 유효**, 음수/소수/빈 값/문자 입력 시 버튼 비활성, 검색(대소문자·첫 페이지·0건)과 정렬(900<1,000·날짜값), 상세 직접 진입·미존재 id, Excel no-op·새로고침 초기화, 네트워크 요청 0건 — `specs/014-price-policy/quickstart.md`
- [X] T035 Figma 3화면(10:104015/10:106006/10:107057) 최종 시각 대조·보정 — 툴바 구성·표 42px 행·가격 입력 140×28+'원'·Modal 720·상세 카드, 차이 발견 시 해당 컴포넌트 수정 (의존: T034)
- [X] T036 `npm run lint` + `npm run build`(tsc -b 포함) 무오류 확인, 완료 보고에 R-1d(적용일 date-only 결정)·semantic 표 직접 구현 사유(Complexity Tracking) 명시 (의존: T035)

---

## Dependencies & Execution Order

### Phase 의존

- Phase 1(완료) → **Phase 2가 모든 UI 작업 차단** → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7
- Phase 4는 T016(선택) 이후 시작 가능. Phase 5의 T022~T025는 Phase 4와 병렬 가능(파일 독립 — 단 T026 조립은 T021 이후). Phase 6의 T028·T030은 T020 이후 Phase 5와 병렬 가능(T029·T032·T033 wiring 제외).

### User Story 완성 시점

| US | 완성 task | 비고 |
|----|-----------|------|
| US1 목록 (P1) | T012~T014 | MVP |
| US2 검색 (P1) | T015 | |
| US3 선택·하단 상세 (P1) | T016 + T018~T021 (+T031 이동 완성) | |
| US4 생성 (P1) | T022~T026 | |
| US5 상세 페이지 (P1) | T030~T031 | |
| US6 수정 (P2) | T027 + T032 | |
| US7 삭제 (P2) | T028~T029 + T033 | |
| US8 Excel·새로고침 (P3) | T013(버튼) + T017 | |

### 병렬 예시

```text
# Phase 2 (T004·T007 사이):
T005 priceItems.ts | T006 pricePolicies.ts   → 이후 T008 | T009 | T010 | T011 동시

# Phase 4 진입 시:
T018 ResourcePriceTable | T019 CatalogPriceTable

# Phase 5 (T022 이후):
T023 ResourcePriceEditor | T024 CatalogPriceEditor

# Phase 6 진입 시:
T028 DeleteDialog | T030 DetailPage(T020 완료 가정)
```

## Implementation Strategy

1. **MVP** = Phase 2 + Phase 3(T012~T014): 목록 렌더·정렬·페이지네이션 단독 검증 후 진행.
2. 이후 Phase 순서대로 증분 — 각 Checkpoint에서 quickstart 해당 시나리오로 검증.
3. 같은 파일(PricePolicyPage.tsx / router.tsx)을 만지는 task는 [P] 없음 — 순차 실행.
4. 커밋 단위: Phase별 또는 논리 그룹별.
