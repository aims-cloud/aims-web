# Implementation Plan: 관측 로그 관리 UI

**Branch**: `011-log-management` | **Date**: 2026-09-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/011-log-management/spec.md`

## Summary

관측 > 로그 관리 목록(`/observability/log`)과 상세(`/observability/log/:logId`)를 구현한다. 목록은 기간(DateField)·검색어(SearchInput) 필터 + 8컬럼 정렬 테이블 + 행 선택 시 하단 상세 패널 + "상세 보기" 버튼으로 구성되고, 상세는 상세 정보 카드(KV)다. 데이터는 fixture이며 repository 경계(logRepository 인터페이스 + fixture 구현)를 둔다. 010 알람의 패널·테이블·상세 페이지 패턴을 최우선 선례로 재사용한다.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (기존 스택 유지)

**Primary Dependencies**: `@innogrid/ui@0.0.54`, react-router-dom, Tailwind CSS 4. 신규 패키지 없음(스펙 제약).

**Storage**: 없음 — `features/log-management/mocks/logs.ts` fixture. repository 경계로 향후 API 교체 대비(FR-021).

**Testing**: `npm run lint`, `npm run build`, quickstart.md 브라우저 절차

**Target Platform**: 데스크톱 웹 (1920px Figma 기준)

**Project Type**: React SPA — `features/log-management` 신설

**Constraints**: 네트워크 요청·queryFn·polling·서버 페이지네이션 금지(FR-020). Excel 버튼 시각 표시만(FR-016). 임의 색상·SVG·컴포넌트 신작 금지 — 010 asset·토큰 재사용.

**Scale/Scope**: 라우트 2종, 화면 2종 + 하단 패널, ViewModel 1계열(LogEntry), fixture 26건(2페이지+필터 검증 가능 규모)

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 사용 컴포넌트 전부 기검증(003~010) — research R-2에 컴포넌트별 채택 근거 기록. 직접 구현 0건(KV 표는 shared 기존 컴포넌트 재사용) |
| II. Spec-Driven | PASS | spec FR-001~021 + Clarifications 7건 기준. Figma 10:37545·10:40760 메타데이터+스크린샷 조사 완료 |
| III. Reuse Before Creation | PASS | 010 AlarmHistoryPanel/Table·PolicyBottomPanel·ContentCard 패턴, shared KeyValueTable, 007 ActivityLogTable 선례. 신규 패키지 없음 |
| IV. Type Safety | PASS | LogEntry·LogResult union 명시(data-model.md). any/@ts-ignore 금지 |
| V. Minimal Change Scope | PASS | 신규 파일 + router.tsx 2라우트 추가 + shared KeyValueTable 소폭 개선(R-4, 기존 사용처 무영향 확인 조건) |

## Project Structure

### Documentation (this feature)

```text
specs/011-log-management/
├── plan.md · research.md · data-model.md · quickstart.md
├── contracts/ui-contract.md
└── tasks.md (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── app/router.tsx                          # 수정: /observability/log + :logId 라우트
├── pages/
│   ├── LogManagementPage.tsx               # 목록 (필터+테이블+하단 패널 조립)
│   └── LogManagementDetailPage.tsx         # 상세 (상세 정보 카드)
├── shared/components/KeyValueTable.tsx     # 소폭 개선: 단일 쌍 행 전체 폭(R-4)
└── features/log-management/
    ├── assets/excel.svg                    # 010 원본 asset 복사(R-5)
    ├── components/
    │   ├── LogToolbar.tsx                  # DateField 범위 + SearchInput + Excel·refresh
    │   ├── LogTable.tsx                    # 8컬럼 정렬·클라이언트 페이징·단일 선택
    │   ├── LogResultBadge.tsx              # 결과 Badge 매핑
    │   ├── LogDetailTable.tsx              # KV 구성(하단 패널·상세 페이지 공용)
    │   └── LogBottomPanel.tsx              # 탭_small '상세' + 상세 보기 버튼
    ├── model/
    │   ├── logFilters.ts                   # 기간·검색 AND 필터 + 기간 유효성
    │   └── logPresentation.ts              # result 라벨·색, '-' 표시 helper
    ├── repository/
    │   ├── logRepository.ts                # 인터페이스 (listLogs/getLog)
    │   └── fixtureLogRepository.ts         # fixture 구현(동기 — 가짜 네트워크 없음)
    ├── mocks/logs.ts                       # LOG_FIXTURES 26건
    └── types/log.ts                        # LogEntry·LogResult
```

**Structure Decision**: 사용자 권장 구조를 그대로 채택하되 LogResultBadge·LogBottomPanel을 추가(책임 분리 — Badge 매핑 재사용, 하단 패널은 목록 전용). GNB/LNB·Breadcrumb은 AppLayout+라우트 handle 재사용(중복 작성 금지).

## Figma → 컴포넌트 매핑 (조사 근거: research R-1·R-2)

| Figma 요소 (10:37545·10:40760) | 구현 | 근거 |
|--------------------------------|------|------|
| 캘린더 YMD~YMD (234px) | `DateField` isRange type 'date' | 008·010 검증 |
| 검색창 (260px) — 검색대상 드롭다운 없음 | `SearchInput` 단독 | 010과 달리 Select 불필요(Figma) |
| Excel·새로고침 아이콘 (32px) | asset 버튼(시각만) + `IconButton icon='refresh'` | R-5 — IconButton union에 excel 없음(010 확정) |
| 테이블 8등분 컬럼(각 203px)·전 컬럼 정렬·행 선택 하이라이트 | `Table` + useTableSort + useTablePagination(useClientPagination) + rowSelection 단일 | TBL-INTERACTION-SELECT 단일 모드, 고정 높이 grid 래퍼 |
| 결과 칩(성공 초록) | `Badge` — success='important'·failure='error'·inProgress='normal' | 008·010 렌더 확정 매핑 |
| 페이징(전체 n · 1/n) | Table 내장 — fixture 건수 계산(하드코딩 금지) | Clarifications |
| 하단 패널: 탭_small '상세' + 상세 보기 tertiary | `Tabs type='primary'` + 절대 배치 Button | 010 PolicyBottomPanel 동일 |
| 테이블_좌우 KV (라벨 160 + 값, 마지막 단일 행 전체 폭 1464) | shared `KeyValueTable` + 단일 행 전체 폭 개선 | R-4 |
| 상세 '상세 정보' 카드(헤더 44px) | 010 ContentCard 패턴 재구성(log feature 내) | 010 AlarmPolicyDetailPage |

## US → 컴포넌트 → fixture 연결

| US | 컴포넌트 | fixture 시나리오 |
|----|----------|------------------|
| US1 목록 | LogTable·LogResultBadge | 26건 — 완료 일시·화면·설명 null 포함("-"), 결과 3종 |
| US2 상세 | LogBottomPanel·LogDetailTable·LogManagementDetailPage | getLog(id), 미존재 id → Not Found 안내 |
| US3 기간 | LogToolbar·logFilters(isValidRange·inRange) | 생성 일시 분포 2026-02~03, 시작>종료 → Table 오류 상태 |
| US4 검색 | LogToolbar·logFilters(matchesKeyword 5필드) | 대소문자 혼합 값 포함 |
| US5 새로고침 | LogToolbar key 재마운트 + 페이지·정렬 초기화 | — |
| US6 Excel | LogToolbar(aria-label, 동작 없음) | — |

## 상태 관리·라우팅

- 필터·선택·페이지: LogManagementPage 지역 useState(005·010 패턴). 필터 변경 시 pagination pageIndex 0 리셋(FR-014) — useTablePagination의 setPagination으로 처리.
- 서버 상태 없음 → TanStack Query 미사용. repository는 동기 함수(가짜 Promise/지연 금지).
- 라우트: pageElements/pageHandles `/observability/log`(breadcrumb ['CMP','관측','로그 관리']) + children `observability/log/:logId`(breadcrumb [...,'로그 관리 상세'], Figma 10:40760 breadcrumb 그대로). LNB 활성은 useMenuActivation prefix 매칭이 상세까지 커버(005 R-11a — 검증 항목).

## 잘못된 기간 처리 (FR-011)

시작>종료 감지 시: DateField 하단에 오류 문구(디자인 시스템 필드 오류 표현 — 설치본 DateField 오류 prop 확인 후, 없으면 red-500 텍스트) + Table `isError`+`errorMessage`(TBL-FEEDBACK-SWITCH 오류 상태 — 004 검증 내장 기능)로 목록 결과 미표시.

## Complexity Tracking

없음 — 직접 구현 0건. shared KeyValueTable 개선(R-4)은 기존 공용 컴포넌트의 소폭 수정이며 신규 추상화가 아니다.
