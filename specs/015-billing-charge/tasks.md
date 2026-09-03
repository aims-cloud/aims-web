# Tasks: 청구 금액 UI

**Input**: `specs/015-billing-charge/` — spec.md(US1~US12) · plan.md · research.md · data-model.md · contracts/ui-contract.md · quickstart.md

**Tests**: 테스트 러너 없음(plan R-7) — 검증은 Phase 9의 quickstart 브라우저 시나리오 + lint/build.

**Organization**: 사용자 지정 9-Phase 구조. 각 task에 [USn] 라벨로 spec User Story를 매핑. [P] = 서로 다른 파일·선행 완료 시 병렬 가능.

**공통 규칙**: innogrid-ui로 해결되는 컴포넌트(Button/SearchInput/IconButton/Select/DateField/Tabs/Table/NumberField/Textarea/FileInput/Modal/AlertDialog/LineChart)를 직접 구현하는 task 없음 — 직접 구현은 R-4 확정 범위(청구서 semantic 표 2개·문서 카드·상태 텍스트 셀·Excel/PDF asset 버튼)뿐. Figma 코드 복사·미검증 innogrid API·권위값 재계산 금지(R-6).

## Phase 1: 조사 (완료 — /speckit-plan 산출)

**Goal**: Figma·INNOGRID UI·선례 조사와 계약 확정

- [X] T001 Figma 4노드(목록 10:108733 / 청구서 10:111216 / 상세 26:79216 / 보정 Modal 26:80104) 및 하위 영역 조사, 충돌 2건 판정(상세 페이지 보정 영역·확정 버튼 더미) — `specs/015-billing-charge/research.md` R-1
- [X] T002 INNOGRID UI MCP + 설치본(@innogrid/ui@0.0.54) 조사 — **DateField type 'month'**(기본 YYYY-MM), **NumberField unit/min/variant**(014 재사용), **FileInput files/onAddFile/onDeleteFile/onError/extensions**, LineChart+CHART_COLORS(@innogrid/ui/charts), Table **data-skip-row-click** 런타임 검증 — `specs/015-billing-charge/research.md` R-2
- [X] T003 research.md·ui-contract.md 작성 — `specs/015-billing-charge/research.md`, `specs/015-billing-charge/contracts/ui-contract.md`

---

## Phase 2: 타입과 fixture (Foundational — 모든 US 차단)

**Goal**: 타입·fixture 3종·CRUD repository·순수 함수 계층

**⚠️ CRITICAL**: Phase 3+ 시작 전 완료 필수

- [X] T004 타입 정의 — BillingStatus union, BillingCharge(권위값 usageAmount/vatAmount/finalAmount 주석 — R-6), BillingAdjustment(direction union·amount>0 정수), BillingAttachment(localFile 포함), Invoice(summary·departmentRows·detailRows·history), BillingAdjustmentDraft, BillingChargeRepository 시그니처(data-model.md) in `src/features/billing-charge/types/billingCharge.ts`
- [X] T005 [P] 청구 fixture — 12건 이상(월 2종 이상·배포영역 다양·미확정/확정 혼재·900 vs 1000 정렬 케이스·값 없음 "-" 케이스), billingMonth `YYYY-MM` in `src/features/billing-charge/mocks/billingCharges.ts` (의존: T004)
- [X] T006 [P] 보정 fixture — chargeId별 증액/감액·첨부 유/무(메타만, downloadUrl 없음)·사유 검색 케이스, 0건 청구 포함 in `src/features/billing-charge/mocks/billingAdjustments.ts` (의존: T004)
- [X] T007 [P] 청구서 fixture — chargeId별 summary(권위값)·부서별 행(2건+)·상세 내역 행·12개월 history, **내역/history 빈 청구 1건**(FR-020) in `src/features/billing-charge/mocks/invoices.ts` (의존: T004)
- [X] T008 repository 인터페이스 + fixture 구현 — listCharges(참조 안정)/getChargeById/getInvoice/confirmCharge(상태만·이미 확정 no-op)/createAdjustment(id·createdAt 부여, File→BillingAttachment 변환)/updateAdjustment(기존 첨부 유지 규칙)/removeAdjustment/subscribe, module `let`+emitChange(012/014 패턴), **권위값 필드 절대 불변**(R-6) in `src/features/billing-charge/repository/billingChargeRepository.ts` + `src/features/billing-charge/repository/fixtureBillingChargeRepository.ts` (의존: T004~T007)
- [X] T009 [P] presentation — `formatKrwUnit`(천 단위+'원', 값 없음 "-"), `signedAmount`/`sumSignedAmounts`, 상태 라벨(미확정/확정), `toMonthTimestamp`(YYYY-MM 정렬), 청구서 제목용 월 표기(`2026년 2월`) in `src/features/billing-charge/model/billingChargePresentation.ts` (의존: T004)
- [X] T010 [P] 필터 — `matchesBillingChargeFilter(charge, month, keyword)`: 월 일치 AND 배포영역 부분 일치(대소문자 무시), 빈 조건은 통과 in `src/features/billing-charge/model/billingChargeFilters.ts` (의존: T004)
- [X] T011 [P] 검증 — `isValidAdjustmentAmount`(정수·>0 — 0원 불허, 서버 규칙 대비 분리), `isAdjustmentDraftSubmittable`(유효 금액+사유 non-empty), 사유 부분 일치 검색 함수 in `src/features/billing-charge/model/billingAdjustmentValidation.ts` (의존: T004)
- [X] T012 [P] asset 복사 — excel.svg(014 원본) + pdf.svg(012 integrated-report assets 확인, 부재 시 Figma 10:111216에서 다운로드) to `src/features/billing-charge/assets/` (research R-3)

**Checkpoint**: 타입·repository·순수 함수 준비 — UI 작업 시작 가능

---

## Phase 3: 청구 목록 (US1 목록 · US2 필터/검색 · US4 청구서 이동)

**Goal**: `/billing/charge` 목록 — 8컬럼 표·월+검색 AND·타입 정렬·클라 페이지네이션·단일 선택·청구서 보기 분리

**Independent Test**: quickstart US1·US2·US4 — 금액 '원' 셀·"-"·숫자/월 정렬·AND 필터·첫 페이지·선택 유지/해제·청구서 보기 클릭 시 선택 불변

- [X] T013 [US1] BillingChargeTable — Table 8컬럼: 배포영역·청구 년월(accessorFn toMonthTimestamp)·이용/보정/부가세/실 청구 금액(accessorFn number — 보정은 sumSignedAmounts, cell formatKrwUnit)·상태(라벨 텍스트)·청구서 상세 보기(**enableSorting false**, 셀에 `data-skip-row-click` 래퍼 + '청구서 보기' Button secondary·small → onClickInvoice(charge) — R-2 문자열 하드코딩), 내부 useTableSort/useTablePagination(useClientPagination·pageSize 10)·getRowId·pageResetKey·emptyMessage 분기('청구 금액이 없습니다.'/'검색 결과가 없습니다.') in `src/features/billing-charge/components/BillingChargeTable.tsx` (의존: T008, T009)
- [X] T014 [US1] BillingChargeToolbar — 좌측 '청구 금액 확정'(primary, `confirmDisabled` prop — wiring은 T031) · DateField(type 'month' — repo 첫 사용, 렌더 확인) · 구분선 · SearchInput(240) / 우측 Excel asset 버튼(aria-label '청구 금액 Excel 내보내기', named no-op) + IconButton refresh in `src/features/billing-charge/components/BillingChargeToolbar.tsx` (의존: T012)
- [X] T015 [US1] BillingChargePage 골격 + 리프 라우트 등록 — useSyncExternalStore 구독(주입 한 줄), 툴바+고정 높이 grid 표 조립(`flex h-full flex-col gap-4 overflow-y-auto px-6 pb-6` — 014 선례), router.tsx `pageElements['/billing/charge']`+`pageHandles`(breadcrumb `CMP>미터링/빌링>청구 금액`) 각 1줄 in `src/pages/BillingChargePage.tsx` + `src/app/router.tsx` (의존: T013, T014)
- [X] T016 [US2] 필터 wiring — `month: Date | null`+`keyword` 상태 → matchesBillingChargeFilter AND 사전 필터 useMemo(013 교훈), 조건 변경 시 pageResetKey(FR-007), 선택 제외 시 useEffect 해제(FR-008), 새로고침(월·검색·정렬·페이지·선택 초기화 — toolbarKey/tableKey 재마운트) in `src/pages/BillingChargePage.tsx` (의존: T010, T015)
- [X] T017 [US3] 단일 Row 선택 — useTableSelection + setRowSelectionKeepingCurrent(재클릭 유지 — FR-009, 014 패턴), selectedCharge 파생 in `src/pages/BillingChargePage.tsx` (의존: T016)
- [X] T018 [US4] 청구서 보기 이동 wiring — onClickInvoice → `navigate('/billing/charge/'+id+'/invoice')`, 클릭이 Row 선택을 바꾸지 않음을 확인(data-skip-row-click — FR-014) in `src/pages/BillingChargePage.tsx` (의존: T017)

**Checkpoint**: 목록 단독 검증 가능 — **MVP** (청구서 라우트는 T041 전까지 404)

---

## Phase 4: 하단 패널 (US3 상세 탭 · US8 금액 보정 목록)

**Goal**: 선택 시 상세/금액 보정 탭 패널 — 기본 탭 상세, Row 변경 시 초기화, 보정 목록 독립 상태

**Independent Test**: quickstart US3·US8 — 패널 표시/기본 탭/초기화, 보정 컬럼·signed 정렬·사유 검색·파일 "-"/다운로드·선택 전 편집/삭제 비활성

- [X] T019 [P] [US3] BillingChargeSummary — shared KeyValueTable(**fullWidthLastRow** — 상태 행) 배포영역/청구 년월·이용 금액/보정 금액(sumSignedAmounts)·부가세/실 청구 금액·상태(하단 탭·상세 페이지 공용) in `src/features/billing-charge/components/BillingChargeSummary.tsx` (의존: T009)
- [X] T020 [P] [US8] BillingAdjustmentTable — Table 3컬럼: 금액(accessorFn signedAmount·cell 부호 표기 formatKrwUnit)·사유·파일(**enableSorting false** — spec 우선 R-1e-3, 첨부 있으면 `data-skip-row-click` 래퍼 + '다운로드' Button(no-op seam — FR-034), 없으면 "-"), 내부 훅+useClientPagination+고정 높이+pageResetKey, 단일 선택 in `src/features/billing-charge/components/BillingAdjustmentTable.tsx` (의존: T008, T009)
- [X] T021 [US8] BillingAdjustmentToolbar — 생성(primary)·편집·삭제(secondary — 보정 미선택 시 disabled, **`mutationDisabled` prop이면 생성 포함 전체 비활성** — FR-025 잠금 준비) · 구분선 · SearchInput(사유) / 우측 IconButton refresh in `src/features/billing-charge/components/BillingAdjustmentToolbar.tsx` (의존: T004)
- [X] T022 [US8] BillingAdjustmentPanel — 공용 패널(하단 탭·상세 페이지): 자체 보정 selection(keepingCurrent)·검색·pageResetKey·refreshKey(AlarmHistoryPanel 선례), 사유 사전 필터, Modal/삭제 다이얼로그 로컬 상태 자리(연결은 T025~T028), `charge` prop + `mutationDisabled = charge.status === 'confirmed'` in `src/features/billing-charge/components/BillingAdjustmentPanel.tsx` (의존: T011, T020, T021)
- [X] T023 [US3] BillingChargeBottomPanel + 조립 — Tabs(labels ['상세','금액 보정'], 기본 첫 탭=상세) + absolute 우측 '상세 보기' Button(tertiary) → `/billing/charge/:chargeId`(FR-013), 페이지에서 선택 시에만 **`key={selectedId}`로 렌더**(Row 변경 시 상세 탭 복귀·보정 상태 초기화 — FR-010) in `src/features/billing-charge/components/BillingChargeBottomPanel.tsx` + `src/pages/BillingChargePage.tsx` (의존: T017, T019, T022)

**Checkpoint**: US3·US8 검증 가능

---

## Phase 5: 금액 보정 CRUD (US9 생성 · US10 편집 · US11 삭제 · US12 파일)

**Goal**: 보정 생성/편집/삭제 Modal·다이얼로그 + repository 연결

**Independent Test**: quickstart US9~US12 — 방향/금액/사유 검증·0원 불허·프리필·즉시 반영·삭제 후 선택 초기화·파일 메타 유지

- [X] T024 [US9] BillingAdjustmentFormModal — Modal size {width:720}·title '금액 보정 생성'/'금액 보정 편집'·buttonTitle '생성'/'확인'·subButton 취소, discriminated union `{mode:'create'} | {mode:'edit'; target}`, **금액*** 라벨 + Select(방향 [{value:'increase',label:'+'},{value:'decrease',label:'-'}], customSize width 56) + NumberField(unit '원'·min 1·size medium·customSize width 140·variant err — isValidAdjustmentAmount 기준) + **사유*** Textarea(variant err — 공백 시) + **첨부 파일** FileInput(multiple false·extensions []·files/onAddFile/onDeleteFile/onError→오류 문구 렌더 — 005 선례), `buttonDisabled = !isAdjustmentDraftSubmittable`, 조건 마운트 상태 폐기, 접근성 label 연결(FR-036) in `src/features/billing-charge/components/BillingAdjustmentFormModal.tsx` (의존: T011)
- [X] T025 [US9] 생성 wiring — 패널 생성 버튼 → Modal(create, 방향 'increase'·금액 0 시드) → `createAdjustment` → 보정 목록·보정 금액(합계) 즉시 갱신, **권위값 불변 확인**(FR-031) in `src/features/billing-charge/components/BillingAdjustmentPanel.tsx` (의존: T022, T024)
- [X] T026 [US10] 편집 wiring — 선택 보정 → Modal(edit — 방향·금액·사유·기존 첨부 메타 프리필) → `updateAdjustment`(새 File 없으면 기존 첨부 유지) → 즉시 반영(FR-032) in `src/features/billing-charge/components/BillingAdjustmentPanel.tsx` (의존: T025)
- [X] T027 [P] [US11] BillingAdjustmentDeleteDialog — AlertDialog type 'error'·title '금액 보정 삭제'·'삭제'/'취소'·사유 인용, `target === null → null`(012/014 선례) in `src/features/billing-charge/components/BillingAdjustmentDeleteDialog.tsx` (의존: T004)
- [X] T028 [US11] 삭제 wiring — 확정 시 `removeAdjustment` + 보정 선택 초기화(FR-033), 취소 무변화 in `src/features/billing-charge/components/BillingAdjustmentPanel.tsx` (의존: T026, T027)
- [X] T029 [US12] 첨부 파일 흐름 검증·보정 — 새 File 선택 → 세션 메타 유지(업로드 없음), 표 파일 컬럼 다운로드 seam(named no-op — 임의 URL 금지), FileInput onError 문구, fixture 메타 첨부의 files 표시 형태(File & T 최소 형태 — data-model) in `src/features/billing-charge/components/BillingAdjustmentFormModal.tsx` + `src/features/billing-charge/repository/fixtureBillingChargeRepository.ts` (의존: T026)

**Checkpoint**: 보정 CRUD 전체 검증 가능(미확정 청구 기준)

---

## Phase 6: 청구 확정 (US7)

**Goal**: 확인 다이얼로그 → 상태만 confirmed, 재확정 방지, 보정 잠금

**Independent Test**: quickstart US7 — 다이얼로그·취소 무변화·상태 즉시 반영·재확정 불가·보정 CRUD 비활성·권위값 불변

- [X] T030 [P] [US7] BillingConfirmDialog — AlertDialog **type 'info'**·title '청구 금액 확정'·confirmButtonText '확정'·cancelButtonText '취소'·본문에 배포영역/청구 년월 인용(R-3 결정 — Figma 시안 부재), `target === null → null` in `src/features/billing-charge/components/BillingConfirmDialog.tsx` (의존: T004)
- [X] T031 [US7] 목록 확정 wiring — 툴바 확정 버튼 `disabled = 선택 없음 ∨ status === 'confirmed'`, 확정 확인 → `confirmCharge` → 상태 텍스트·버튼 상태 즉시 반영(FR-025) in `src/pages/BillingChargePage.tsx` (의존: T023, T030)
- [X] T032 [US7] 확정 후 보정 잠금 확인 — 확정 청구의 BillingAdjustmentPanel 생성·편집·삭제 disabled(`mutationDisabled` 경로 — T021/T022), 목록·하단 패널 동작 검증 in `src/features/billing-charge/components/BillingAdjustmentPanel.tsx` (의존: T031)

**Checkpoint**: US7 검증 가능(목록 측)

---

## Phase 7: 상세 (US6 + US7 상세 확정)

**Goal**: `/billing/charge/:chargeId` — 기본 정보·확정 버튼(미확정만)·보정 패널 재사용·Not Found

**Independent Test**: quickstart US6 — 직접 진입·미존재 id 안내·미확정만 확정 버튼·보정 패널 동작

- [X] T033 [US6] BillingChargeDetailPage — useParams+useSyncExternalStore 구독 조회, 미존재 시 '존재하지 않는 청구 금액입니다.'+목록 Link(FR-023 — 014 Not Found 선례), **미확정일 때만** '청구 금액 확정'(primary) 버튼(FR-024), ContentCard('상세 정보')>BillingChargeSummary, 아래 **BillingAdjustmentPanel 재사용**(Figma 26:79216 — R-1e-1, 스펙 미기재 확장으로 완료 보고 명시) in `src/pages/BillingChargeDetailPage.tsx` (의존: T019, T022)
- [X] T034 [US6] 상세 라우트 등록 — `...leafRoutes` 뒤 `billing/charge/:chargeId` + handle breadcrumb `['CMP','미터링/빌링','청구 금액','상세']`·title '청구 금액 상세'(011/014 선례 — LNB 활성 자동) in `src/app/router.tsx` (의존: T033)
- [X] T035 [US7] 상세 확정 wiring — 확정 버튼 → BillingConfirmDialog → confirmCharge → 상태·버튼·보정 잠금 즉시 반영 in `src/pages/BillingChargeDetailPage.tsx` (의존: T030, T034)

**Checkpoint**: US6 + US7 전체 검증 가능

---

## Phase 8: 청구서 (US5)

**Goal**: `/billing/charge/:chargeId/invoice` — 012 문서 골격·semantic 표 2개·LineChart·PDF/Excel seam

**Independent Test**: quickstart US5 — 제목 3줄·요약 4종·부서/상세 표·차트·섹션별 빈 상태·PDF/Excel no-op

- [X] T036 [P] [US5] InvoiceSummaryCards — 제목 3줄(월 표기 헬퍼·배포영역) + 보정 금액(sumSignedAmounts 파생)·이용 금액·VAT 카드 + '총 합계 (VAT 포함)' 파란 강조 카드(**권위값** — FR-016) in `src/features/billing-charge/components/InvoiceSummaryCards.tsx` (의존: T009)
- [X] T037 [P] [US5] InvoiceDepartmentTable — semantic table(012 토큰: `w-full table-fixed border-collapse text-[13px]`·thead `bg-gray-10`) 부서명·서버(수량)·카탈로그/CPU/Memory/Disk/합계(원) + **Total 합계 행**(표시 전용 합산·볼드), 빈 상태 문구(FR-017/020 — R-4 불채택 사유 기록됨) in `src/features/billing-charge/components/InvoiceDepartmentTable.tsx` (의존: T009)
- [X] T038 [P] [US5] InvoiceDetailTable — **3단 복합 헤더 semantic table**(rowspan/colspan — 부서명·서버명 + 카탈로그 그룹[이름/단가·vCore/단가·GB/단가·기간·GB/단가·기간] + 비용 그룹[카탈로그·CPU·Memory·Disk·합계]), 빈 상태(FR-018/020) in `src/features/billing-charge/components/InvoiceDetailTable.tsx` (의존: T009)
- [X] T039 [P] [US5] InvoiceHistoryChart — `@innogrid/ui/charts` LineChart(data 12개월·categoryKey 'month'·valueKeys ['amount']·valueConfig color CHART_COLORS.light[0]/showSymbol false·valueFormatter 천 단위·showLegend false), 고정 높이 박스(012 ReportChartCard 선례), history 빈 배열 → 빈 상태(FR-019/020 — 직접 SVG 금지) in `src/features/billing-charge/components/InvoiceHistoryChart.tsx` (의존: T009)
- [X] T040 [US5] InvoiceDocument — 012 ReportPreview 골격: 우상단 PDF·Excel asset 버튼(aria-label·named no-op seam — FR-021) + `bg-gray-10` 바탕 + 종이 카드(`mx-auto` 문서 폭·bg-white·shadow) + 섹션 조립(SummaryCards→부서별→'• 상세 내역'→'• 최근 1년간 청구 금액'→차트) in `src/features/billing-charge/components/InvoiceDocument.tsx` (의존: T012, T036~T039)
- [X] T041 [US5] BillingInvoicePage + 라우트 등록 — 구독 조회(charge+invoice), 미존재 시 안내+목록 Link, ContentCard('청구서')>InvoiceDocument, router.tsx `billing/charge/:chargeId/invoice` + handle breadcrumb `['CMP','미터링/빌링','청구 금액','청구서']`·title '청구서'(FR-015) in `src/pages/BillingInvoicePage.tsx` + `src/app/router.tsx` (의존: T040)

**Checkpoint**: US1~US12 전 기능 완성

---

## Phase 9: 검증 (Polish & Cross-Cutting)

- [X] T042 quickstart.md US1~US12 브라우저 시나리오 전체 수행 — **청구서 보기 클릭 시 Row 선택 불변**(data-skip-row-click), 월/검색 AND·첫 페이지, 금액 숫자 정렬(900<1,000)·월 날짜값 정렬, 보정 생성/수정/삭제(0원·소수 비활성, signed 표기, 파일 메타 유지), 확정 전후 버튼·잠금 상태, **권위값 불변**, 없는 chargeId(상세·청구서), 청구서 직접 진입·섹션 빈 상태, 접근성 스팟(label·accessible name·포커스 트랩), 네트워크 요청 0건 — `specs/015-billing-charge/quickstart.md`
- [X] T043 Figma 4화면(10:108733/10:111216/26:79216/26:80104) 최종 시각 대조·보정 — 툴바 구성·금액 '원' 셀·상태 텍스트·패널 탭·문서 카드/요약 카드/복합 표/차트·Modal 720(방향 56+금액 140), 차이 발견 시 해당 컴포넌트 수정 (의존: T042)
- [X] T044 `npm run lint` + `npm run build` 무오류, 완료 보고에 R-1e 충돌 2건(상세 페이지 보정 영역 Figma 기준 포함·확정 버튼 더미 판정)과 R-3 결정(확정 다이얼로그 type 'info')·감액 표기 가정(R-1e-4) 명시 (의존: T043)

---

## Dependencies & Execution Order

### Phase 의존

- Phase 1(완료) → **Phase 2가 전체 차단** → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7 → Phase 8 → Phase 9
- Phase 8(청구서)은 Phase 2 완료 후 Phase 4~7과 **병렬 가능**(T036~T041은 목록/패널과 파일 독립 — 단 router.tsx는 T015/T034/T041 순차).
- Phase 5의 T024·T027, Phase 6의 T030은 Phase 4 진행 중 병렬 착수 가능(파일 독립).

### User Story 완성 시점

| US | 완성 task | 비고 |
|----|-----------|------|
| US1 목록 (P1) | T013~T015 | MVP |
| US2 필터·검색 (P1) | T016 | |
| US3 선택·하단 패널 (P1) | T017 + T019 + T023 | |
| US4 청구서 이동 (P1) | T018 (+T041 라우트 완성) | |
| US5 청구서 (P1) | T036~T041 | |
| US6 상세 (P1) | T033~T034 | |
| US7 확정 (P2) | T030~T032 + T035 | |
| US8 보정 목록 (P1) | T020~T023 | |
| US9 보정 생성 (P1) | T024~T025 | |
| US10 보정 편집 (P2) | T026 | |
| US11 보정 삭제 (P2) | T027~T028 | |
| US12 파일 (P3) | T029 | |

### 병렬 예시

```text
# Phase 2 (T004 이후):
T005 billingCharges | T006 billingAdjustments | T007 invoices  → 이후 T009 | T010 | T011 | T012 동시

# Phase 4 진입 시:
T019 Summary | T020 AdjustmentTable  (T021은 T020과 파일 독립이나 소규모라 순차 무방)

# Phase 8 (Phase 2 완료 후 언제든):
T036 SummaryCards | T037 DepartmentTable | T038 DetailTable | T039 HistoryChart
```

## Implementation Strategy

1. **MVP** = Phase 2 + T013~T015: 목록 렌더·정렬·페이지네이션 단독 검증 후 진행.
2. 이후 Phase 순서 증분 — 각 Checkpoint에서 quickstart 해당 시나리오 검증. 청구서(Phase 8)는 병렬 여력 시 선행 가능.
3. 같은 파일을 만지는 task는 [P] 없음: BillingChargePage(T015~T018·T023·T031), BillingAdjustmentPanel(T022·T025·T026·T028·T032), router.tsx(T015·T034·T041) — 순차 실행.
4. 커밋 단위: Phase별 또는 논리 그룹별.
