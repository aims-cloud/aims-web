# Implementation Plan: 이용 금액 현황 UI

**Branch**: `016-usage-amount-status` | **Date**: 2026-09-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/016-usage-amount-status/spec.md`

## Summary

미터링/빌링 > 이용 금액 현황(`/billing/usage-amount`, 기존 menuTree 리프)을 구현한다. 목록(5컬럼 — 배포영역 링크 셀(`data-skip-row-click`+`text-status-positive` 버튼, ip-address 선례)·타입 아이콘 셀·'원' 금액 3종, 검색·타입 정렬·클라 페이지네이션·새로고침) + 상세(`/billing/usage-amount/:scopeId` 수동 라우트 — 대상 카드 안 요약 카드 5장(당월 파랑/과거월 회색/누적 검정 — variant 분기 직접 카드, R-4) + 분석 탭 6종(Tabs 'primary') + **DateField(month+isRange — 설치본 지원 확정 R-2)** 월 범위 필터 + **VerticalBarChart(@innogrid/ui/charts, repo 첫 사용)** + Excel seam·새로고침). 데이터는 읽기 전용 동기 fixture repository(013 선례) — 모든 금액·증감·예상/확정 구분은 권위값, UI 재계산 0건.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (Vite)

**Primary Dependencies**: @innogrid/ui@0.0.54 — SearchInput, IconButton(refresh), Table(+useTableSort/useTablePagination, useClientPagination, data-skip-row-click), Tabs(type 'primary'), **DateField(type 'month'+isRange — repo 첫 조합)**, **VerticalBarChart+CHART_COLORS(@innogrid/ui/charts — repo 첫 사용, valueConfig 키는 label)**. 신규 패키지 없음

**Storage**: 읽기 전용 동기 fixture repository(013 선례 — CRUD·구독 없음)

**Testing**: `npm run lint`, `npm run build`(tsc -b), quickstart.md 브라우저 검증(테스트 러너 부재 — R-6)

**Target Platform**: 데스크톱 브라우저(1920 기준)

**Project Type**: React SPA — 기존 app/pages/features/shared 구조

**Performance Goals**: fixture 수십 건 — 특이 목표 없음. 필터 파생 useMemo(013 교훈)

**Constraints**: 네트워크·polling·queryFn·신규 패키지 금지, VAT·청구·증감·집계 재계산 금지(권위값), 직접 SVG/canvas/CSS 차트·HTML month input·임의 hex·임의 아이콘 금지, Figma 코드 복사 금지, 표시 문자열 정렬 금지, Row 선택·하단 패널·Drill-down 미구현(Clarifications)

**Scale/Scope**: 페이지 2(목록·상세), 라우트 2(리프 1 기존 + 수동 1), 컴포넌트 ~10, 분석 탭 6종, US 7

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 전 구성요소 MCP+설치본 검증(R-2): 월 범위=DateField month+isRange(폴백 불필요), 차트=VerticalBarChart(직접 차트 금지), 탭=Tabs. 직접 구현은 요약 카드(대응 컴포넌트 부재 확정 — MCP 검색 0건, R-4)·증감 글리프·링크/타입 셀 콘텐츠(확립 셀 커스텀 범위)·Excel asset 버튼(선례)뿐. 색상은 기존 토큰만 |
| II. Spec-Driven | PASS | FR-001~024 + Clarifications 4건 기준. **예외 1건**: 목록 툴바 새로고침 — spec 미기재·Figma 존재 → Figma 기준 포함(R-1c-1, 완료 보고 명시). "확정 청구 금액" 라벨은 시안 부재로 spec 문구 기준 전환 처리(R-1c-3) |
| III. Reuse | PASS | ip-address 링크 셀, 013 ResourceTypeCell 구조·읽기 전용 repository·탭 페이지 골격, 015 월 헬퍼 형태·InvoiceSummaryCards 카드 셸, SeriesChart 차트 래핑, 011~015 공통(사전 필터·pageResetKey·Not Found·Excel seam·고정 높이 래퍼) |
| IV. Type Safety | PASS | UsageAnalysisKind/ComparisonDirection/billingState union, VerticalBarChart 제네릭(`valueKeys as const`), 요약 필드 optional("-" 방어), 기간 검증 순수 함수 |
| V. Minimal Scope | PASS | menuTree 무수정, router.tsx 3줄(리프 2 + 상세 1), 기존 feature 무수정(015 헬퍼는 복제 신설 — cross-feature import 금지 규칙) |

**Post-design 재평가**: PASS.

## Project Structure

### Documentation (this feature)

```text
specs/016-usage-amount-status/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui-contract.md
└── tasks.md              # /speckit-tasks 산출
```

### Source Code (repository root)

```text
src/
├── app/router.tsx                          # pageElements/pageHandles 1줄씩 + :scopeId 수동 라우트(수정)
├── pages/
│   ├── UsageAmountPage.tsx                 # 목록 — 검색 사전 필터·새로고침·링크 navigate
│   └── UsageAmountDetailPage.tsx           # 상세 — 대상 카드+요약 5장+분석 패널, Not Found
└── features/usage-amount/
    ├── components/
    │   ├── UsageAmountToolbar.tsx          # SearchInput(260) + refresh (Excel 없음 — R-1a)
    │   ├── UsageAmountTable.tsx            # Table 5컬럼(링크 셀·타입 셀·'원' 금액, 내부 훅)
    │   ├── ResourceTypeCell.tsx            # 아이콘+텍스트(013 구조, asset은 R-1c-4 규칙)
    │   ├── UsageSummarySection.tsx         # ContentCard(대상 이름 (타입)) > 카드 5장 가로
    │   ├── MonthlySummaryCard.tsx          # 공통 월별 카드 — variant 'current' | 'past'(색만 분기)
    │   ├── CumulativeSummaryCard.tsx       # 누적 카드(검정)
    │   ├── UsageAnalysisPanel.tsx          # Tabs 6종 + 월 범위 필터 + Excel/refresh + 차트 조립
    │   ├── UsageAnalysisToolbar.tsx        # DateField(month·isRange) + 오류 문구 + Excel seam + refresh
    │   ├── UsageAmountBarChart.tsx         # VerticalBarChart 래퍼(고정 높이·formatter·aria)
    │   └── UsageAmountEmptyState.tsx       # 차트/기간 오류 빈 상태 문구
    ├── model/
    │   ├── usageAmountSearch.ts            # 배포영역 부분 일치(대소문자 무시)
    │   ├── usageAmountPresentation.ts      # formatKrwUnit·"-"·월 표기(YYYY. MM/YY.MM)·카드 라벨·증감 글리프
    │   └── usageAmountPeriod.ts            # 월 범위 포함 판정·isInvalidRange·시리즈 필터(순수 함수)
    ├── repository/
    │   ├── usageAmountRepository.ts        # listSummaries()/getDetail(scopeId) — 동기·읽기 전용
    │   └── fixtureUsageAmountRepository.ts
    ├── mocks/
    │   ├── usageAmounts.ts                 # 목록 fixture(정렬·"-"·검색 케이스, 12건+)
    │   └── usageAmountDetails.ts           # scopeId별 요약 5종+탭 6종 시리즈(빈 케이스 포함)
    ├── assets/
    │   ├── (타입 아이콘 — 기존 glyph 대조 후 Figma 원본 다운로드, R-1c-4)
    │   └── excel.svg                       # 011 계열 원본 복사
    └── types/
        └── usageAmount.ts                  # Summary·Monthly/Cumulative·Kind·Point·Detail·Repository
```

**Structure Decision**: 사용자 권장 구조 채택. 목록 컬럼은 UsageAmountTable 내부 useMemo(014 선례), 링크·타입 셀만 컴포넌트 분리(재사용·책임). 분석 패널은 UsageAnalysisPanel이 탭·기간·차트 상태를 소유하고 페이지는 조회·Not Found만(013 골격). 탭 전환 시 기간 유지(Edge Case)라 탭 콘텐츠 key 재마운트를 쓰지 않고 kind 상태 + adapter 파생. 015 월 헬퍼는 feature 내부 복제 신설(cross-feature import 금지 — 3번째 필요 시 shared 승격 검토).

## 상태 설계

- **목록**: keyword 사전 필터(useMemo) + pageResetKey, 새로고침 = keyword·정렬·페이지 초기화(toolbarKey/tableKey 재마운트). 선택 상태 없음(Clarifications — rowSelection 미사용).
- **상세**: `useParams().scopeId` → `getDetail` — 미존재 시 안내+목록 Link(FR-007).
- **분석 패널 로컬 상태**: `kind: UsageAnalysisKind`(초기 'detail'), `range: [DateValue, DateValue]`(초기 [null,null]). 파생: `isInvalidRange` → DateField 'err'+문구+차트 빈 상태(R-5), 유효 시 `filterPointsByRange` useMemo. 새로고침 = kind·range 초기화(FR-022). Excel = named no-op seam.
- **차트**: kind별 시리즈를 adapter(`analysisChartRows(kind, points)`)로 `{category, amount}` 행 변환 — categoryFormatter(월은 'YY.MM'), valueFormatter(천 단위), valueConfig `{ amount: { label: kind별 시리즈명, color: CHART_COLORS.light[0] } }`, showLegend false, 고정 높이 래퍼 + aria-label 요약 텍스트(FR-021).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 요약 카드 2종(월별 variant·누적) 직접 구현 | 디자인 시스템에 카드/스탯 컴포넌트 부재(MCP 검색 0건 + 설치본 export 전수 — R-2/R-4, 013 R-005 동일 결론) | 기존 토큰(blue-500·gray·white)만 사용, variant 분기 단일 컴포넌트로 당월/과거월 복제 금지(사용자 지시 7). InvoiceSummaryCards/gpu SummaryCard가 확립된 feature-local 카드 선례 |
| 링크 셀·타입 셀 콘텐츠 직접 구성 | 텍스트 링크형·아이콘 셀 대응 컴포넌트 부재(ip-address R-07 기확인) — Table cell 콜백의 정상 사용 범위 | `<span data-skip-row-click>`+`text-status-positive` 버튼은 repo 전 테이블 확립 패턴. react-router Link를 셀에 넣지 않음(페이지 navigate 콜백 소유 관례) |
| 증감 ▲/▼ 글리프 직접 표기 | 대응 아이콘 컴포넌트 미확인 — 텍스트 글리프+"전월 대비" 텍스트+색으로 3중 표기(FR-013) | 색상 단독 표기는 접근성 위반. 구현 시 innogrid Icon union 재확인 후 있으면 교체 |
| Excel asset `<button>` 직접 구현 | 011~015 확립 선례(시각 일관성) | 관례 유지 |
