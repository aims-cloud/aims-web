# Implementation Plan: 통합 보고서 UI

**Branch**: `012-integrated-report` | **Date**: 2026-09-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/012-integrated-report/spec.md`

## Summary

보고서 > 통합 보고서를 마스터-디테일 한 페이지로 구현한다. 좌측 카드 목록(제목 검색·더보기 메뉴)과 우측 문서형 미리보기(제목·메타 스트립·5개 섹션), `/report/integrated/new`·`/:reportId/edit` 라우트의 생성/수정 폼(7필드+대상 트리), AlertDialog 삭제 확인. 데이터는 **세션 내 가변 fixture repository**(module-scope 상태 + useSyncExternalStore 구독) — 생성·수정·삭제가 목록/미리보기에 즉시 반영되고 새로고침 유지는 비보장. 네트워크 요청·polling·React Query queryFn 없음. 차트는 `@innogrid/ui/charts` LineChart, 대상 트리는 설치본 검증된 innogrid `Tree`(checkable) 사용.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (Vite)

**Primary Dependencies**: @innogrid/ui@0.0.54 (Button, SearchInput, DropdownMenu, Tree, AlertDialog, Select, Input, DateField, RadioGroupButton) + @innogrid/ui/charts (LineChart, CHART_COLORS), React Router, Tailwind CSS 4 — 신규 라이브러리 없음

**Storage**: 세션 메모리 fixture repository (mutable module state + 구독, FR-021). 새로고침 유지 없음(영속화 미구현)

**Testing**: `npm run lint`, `npm run build`, quickstart.md 브라우저 검증 절차

**Target Platform**: 데스크톱 브라우저 (기존 AppLayout 1920 기준)

**Project Type**: React SPA — 기존 app/pages/features/shared 구조 유지

**Performance Goals**: fixture 수십 건 수준 — 특별한 목표 없음. 카드 목록 독립 스크롤만 보장

**Constraints**: API·polling 금지, Figma 코드 복사 금지, 새 패키지 금지, innogrid-ui 검증 API만 사용, 기존 기능 보존

**Scale/Scope**: 화면 3종(목록+미리보기 통합 1, 생성/수정 폼 1(모드 2), 삭제 다이얼로그) · 라우트 4종 · fixture 보고서 5건 내외

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 모든 UI 요소를 MCP+설치본으로 검증(research R-2). 대상 트리는 innogrid `Tree`(checkable — TRE-INTERACTION-CHECK 검증)를 사용하므로 직접 구현 예외 불필요. 문서 섹션 표만 semantic table(대응 컴포넌트 부적합 — R-6, Complexity Tracking 기재) |
| II. Spec-Driven | PASS | spec.md FR-001~021 기준, Clarifications 4건 반영 |
| III. Reuse | PASS | AppLayout·라우트 handle·SeriesChart LineChart 패턴·010 폼 검증 패턴·011 repository 경계 재사용 |
| IV. Type Safety | PASS | union type(kind/frequency/resourceType), Draft 분리, any 금지 |
| V. Minimal Scope | PASS | menuTree/Navigation 무수정, 기존 feature 무수정 |

**Post-design 재평가**: PASS — 예외는 Complexity Tracking 1건(문서 섹션 semantic table)만.

## Project Structure

### Documentation (this feature)

```text
specs/012-integrated-report/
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
├── app/
│   └── router.tsx                      # /report/integrated 4라우트 추가(수정)
├── pages/
│   ├── IntegratedReportPage.tsx        # 목록+미리보기 마스터-디테일(:reportId? 겸용)
│   └── IntegratedReportFormPage.tsx    # 생성(new)/수정(:reportId/edit) 폼
└── features/integrated-report/
    ├── components/
    │   ├── ReportListPanel.tsx         # 좌측 380px 패널: 헤더+검색+카드 스크롤
    │   ├── ReportCard.tsx              # 카드(선택 상태·키보드 조작)
    │   ├── ReportCardMenu.tsx          # DropdownMenu(수정/삭제)
    │   ├── ReportPreview.tsx           # 우측 패널: 헤더+아이콘 버튼+문서/빈/오류 상태
    │   ├── ReportEmptyState.tsx        # 필드_상태 공용(아이콘+문구, 문구 prop)
    │   ├── ReportHeader.tsx            # 문서 제목(36px blue)+메타 스트립 3칸
    │   ├── ReportOverviewSection.tsx   # 01 개요 · 03 자원 현황 공용 4열 표
    │   ├── ReportServerInfoSection.tsx # 02 서버정보(빈 상태 포함)
    │   ├── ReportDailyUsageSection.tsx # 04 일별 사용 현황(대상별 카드+7열 표+평균 행)
    │   ├── ReportResourceChartsSection.tsx # 05 개별 리소스(대상별 카드+2열 차트 그리드)
    │   ├── ReportChartCard.tsx         # 차트 카드 1개(LineChart)
    │   ├── ReportForm.tsx              # 생성/수정 폼(mode: create|edit)
    │   ├── ReportTargetSelector.tsx    # 대상 Tree(checkable) 래퍼
    │   └── ReportDeleteDialog.tsx      # AlertDialog 삭제 확인
    ├── model/
    │   ├── reportValidation.ts         # isDraftValid·필드별 검증(7필수+대상≥1+시작≤종료)
    │   └── reportPresentation.ts       # 라벨 맵(종류/주기/유형)·[주기] 유형 표시·기간 포맷
    ├── repository/
    │   ├── reportRepository.ts         # 인터페이스(list/getById/create/update/remove/subscribe)
    │   └── fixtureReportRepository.ts  # module state 구현 + useSyncExternalStore 지원
    ├── mocks/
    │   ├── reports.ts                  # 초기 보고서 5건(문서 본문 포함)
    │   └── reportTargets.ts            # 대상 트리 fixture(Openstack-GPU 등 5그룹)
    └── types/
        └── report.ts                   # IntegratedReport·ReportDraft·섹션 타입·union
```

**Structure Decision**: 011 log-management와 동일한 feature 구조(repository 경계·model 분리). 페이지 2개: `IntegratedReportPage`가 `/report/integrated`와 `/report/integrated/:reportId`를 겸용(마스터-디테일, Clarifications), `IntegratedReportFormPage`가 new/edit 겸용. 카드 메뉴·삭제 다이얼로그는 목록 패널에서 조합.

## 라우팅 (contracts C-3 상세)

- `/report/integrated` — menuTree 기존 리프 → pageElements/pageHandles 등록(breadcrumb `['CMP','보고서','통합 보고서']`, title '통합 보고서')
- `/report/integrated/new` — children 라우트, breadcrumb `[...,'통합 보고서 생성']`, title '통합 보고서 생성'
- `/report/integrated/:reportId` — children 라우트, 목록 페이지 재사용(breadcrumb·title은 목록과 동일)
- `/report/integrated/:reportId/edit` — children 라우트, breadcrumb `[...,'통합 보고서 수정']`, title '통합 보고서 수정'
- 라우트 등록 순서: `new`를 `:reportId`보다 먼저 선언(React Router 정적 세그먼트 우선이지만 명시적 순서 유지)
- LNB 활성: useMenuActivation prefix 매칭으로 하위 경로 전부 '통합 보고서' 활성 유지(011 선례)

## Figma → 컴포넌트 매핑 요약 (research R-1·R-2 상세)

| Figma 요소 | 구현 |
|------------|------|
| 보고서 생성 primary button(88×32) | innogrid Button color='primary' |
| 보고서 검색창(placeholder '보고서 검색') | SearchInput — 제목만 검색(Clarifications) |
| 카드(340×148, 헤더 42px+⋮) | 직접 레이아웃(Tailwind) + ReportCardMenu(DropdownMenu) — 카드형 대응 컴포넌트 부재(R-2) |
| 카드 ⋮ 메뉴 | DropdownMenu menus=[수정, 삭제(negative)] — Figma는 복제/삭제이나 사용자 요청 우선(R-4 충돌 기록) |
| 우측 빈 상태/섹션 빈 상태 | ReportEmptyState(Figma 필드_상태 asset) |
| 문서 제목·메타 스트립 | ReportHeader(36px #06f SemiBold, 3칸 border #e8e8e8) |
| 섹션 표(개요/자원현황/일별) | semantic table(Complexity Tracking) |
| 개별 리소스 차트 | LineChart(@innogrid/ui/charts) + CHART_COLORS.light |
| PDF/Excel 아이콘(32px) | Figma 원본 asset 버튼 + aria-label(011 Excel 선례), no-op seam |
| 폼 Select/Input/DateField/Radio | Select·Input·DateField(isRange)·RadioGroupButton(orientation vertical) |
| 대상 트리(체크박스+확장) | innogrid Tree(checkable, controlled checked) |
| 폼 푸터(취소/생성) | Button secondary/primary, border-t 컨테이너 |
| 삭제 확인 | AlertDialog(type 'error', 확인/취소) |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 문서 섹션 표를 innogrid Table 대신 semantic `<table>`로 구현 | 보고서 미리보기는 인쇄 문서 형태 — 자동 높이·문서 흐름·평균 요약 행 하이라이트가 필요. innogrid Table은 가상 스크롤로 고정 높이 컨테이너를 요구하고(008 검증) 요약 행 스타일 지정 API가 없어 4~11행 정적 표에 부적합 | Table 사용 시 섹션마다 고정 높이 래퍼가 강제되어 문서 레이아웃이 깨지고, 평균 행 하이라이트(Figma) 표현 불가 — research R-6 기록 |
| 보고서 카드를 직접 레이아웃으로 구현 | innogrid-ui 46개 컴포넌트에 카드/리스트 카드 대응 부재(R-2 전수 확인) | 대응 컴포넌트가 없어 직접 구현 허용 조건 충족(디자인 시스템 규칙) — 내부의 메뉴·검색은 innogrid 사용 |
