# Implementation Plan: 청구 금액 UI

**Branch**: `015-billing-charge` | **Date**: 2026-09-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/015-billing-charge/spec.md`

## Summary

미터링/빌링 > 청구 금액(`/billing/charge`, 기존 menuTree 리프)을 구현한다. 목록(8컬럼 — 셀 내 '원' 표기, 월 필터 DateField 'month' + 배포영역 검색 AND, `data-skip-row-click`로 분리된 Row별 청구서 보기 버튼) + Row 선택 시 하단 상세/금액 보정 탭 패널(`key={chargeId}` 재마운트로 기본 탭·보정 상태 초기화) + 보정 CRUD Modal(width 720 — 방향 Select 56 + NumberField(unit '원'·min 1) + Textarea + FileInput) + 확정 AlertDialog + 상세 페이지(KeyValueTable + **Figma 기준 보정 패널 재사용**) + 청구서 페이지(012 ReportPreview 골격 — 종이 카드, semantic 복합 표 2개, `@innogrid/ui/charts` LineChart, PDF/Excel seam). 데이터는 014 계열 가변 fixture repository — **이용 금액·부가세·실 청구 금액은 fixture 권위값, 보정 금액(합계)만 파생**(Clarifications).

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (Vite)

**Primary Dependencies**: @innogrid/ui@0.0.54 — Button, SearchInput, IconButton(refresh), Table(+useTableSort/useTablePagination/useTableSelection, useClientPagination, **data-skip-row-click**), **DateField(type 'month' — repo 첫 사용)**, Select(방향), NumberField(unit '원'), Textarea, **FileInput**, Modal, AlertDialog, Tabs, **LineChart+CHART_COLORS(@innogrid/ui/charts 서브패스)**. 신규 패키지 없음

**Storage**: 가변 fixture repository(동기 + subscribe/useSyncExternalStore — 012/014 선례). 권위값/파생값 구분(R-6). 새로고침 영속화 없음

**Testing**: `npm run lint`, `npm run build`(tsc -b 포함), quickstart.md 브라우저 검증(테스트 러너 부재 — R-7)

**Target Platform**: 데스크톱 브라우저(1920 기준). 청구서는 문서 흐름 세로 스크롤

**Project Type**: React SPA — 기존 app/pages/features/shared 구조

**Performance Goals**: fixture 수십 건 — 특이 목표 없음. filtered 배열 useMemo(013 교훈)

**Constraints**: 네트워크·polling·queryFn·신규 패키지·실제 정산/재계산/PDF/Excel/업로드 금지, Figma 코드 복사 금지, 미검증 innogrid API 금지, 표시 문자열 정렬 금지, 음수 직접 입력 금지, 임의 확장자 제한 금지

**Scale/Scope**: 페이지 3(목록·상세·청구서) + Modal 1 + Dialog 2, 라우트 3(리프 1 기존 + 수동 2), 컴포넌트 ~16, US 12

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 전 구성요소 MCP+설치본 검증(R-2). 월 필터=DateField 'month', 방향=Select, 첨부=FileInput, 차트=LineChart(직접 SVG·echarts 직접 사용 금지). 직접 구현은 청구서 semantic 표 2개(복합 헤더 — R-4 부적합 검증)·문서 카드 레이아웃(012 확립 선례)·Excel/PDF asset 버튼(011~014 선례)·상태 텍스트 셀(Badge 시각 아님 — R-2)뿐 |
| II. Spec-Driven | PASS | FR-001~037 + Clarifications 5건 기준. **예외 2건 명시**: ① 상세 페이지의 보정 관리 영역 — spec 미기재·Figma 존재 → Figma 기준 포함(R-1e-1, 완료 보고 명시) ② Figma 상세 샘플의 "확정 상태+확정 버튼" 조합은 더미로 판단, Clarifications 우선(R-1e-2) |
| III. Reuse | PASS | 014 목록 골격·선택 유지·repository 패턴, 012 문서 카드·semantic 표·차트·PDF/Excel seam, alarm PolicyBottomPanel/AlarmHistoryPanel 하단 탭 패널, 005 FileInput/Textarea Modal 폼, shared KeyValueTable(fullWidthLastRow)·ContentCard |
| IV. Type Safety | PASS | BillingStatus/direction union, 권위값·파생값 함수 경계(R-6), Draft 검증 순수 함수 분리(0원 불허 — 서버 규칙 대비), discriminated union Modal props |
| V. Minimal Scope | PASS | menuTree 무수정(기존 리프), router.tsx 4줄(리프 2줄 + 수동 라우트 2건), 기존 feature 무수정 |

**Post-design 재평가**: PASS.

## Project Structure

### Documentation (this feature)

```text
specs/015-billing-charge/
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
├── app/router.tsx                            # pageElements/pageHandles 1줄씩 + :chargeId·invoice 수동 라우트 2건(수정)
├── pages/
│   ├── BillingChargePage.tsx                 # 목록 — 구독·선택·필터·확정/보정 상태 리프트, 상하단 조립
│   ├── BillingChargeDetailPage.tsx           # 상세 — KeyValueTable + 확정 버튼(미확정만) + 보정 패널(R-1e-1)
│   └── BillingInvoicePage.tsx                # 청구서 — ContentCard('청구서') + InvoiceDocument
└── features/billing-charge/
    ├── components/
    │   ├── BillingChargeToolbar.tsx          # 확정(primary·선택/미확정 조건)·DateField(month)·검색·Excel seam·refresh
    │   ├── BillingChargeTable.tsx            # Table 8컬럼(내부 정렬/페이징, 금액 '원' 셀, 청구서 보기 버튼+data-skip-row-click)
    │   ├── BillingChargeBottomPanel.tsx      # Tabs['상세','금액 보정'] + absolute 상세 보기 (key={chargeId} 재마운트)
    │   ├── BillingChargeSummary.tsx          # 기본 정보 KeyValueTable(fullWidthLastRow — 상세 탭·상세 페이지 공용)
    │   ├── BillingAdjustmentPanel.tsx        # 보정 탭/상세 페이지 공용 — 툴바+표+Modal/Dialog 로컬 상태
    │   ├── BillingAdjustmentToolbar.tsx      # 생성·편집·삭제(disabled 규칙)·검색·refresh (확정 시 CRUD 비활성)
    │   ├── BillingAdjustmentTable.tsx        # Table 3컬럼(금액 signed 정렬·사유·파일 다운로드 seam, 내부 훅)
    │   ├── BillingAdjustmentFormModal.tsx    # create/edit 공용(discriminated union) — Select+NumberField+Textarea+FileInput
    │   ├── BillingAdjustmentDeleteDialog.tsx # AlertDialog type 'error'
    │   ├── BillingConfirmDialog.tsx          # 확정 확인 — AlertDialog type 'info'·confirmButtonText '확정'(R-3)
    │   ├── InvoiceDocument.tsx               # 종이 카드 골격(012 ReportPreview) + 섹션 조립 + PDF/Excel seam
    │   ├── InvoiceSummaryCards.tsx           # 제목 3줄 + 요약 카드 3 + 총 합계(파란 강조)
    │   ├── InvoiceDepartmentTable.tsx        # 부서별 요약 semantic table + Total 행 + 빈 상태
    │   ├── InvoiceDetailTable.tsx            # 상세 내역 3단 복합 헤더 semantic table + 빈 상태
    │   └── InvoiceHistoryChart.tsx           # LineChart(단일 계열, CHART_COLORS.light[0], showLegend false)
    ├── model/
    │   ├── billingChargeFilters.ts           # 월+배포영역 AND matches(대소문자 무시)
    │   ├── billingChargePresentation.ts      # formatKrwUnit('…원')·signedAmount·sumSignedAmounts·상태 라벨·"-"·월 표기
    │   └── billingAdjustmentValidation.ts    # isValidAdjustmentAmount(정수·>0)·isAdjustmentDraftSubmittable
    ├── repository/
    │   ├── billingChargeRepository.ts        # 인터페이스(charge 조회·confirm·adjustment CRUD·invoice 조회·subscribe)
    │   └── fixtureBillingChargeRepository.ts # module state + emitChange(012/014 패턴) — 권위값 불변, 보정만 변경
    ├── mocks/
    │   ├── billingCharges.ts                 # 청구 fixture(월·배포영역 다양, 미확정/확정, "-" 케이스, 정렬 케이스)
    │   ├── billingAdjustments.ts             # chargeId별 보정(증액/감액·첨부 유/무)
    │   └── invoices.ts                       # chargeId별 청구서(summary 권위값·부서/서버 행·12개월 history, 빈 케이스 포함)
    ├── assets/
    │   ├── excel.svg                         # 011 계열 원본 복사
    │   └── pdf.svg                           # 012 원본 복사(부재 시 Figma 10:111216 다운로드)
    └── types/
        └── billingCharge.ts                  # BillingStatus·BillingCharge·BillingAdjustment·BillingAttachment·Invoice·Draft·Repository
```

**Structure Decision**: 사용자 권장 구조 채택(+assets). 보정 관리(BillingAdjustmentPanel)는 목록 하단 탭과 상세 페이지가 **공용**(R-1c — Figma 구성 동일)하며, Modal/삭제 다이얼로그와 보정 선택 상태를 패널 내부에 둔다(AlarmHistoryPanel 선례 — 페이지 오염 방지). 목록 컬럼은 BillingChargeTable 내부 useMemo(014 선례), 정렬·페이징 훅도 Table 컴포넌트 내부(011 교훈). 청구서는 InvoiceDocument가 문서 골격을 소유하고 페이지는 조회·Not Found만 담당.

## 상태 설계

- **청구 목록**: `useSyncExternalStore(repo.subscribe, repo.listCharges)` — 보정 CRUD·확정이 즉시 반영(SC-004). 파생 보정 합계는 렌더 시 `sumSignedAmounts(charge.adjustments)`.
- **필터**: 페이지 로컬 `month: Date | null` + `keyword` → `matchesBillingChargeFilter` AND 사전 필터(useMemo) → 변경 시 pageResetKey(FR-007). 선택 제외 시 useEffect 해제(FR-008).
- **선택**: 014와 동일 — 단일 rowSelection + `setRowSelectionKeepingCurrent`. 청구서 보기 버튼은 `data-skip-row-click` 래퍼로 선택 불변(FR-014, R-2).
- **하단 패널**: `key={selectedId}` 재마운트 → 탭 '상세' 복귀 + 보정 선택/검색 초기화(Clarifications). 보정 탭 내부는 자체 selection/검색/pageResetKey(AlarmHistoryPanel 선례).
- **확정**: 목록 툴바 버튼은 `선택 없음 ∨ 이미 확정`이면 disabled. 상세 페이지는 미확정만 버튼 렌더(FR-024). 확정 다이얼로그 확정 → `confirmCharge(id)` — 상태만 변경(FR-025). 확정 청구는 보정 툴바 생성·편집·삭제 disabled.
- **상세/청구서 페이지**: `useParams` + 구독 조회, 미존재 시 안내+목록 링크(FR-023). 청구서는 `getInvoice(chargeId)` — 섹션 데이터 없으면 섹션별 빈 상태(FR-020).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 청구서 표 2개 semantic table 직접 구현 | 상세 내역은 3단 복합 헤더(rowspan/colspan)·Total 합계 행 필요 — innogrid Table의 평면 ColDef·가상 스크롤·고정 높이로 표현 불가(R-4). 문서 흐름 정적 표 | 012 ReportOverviewSection들이 동일 사유로 semantic table 채택한 확립 선례. Table(usePagination=false)은 복합 헤더 미지원으로 기각 |
| 문서 카드·요약 카드·상태 텍스트 셀 직접 구성 | 대응 innogrid 컴포넌트 부재 — 종이 카드/총 합계 강조 카드는 레이아웃(Tailwind 허용 범위), 상태는 Figma가 plain text(Badge 시각 아님 — R-2) | 012 ReportPreview 종이 카드 선례 재사용. Badge를 억지로 쓰면 Figma와 불일치 |
| Excel·PDF asset `<button>` 직접 구현 | 012~014 확립 선례(시각 일관성) — IconButton 아이콘과 Figma 원본이 다름 | 011~014와 동일 관례 유지 |
| `data-skip-row-click` 문자열 하드코딩 | 설치본이 `SKIP_ROW_CLICK_ATTR` 상수를 public export하지 않음(R-2) — 동작은 dist 런타임에서 검증 완료 | 자체 stopPropagation 래퍼는 Table 내장 메커니즘(내부 포함 검사) 대비 키보드 경로 누락 위험 — 내장 속성 사용 |
