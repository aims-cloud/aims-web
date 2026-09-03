# Tasks: 이용 금액 현황 UI

**Input**: `specs/016-usage-amount-status/` — spec.md(US1~US7) · plan.md · research.md · data-model.md · contracts/ui-contract.md · quickstart.md

**Tests**: 테스트 러너 없음(plan R-6) — 검증은 Phase 7의 quickstart 브라우저 시나리오 + lint/build.

**Organization**: 사용자 지정 7-Phase 구조. 각 task에 [USn] 라벨로 spec User Story를 매핑. [P] = 서로 다른 파일·선행 완료 시 병렬 가능.

**공통 규칙**: innogrid-ui의 Table·Tabs·DateField·VerticalBarChart(및 SearchInput/IconButton)를 직접 구현하는 task 없음 — 직접 구현은 R-4 확정 범위(요약 카드 2종·링크/타입 셀 콘텐츠·증감 글리프·Excel asset 버튼)뿐. 전 금액·증감은 fixture 권위값(재계산 금지), 직접 SVG/canvas 차트·HTML month input·임의 hex·임의 아이콘 금지.

## Phase 1: 조사 (완료 — /speckit-plan 산출)

**Goal**: Figma·INNOGRID UI·선례 조사와 계약 확정

- [X] T001 Figma 2노드(목록 10:113885 / 상세 10:114109) 하위 영역 조사 — 툴바(목록 refresh만)·링크/타입 셀·요약 카드 5종(당월 파랑/과거월 회색/누적 검정·▲/▼ 증감)·탭 6종·월 범위 필드("YYYY-MM ~ YYYY-MM")·차트 Tooltip 판독, 차이 2건 판정(목록 새로고침·확정 라벨) — `specs/016-usage-amount-status/research.md` R-1
- [X] T002 INNOGRID UI MCP + 설치본(@innogrid/ui@0.0.54) 조사 — **DateField type 'month'+isRange 지원 확정**(month-range 스타일·튜플 onChange — Select 폴백 불필요), **VerticalBarChart**(@innogrid/ui/charts — valueConfig 키 `label`, BAR_CHART_COLORS 부재→CHART_COLORS, 기본 툴팁이 Figma 형태 충족), 요약 카드 컴포넌트 부재 확정 — `specs/016-usage-amount-status/research.md` R-2/R-4
- [X] T003 research.md·ui-contract.md 작성 — `specs/016-usage-amount-status/research.md`, `specs/016-usage-amount-status/contracts/ui-contract.md`

---

## Phase 2: 타입과 fixture (Foundational — 모든 US 차단)

**Goal**: 타입·fixture 2종·읽기 전용 repository·순수 함수 계층

**⚠️ CRITICAL**: Phase 3+ 시작 전 완료 필수

- [X] T004 타입 정의 — UsageAmountSummary(금액 `number | null` — "-" 케이스), ComparisonDirection union, MonthlyBillingSummary(billingState 'expected'|'confirmed'·comparison null 허용), CumulativeBillingSummary, UsageAnalysisKind union, UsageAnalysisPoint(**month 메타 — 기간 필터 대상**), UsageAmountDetail, UsageAmountRepository 시그니처(data-model.md — 전 금액 권위값 주석) in `src/features/usage-amount/types/usageAmount.ts`
- [X] T005 [P] 목록 fixture — 12건+(배포영역·타입 다양, 900 vs 1,000 정렬 케이스, 금액 null "-" 케이스, 대소문자 검색 케이스, scopeId는 안정 ID) in `src/features/usage-amount/mocks/usageAmounts.ts` (의존: T004)
- [X] T006 [P] 상세 fixture — 풍부 케이스 1건+(월별 4장: ▲/▼/null 혼재·expected/confirmed 혼재, 누적, 탭 6종 시리즈 — 상세 12개월·일별·분류형 각 month 메타 포함) + 빈 케이스 1건(일부 탭 빈 배열·값 null) in `src/features/usage-amount/mocks/usageAmountDetails.ts` (의존: T004)
- [X] T007 repository 인터페이스 + fixture 구현 — `listSummaries()`(참조 안정)/`getDetail(scopeId)` 동기·읽기 전용(CRUD·구독 없음 — 013 선례), 네트워크·지연 흉내 금지 in `src/features/usage-amount/repository/usageAmountRepository.ts` + `src/features/usage-amount/repository/fixtureUsageAmountRepository.ts` (의존: T004~T006)
- [X] T008 [P] 검색 순수 함수 — 배포영역 부분 일치(대소문자 무시) in `src/features/usage-amount/model/usageAmountSearch.ts` (의존: T004)
- [X] T009 [P] 기간 순수 함수 — `isInvalidRange(start, end)`(월 비교), `filterPointsByRange`(양 끝 포함·month 메타 기준·원본 불변 파생 — R-5) in `src/features/usage-amount/model/usageAmountPeriod.ts` (의존: T004)
- [X] T010 [P] presentation — `formatKrwUnit`(천 단위+'원'·값 없음 "-"), 월 표기(`YYYY-MM`→'2026. 03' 카드 제목·'YY.MM' 축 라벨), 카드 라벨(당월/전월/전전월/3개월 전/누적·청구 예상↔확정 전환 R-1c-3), 증감 글리프 매핑(increase ▲ 빨강/decrease ▼ 파랑/unchanged 미표시 — FR-013) in `src/features/usage-amount/model/usageAmountPresentation.ts` (의존: T004)
- [X] T011 [P] asset — excel.svg(015 원본 복사) + 타입 아이콘(기존 asset glyph 대조 → 불일치 시 Figma 10:113885에서 원본 다운로드 — R-1c-4, 임의 아이콘 금지) to `src/features/usage-amount/assets/`

**Checkpoint**: 타입·repository·순수 함수 준비 — UI 작업 시작 가능

---

## Phase 3: 목록 (US1 목록 · US2 검색 · US3 상세 링크)

**Goal**: `/billing/usage-amount` 목록 — 5컬럼·링크/타입 셀·정렬·검색·클라 페이지네이션·새로고침

**Independent Test**: quickstart US1·US2 + US3(링크 클릭·키보드) — 금액 '원' 셀·"-"·숫자/문자 정렬·검색 첫 페이지·0건 구분·링크만 이동

- [X] T012 [P] [US1] ResourceTypeCell — 아이콘 컨테이너(size-6 + size-4 img·alt "") + 타입 라벨 텍스트(013 구조 재사용, asset은 T011) in `src/features/usage-amount/components/ResourceTypeCell.tsx` (의존: T011)
- [X] T013 [US1] UsageAmountTable — Table 5컬럼: 배포영역(**링크 셀**: `<span data-skip-row-click>` + `text-status-positive` 버튼 `cursor-pointer truncate`·aria-label '{배포영역} 상세 보기' → onClickScope(scopeId) — ip-address 선례, FR-006)·타입(ResourceTypeCell·문자열 정렬)·당월/전월/전전월 금액(accessorFn number — null은 -1 최하위·cell formatKrwUnit), 내부 useTableSort/useTablePagination(useClientPagination·pageSize 10)·getRowId·pageResetKey·emptyMessage 분기('이용 금액 현황 데이터가 없습니다.'/'검색 결과가 없습니다.'). **rowSelection 미사용**(Clarifications — Row 선택 없음) in `src/features/usage-amount/components/UsageAmountTable.tsx` (의존: T007, T010, T012)
- [X] T014 [US1] UsageAmountToolbar — SearchInput(260, "검색어를 입력해주세요.") / 우측 IconButton refresh만(Excel 없음 — R-1a. 목록 새로고침은 Figma 기준 포함 R-1c-1) in `src/features/usage-amount/components/UsageAmountToolbar.tsx` (의존: T004)
- [X] T015 [US1] UsageAmountPage 골격 + 리프 라우트 등록 — repository 주입 한 줄, 툴바+고정 높이 grid 표 조립(014/015 선례 레이아웃), router.tsx `pageElements['/billing/usage-amount']`+`pageHandles`(breadcrumb `CMP>미터링/빌링>이용 금액 현황`) 각 1줄 in `src/pages/UsageAmountPage.tsx` + `src/app/router.tsx` (의존: T013, T014)
- [X] T016 [US2] 검색·새로고침 wiring — keyword 사전 필터 useMemo(013 교훈) + pageResetKey(FR-005), 새로고침=검색·정렬·페이지 초기화(toolbarKey/tableKey 재마운트 — 011 패턴) in `src/pages/UsageAmountPage.tsx` (의존: T015)
- [X] T017 [US3] 상세 링크 wiring — onClickScope → `navigate('/billing/usage-amount/'+scopeId)`(안정 ID — Clarifications), 링크 외 영역 클릭은 아무 동작 없음 확인 in `src/pages/UsageAmountPage.tsx` (의존: T016)

**Checkpoint**: 목록 단독 검증 가능 — **MVP** (상세 라우트는 T029 전까지 404)

---

## Phase 4: 상세 요약 (US4 + US3 Not Found)

**Goal**: 상세 페이지 골격 — 대상 카드·요약 카드 5장·Not Found

**Independent Test**: quickstart US4 — 카드 5장(파랑/회색/검정)·2열+강조 박스·▲/▼/미표시·"-"·표시 전용, US3-3 미존재 scopeId

- [X] T018 [P] [US4] MonthlySummaryCard — 공통 카드 1개, **variant 'current'(blue-500 배경·흰 텍스트) | 'past'(회색 배경)** — 복제 금지(사용자 지시 7)·임의 hex 금지(기존 토큰만 — R-4). 제목 `당월 (2026. 03)` 형식, 상단 2열(이용/보정 (VAT 포함)·구분선·"-" 방어), 하단 강조 박스(청구 예상/확정 라벨 전환 + 금액 + "전월 대비 ▲/▼ {금액}" — direction null이면 미표시, 글리프+텍스트+색 3중 FR-013). 표시 전용(클릭 없음) in `src/features/usage-amount/components/MonthlySummaryCard.tsx` (의존: T010)
- [X] T019 [P] [US4] CumulativeSummaryCard — 검정 배경·흰 텍스트, 제목 `누적 (2026)`, 2열(누적 이용/보정) + 강조 박스 '누적 청구 금액 (VAT 포함)' in `src/features/usage-amount/components/CumulativeSummaryCard.tsx` (의존: T010)
- [X] T020 [US4] UsageSummarySection — shared ContentCard(제목 `{배포영역} ({타입 라벨})`) 안 카드 5장 가로 배치(월별 4 + 누적 1 — FR-009) in `src/features/usage-amount/components/UsageSummarySection.tsx` (의존: T018, T019)
- [X] T021 [US4] UsageAmountDetailPage 골격 — `useParams().scopeId` → `getDetail`, **미존재 시 '존재하지 않는 이용 금액 현황입니다.' + 목록 Link**(FR-007 — 014/015 Not Found 선례), UsageSummarySection 렌더(분석 패널 연결은 T026) in `src/pages/UsageAmountDetailPage.tsx` (의존: T007, T020)

**Checkpoint**: US4 검증 가능(직접 URL — 라우트는 T029)

---

## Phase 5: 분석 (US5 탭 · US6 기간/차트 · US7 Excel/새로고침)

**Goal**: 분석 탭 6종 + 월 범위 필터 + VerticalBarChart + Excel/새로고침

**Independent Test**: quickstart US5~US7 — 기본 '상세' 탭·방향키 전환·탭별 시리즈·기간 양 끝 포함·역전 오류·Tooltip(기준값+원화)·빈 상태·초기값 복원

- [X] T022 [P] [US6] UsageAmountEmptyState — 차트 데이터 없음/기간 오류 안내 문구 컴포넌트(고정 높이 중앙 정렬 — 015 빈 상태 선례) in `src/features/usage-amount/components/UsageAmountEmptyState.tsx` (의존: T004)
- [X] T023 [US5] 탭별 chart adapter — `analysisChartRows(kind, points)`: `{category, amount}` 행 변환 + kind별 시리즈명('청구 금액'/'이용 금액')·카테고리 포맷 규칙(월 'YY.MM') — 순수 함수, fixture 원본 불변 in `src/features/usage-amount/model/usageAmountPresentation.ts` (의존: T010)
- [X] T024 [US6] UsageAmountBarChart — `@innogrid/ui/charts` **VerticalBarChart**(repo 첫 사용 — 렌더 확인): `valueKeys={['amount'] as const}`, valueConfig `{ amount: { label: 시리즈명, color: CHART_COLORS.light[0] } }`(**키는 label — R-2**), categoryFormatter·valueFormatter(천 단위 — Y축·기본 툴팁 공용: '기준값+시리즈명+원화', 형태 미충족 시에만 customTooltip 검토), showLegend false, 고정 높이 래퍼(SeriesChart 선례) + 컨테이너 aria-label 요약(FR-021). 직접 SVG/canvas 금지 in `src/features/usage-amount/components/UsageAmountBarChart.tsx` (의존: T023)
- [X] T025 [US6] UsageAnalysisToolbar — **DateField(type 'month', isRange — onChange 튜플 [start,end], 기본 placeholder/format 유지 R-1c-2)** + `isInvalidRange` 시 variant 'err'+오류 문구 텍스트(FR-018 — 색상 단독 금지) / 우측 Excel asset 버튼(aria-label '이용 금액 분석 Excel 내보내기', named no-op) + IconButton refresh in `src/features/usage-amount/components/UsageAnalysisToolbar.tsx` (의존: T009, T011)
- [X] T026 [US5] UsageAnalysisPanel — Tabs(labels 6종·type 기본 'primary'·기본 '상세'·value=String(index)/onValueChange — Radix 방향키 내장 FR-023), kind 상태 + `getDetail().analysesByKind[kind]` → 기간 필터 파생(useMemo) → UsageAmountBarChart. **탭 전환 시 기간 유지**(Edge Case — key 재마운트 미사용, plan 상태 설계). Figma에 없는 추가 표·필터 금지(FR-016) in `src/features/usage-amount/components/UsageAnalysisPanel.tsx` + `src/pages/UsageAmountDetailPage.tsx` 조립 (의존: T021, T022, T024, T025)
- [X] T027 [US6] 기간 필터·오류 wiring — range 상태 [null,null] 초기, 변경 시 `filterPointsByRange` 파생(양 끝 포함 FR-017/019), **역전 시 차트 대신 빈 상태 안내**(잘못된 데이터 미표시 — SC-005), 결과 0건·빈 시리즈 → UsageAmountEmptyState(FR-021) in `src/features/usage-amount/components/UsageAnalysisPanel.tsx` (의존: T026)
- [X] T028 [US7] Excel·새로고침 wiring — refresh: range [null,null]·kind '상세' 복원(FR-022), Excel named no-op 확인 in `src/features/usage-amount/components/UsageAnalysisPanel.tsx` (의존: T027)

**Checkpoint**: US5~US7 검증 가능

---

## Phase 6: 라우팅 (US3)

**Goal**: 상세 수동 라우트·breadcrumb·LNB·직접 진입

- [X] T029 [US3] 상세 라우트 등록 — `...leafRoutes` 뒤 `billing/usage-amount/:scopeId` + handle breadcrumb `['CMP','미터링/빌링','이용 금액 현황','상세']`·title '이용 금액 현황 상세'(011~015 선례 — LNB 활성은 useMenuActivation prefix 자동), 목록·상세 직접 URL 진입 확인 in `src/app/router.tsx` (의존: T021)

**Checkpoint**: US1~US7 전 기능 완성

---

## Phase 7: 검증 (Polish & Cross-Cutting)

- [X] T030 quickstart.md US1~US7 브라우저 시나리오 전체 수행 — 검색(대소문자·첫 페이지·0건 구분), 금액 숫자 정렬(900<1,000), **배포영역 링크만 이동·키보드 조작**, 상세 Not Found, 요약 카드 5장 데이터=fixture 권위값(재계산 0건)·▲/▼/미표시·"-", 6개 탭 전환(방향키 포함)·기간 유지, 월 범위 양 끝 포함·역전 오류, 차트 Tooltip(기준값+원화)·빈 차트 상태, 새로고침 복원, 접근성 스팟(aria-label·비색상 표기), 네트워크 요청 0건 — `specs/016-usage-amount-status/quickstart.md`
- [X] T031 Figma 2화면(10:113885/10:114109) 최종 시각 대조·보정 — 툴바 구성·링크/타입 셀·카드 5장 색/구성·탭 밑줄형·월 범위 필드·차트, 차이 발견 시 해당 컴포넌트 수정 (의존: T030)
- [X] T032 `npm run lint` + `npm run build` 무오류, 완료 보고에 R-1c 차이 2건(목록 새로고침 Figma 기준 포함·확정 라벨 시안 부재)과 월 범위 구분자 차이(R-1c-2)·VerticalBarChart/month-range 첫 사용 명시 (의존: T031)

---

## Dependencies & Execution Order

### Phase 의존

- Phase 1(완료) → **Phase 2가 전체 차단** → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7
- Phase 4(T018~T021)는 Phase 3과 **병렬 가능**(파일 독립 — 단 router.tsx는 T015/T029 순차). Phase 5의 T022~T025는 Phase 4 진행 중 병렬 착수 가능.

### User Story 완성 시점

| US | 완성 task | 비고 |
|----|-----------|------|
| US1 목록 (P1) | T012~T015 | MVP |
| US2 검색 (P1) | T016 | |
| US3 상세 이동 (P1) | T017 + T021(Not Found) + T029(라우트) | |
| US4 요약 카드 (P1) | T018~T021 | |
| US5 분석 탭 (P1) | T023 + T026 | |
| US6 기간·차트 (P1) | T022 + T024 + T025 + T027 | |
| US7 Excel·새로고침 (P2) | T028 | |

### 병렬 예시

```text
# Phase 2 (T004 이후):
T005 usageAmounts | T006 usageAmountDetails  → 이후 T008 | T009 | T010 | T011 동시

# Phase 3/4 교차:
T012 ResourceTypeCell | T018 MonthlySummaryCard | T019 CumulativeSummaryCard

# Phase 5 진입 시:
T022 EmptyState | T023 adapter  → T024 차트 → T025 툴바
```

## Implementation Strategy

1. **MVP** = Phase 2 + T012~T015: 목록 렌더·정렬·페이지네이션 단독 검증 후 진행.
2. 이후 Phase 순서 증분 — 각 Checkpoint에서 quickstart 해당 시나리오 검증. VerticalBarChart·DateField month-range는 repo 첫 사용이라 T024·T025에서 렌더를 즉시 확인.
3. 같은 파일 task는 [P] 없음: UsageAmountPage(T015~T017), UsageAnalysisPanel(T026~T028), usageAmountPresentation.ts(T010→T023), router.tsx(T015·T029) — 순차 실행.
4. 커밋 단위: Phase별 또는 논리 그룹별.
