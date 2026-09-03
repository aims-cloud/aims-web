# Implementation Plan: 리소스 사용률 UI

**Branch**: `013-resource-usage` | **Date**: 2026-09-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/013-resource-usage/spec.md`

## Summary

보고서 > 리소스 사용률 단일 페이지(`/report/resource-usage`)에 노드/가상서버/파드 3개 탭(탭_large, `?tab=` 동기화)을 구현한다. 공통 `ResourceUsageTable` + kind별 column factory로 사용률 목록(사용량/전체·백분율·**innogrid Progress** 4px bar 셀, 가로 스크롤, rowHeight 52)을 렌더하고, Row 단일 선택 시 하단에 기간별 사용률 패널(탭_small '기간별'/'차트', 독립 정렬·페이징)을 문서 흐름으로 추가한다. 차트 탭은 Figma에 활성 디자인 부재 확인 → placeholder 빈 상태로 제한. 데이터는 동기 fixture repository(011 선례), Excel은 no-op seam.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (Vite)

**Primary Dependencies**: @innogrid/ui@0.0.54 — Tabs, Select, DateField(단일), SearchInput, IconButton(refresh), Table(+useTableSort/useTablePagination/useTableSelection, rowHeight), **Progress**(value/color/customSize — 설치본 검증). 신규 라이브러리 없음

**Storage**: 읽기 전용 fixture repository(동기, 011 log-management 패턴 — CRUD 없음이므로 구독 불필요)

**Testing**: `npm run lint`, `npm run build`, quickstart.md 브라우저 검증

**Target Platform**: 데스크톱 브라우저(1920 기준), 상단 표는 innogrid Table 가로 스크롤

**Project Type**: React SPA — 기존 app/pages/features/shared 구조

**Performance Goals**: fixture 수십 건 — 특이 목표 없음

**Constraints**: API·polling·queryFn 금지, Figma 코드 복사 금지, 미검증 innogrid API 금지, 파드 탭 Disk/GPU 컬럼 금지, 표시 문자열 정렬 금지

**Scale/Scope**: 페이지 1(탭 3) + 하단 패널, 컴포넌트 ~8, 라우트 1(기존 리프)

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | Progress 포함 전 구성요소 MCP+설치본 검증(R-2). 사용률 bar를 div로 흉내 내지 않고 Progress 사용. 직접 구현은 사용률 셀 텍스트 배치·리소스 종류 셀 조합(대응 컴포넌트 없음)뿐 |
| II. Spec-Driven | PASS | FR-001~022 + Clarifications 9건 기준. **예외 1건**: 가상서버 탭 필터 구성이 spec 열거(태그·날짜설정·날짜·검색)와 Figma(리소스·배포영역 추가)가 상충 — Figma 기준 6필터로 계획(R-4 충돌 기록, 완료 보고에 명시) |
| III. Reuse | PASS | 011 repository 경계·toolbarKey/pageResetKey·LogTable 내부 훅 패턴, 010 필터 Select 패턴, 005 단일 선택+하단 패널 재사용 |
| IV. Type Safety | PASS | kind/metric union, nullable 지표(파드 disk/gpu 없음), 정렬 accessorFn은 percentage number |
| V. Minimal Scope | PASS | menuTree 무수정(기존 리프), 기존 feature 무수정 |

**Post-design 재평가**: PASS.

## Project Structure

### Documentation (this feature)

```text
specs/013-resource-usage/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/ui-contract.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── app/router.tsx                       # /report/resource-usage pageElements/pageHandles 등록(수정)
├── pages/
│   └── ResourceUsagePage.tsx            # 탭 URL 동기화·선택 상태·상하단 조립
└── features/resource-usage/
    ├── components/
    │   ├── ResourceUsageToolbar.tsx     # kind별 필터 툴바(Select×n + DateField 단일 + SearchInput + Excel/refresh)
    │   ├── ResourceUsageTable.tsx       # 공통 상단 표(내부 useTableSort/Pagination, rowHeight 52, pageResetKey)
    │   ├── UsageMetricCell.tsx          # 사용량/전체(gray-300)·%(gray-600)·Progress(4px, #0066ff)
    │   ├── ResourceTypeCell.tsx         # 소프트웨어 아이콘 + 리소스 종류 텍스트
    │   ├── ResourceUsageDetailPanel.tsx # 하단: 탭_small(기간별/차트)+Excel/refresh+내용 전환
    │   ├── PeriodUsageTable.tsx         # 하단 기간별 표(독립 훅, kind별 컬럼)
    │   └── ResourceUsageChartPanel.tsx  # 차트 placeholder 빈 상태(R-6)
    ├── model/
    │   ├── resourceUsageFilters.ts      # kind별 필터 상태·matches(AND)·옵션 파생
    │   ├── resourceUsageColumns.ts      # column factory(kind→ColDef[], 상단/하단)
    │   └── resourceUsagePresentation.ts # 라벨·"-" 표시·percentage 안전 계산
    ├── repository/
    │   ├── resourceUsageRepository.ts   # listUsages(kind)/listPeriodUsages(resourceId) — 동기
    │   └── fixtureResourceUsageRepository.ts
    ├── mocks/
    │   ├── resourceUsages.ts            # kind별 목록 fixture(값 다양·null 포함)
    │   └── periodUsages.ts              # resourceId별 기간 행
    ├── assets/
    │   ├── resource-vmware.svg          # 소프트웨어 아이콘(Figma 원본 — 다운로드 완료)
    │   └── excel.svg                    # 011 원본 복사(T001)
    └── types/resourceUsage.ts
```

**Structure Decision**: Table을 탭별 3개로 복제하지 않는다 — 공통 `ResourceUsageTable` + `resourceUsageColumns.ts`의 kind별 column factory(사용자 지시 6, 범용화는 factory 수준까지만). 정렬·페이징 훅은 Table 렌더 컴포넌트 내부(011 렌더 루프 교훈), 필터 변경은 pageResetKey, 새로고침은 toolbarKey/tableKey 재마운트(011 FR-015 패턴). 하단 PeriodUsageTable도 자체 훅으로 독립(FR-011).

## 상태 설계

- 활성 탭: `useSearchParams()`의 `tab`(node|virtual-server|pod, 무효→node). 탭 전환 시 선택·하단 패널·필터 초기화(탭별 필터 상태를 탭 키로 재마운트).
- Row 선택: 페이지 로컬 `useTableSelection`(rowSelection) — URL 미반영(Clarifications). 재클릭 유지. 필터 결과에서 제외되면 해제(파생 검사 useEffect 없이 렌더 시 filtered에 없으면 선택 무시+해제 — 011 선례 방식으로 setRowSelection 정리).
- 하단 패널: selectedId 존재 시에만 렌더. 기간 fixture는 `listPeriodUsages(resourceId)` 조회, 없으면 빈 상태(FR-010).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| 사용률 셀 내부 텍스트 배치·리소스 종류 셀 직접 구성 | 대응 innogrid 컴포넌트 부재 — Progress는 막대만 제공, used/total·% 텍스트 행과 아이콘+텍스트 조합은 셀 커스텀 렌더 필요 | Progress를 div로 흉내 내는 것은 금지(사용자 지시 7)라 Progress를 쓰되 텍스트 행만 직접 배치 — 셀 콘텐츠는 Table cell 콜백의 정상 사용 범위 |
| 하단 '차트' 탭 placeholder 빈 상태 | Figma에 차트 활성 디자인 부재(16:189401 hidden 노드 포함 확인 — R-6) | 임의 차트 발명 금지(Clarifications) — LineChart 도입은 디자인 확보 시점의 변경 |
