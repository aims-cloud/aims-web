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


---

# Phase 2 Implementation Plan: API 연동 (2026-09-08)

**Branch**: `011-log-management` (Phase 2) | **Spec**: [spec.md](./spec.md) Phase 2 요구사항 FR-022~037 | **근거**: [contracts/api-contract.md](./contracts/api-contract.md), [api-ui-differences.md](./api-ui-differences.md), [research.md](./research.md) R-10~R-24

위 Phase 1 계획은 이력으로 보존한다. 이 절은 Phase 1 화면을 유지한 채 데이터 소스를 감사 로그 API로 교체하는 계획이다.

## Summary

`GET /api/v1/monitoring/portal-logs`(목록, 서버 페이징·정렬·기간·키워드)와 `GET /api/v1/monitoring/portal-logs/{logId}`(상세)를 TanStack Query로 조회한다. API DTO는 feature `api/` 모듈에 두고 mapper가 Phase 1 ViewModel `LogEntry`로 변환하므로 `components/*` 변경을 최소화한다. 하단 패널과 상세 페이지는 공통 상세 query를 재사용한다. 공통 API Client·인증은 **별도 공통 feature가 선행**한다(FR-036 확정) — 이 계획은 011이 그 클라이언트에 요구하는 계약(contracts/shared-api-client-dependency.md)만 정의하고 구현하지 않는다.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19 (유지)

**Primary Dependencies**: `@innogrid/ui@0.0.54`(Table `isLoading`/`isError`/`errorMessage` — 설치본 `components/table/type.d.ts:21-25` 확인), `@tanstack/react-query@^5.102`(providers.tsx에 QueryClient 기배선), react-router-dom. **신규 패키지 없음**.

**Storage**: 없음 — 서버 상태는 TanStack Query 캐시. Phase 1 fixture(`mocks/logs.ts`·`fixtureLogRepository.ts`)는 Phase 2 완료 시 제거(오류 시 fixture fallback 금지 — R-22).

**Testing**: `npm run lint`, `npm run build`, quickstart.md Phase 2 절(브라우저) — 공통 인증 feature 완료 후 실행 가능.

**Target Platform**: 데스크톱 웹(1920px)

**Project Type**: React SPA — `features/log-management`에 `api/` 모듈 추가

**Constraints**: UI 컴포넌트에 HTTP 호출 금지(§9). 입력(draft)과 적용된 조회 조건(applied) 분리. query key에 결과를 바꾸는 모든 조건 포함. 클라이언트 페이지네이션·클라이언트 후처리 필터 제거(서버와 중복 적용 금지). polling 없음. 인증정보·로그 본문을 코드 주석에 남기지 않음.

**Scale/Scope**: 라우트 2종 유지, 신규 파일 4(api 3 + model 1), 수정 파일 7(pages 2, components 3, model 1, types 1), 삭제 3(mocks·fixture repo·logRepository).

**선행 의존(차단)**: 공통 API Client + 인증 feature(FR-036, LOG-API-UI-DIFF-012). 현재 `src/shared/api` 부재. 해당 feature가 `contracts/shared-api-client-dependency.md`의 계약을 충족하기 전에는 Phase 2 tasks 착수 불가.

**미확정(백엔드 실측 대기 — 사용자 결정 불필요)**: `from/to` 포맷·양 끝 포함(DIFF-004 잔여), `keyword` 범위(DIFF-005), `sort` 허용 필드(DIFF-007), 오프셋 없는 date-time 해석(DIFF-003 잔여). 각각 mapper 한 함수에 격리해 실측 후 그 함수만 바꾼다(R-18).

## Constitution Check

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 신규 UI 요소 없음. 로딩·오류는 Table 내장 `isLoading`/`isError`/`errorMessage`(설치본 확인). 하단 패널·상세 페이지의 로딩/오류 문구는 Phase 1 Not Found 문구와 동일한 텍스트 블록(디자인 시스템에 대응 컴포넌트 부재 — 010 상세 Not Found 선례, 005 R-8 전수 대조) |
| II. Spec-Driven | PASS | Swagger MCP 실조회(api-contract.md) 기반. 미기재 항목은 추측하지 않고 mapper 함수에 격리 + 실측 task. Excel은 API 부재로 시각 표시 유지(DIFF-008) |
| III. Reuse Before Creation | PASS(조건부) | Phase 1 컴포넌트·모델 재사용. 공통 API Client는 **재사용 대상이 아직 없음** → 011이 만들지 않고 선행 feature에 계약을 넘김(FR-036). 신규 패키지 없음 |
| IV. Type Safety | PASS | DTO를 optional 필드로 명시, mapper가 필수 키 누락·미지 enum을 오류로 승격(빈 catch·위장 금지). `LogResult` 2종 union |
| V. Minimal Change Scope | PASS | `components/*` 변경은 props 시그니처(로딩·오류·서버 페이징)에 한정. shared 수정 없음. router 무수정 |

## Project Structure (Phase 2 변경분)

```text
src/features/log-management/
├── api/
│   ├── auditLogApi.ts          # NEW  DTO 타입 + fetchAuditLogs/fetchAuditLog (공통 apiClient 사용, 컴포넌트 import 금지)
│   ├── auditLogMapper.ts       # NEW  DTO → LogEntry, 파라미터 직렬화, 날짜 포맷 (DIFF 주석 집결지)
│   └── auditLogQueries.ts      # NEW  queryKeys + useAuditLogList / useAuditLogDetail + classifyDetailError
├── model/
│   ├── logQuery.ts             # NEW  AppliedLogQuery(적용 조건) 타입·initialLogQuery(오늘~오늘)·withFilter/withSort/withPage
│   ├── logFilters.ts           # MOD  isValidRange 유지, matchesLogFilter·EMPTY_LOG_FILTER·LogFilter 제거
│   └── logPresentation.ts      # MOD  LOG_RESULT_* 2종, displayValue 유지, formatUser(userId null 허용)
├── types/log.ts                # MOD  LogResult 2종, createdDate 제거, userId/accessIp nullable (data-model)
├── components/
│   ├── LogTable.tsx            # MOD  useClientPagination 제거, isLoading/isError props, 서버 totalCount, 정렬 콜백, startedAt만 정렬
│   ├── LogToolbar.tsx          # MOD  초기 기간(오늘~오늘) 주입, draft 입력 유지, Excel 시각 표시 유지(DIFF-008 주석)
│   ├── LogBottomPanel.tsx      # MOD  entry 대신 logId → 공통 상세 query 소비(로딩·오류·정상)
│   └── LogDetailTable.tsx      # 무변경(LogEntry 소비)
├── repository/                 # DEL  logRepository.ts·fixtureLogRepository.ts (경계는 api/queries로 이동 — R-19)
└── mocks/logs.ts               # DEL  (fallback 금지 — R-22)
src/pages/
├── LogManagementPage.tsx       # MOD  applied query state + useAuditLogList, 선택 logId → 패널
└── LogManagementDetailPage.tsx # MOD  useAuditLogDetail(logId) + 상태 분기(로딩/NotFound/권한/서버 오류/정상)
```

**의존 방향**: pages → api/queries(hooks) + components. components → types/model만(HTTP·query import 금지; LogBottomPanel만 상세 hook 소비 — Complexity Tracking). api → shared apiClient(선행 feature).

## 설계 결정 요약 (상세는 research R-18~R-24)

1. **입력 vs 적용 조건 분리**: `LogToolbar`는 draft(DateField·SearchInput 로컬 state)만 가진다. 페이지가 `AppliedLogQuery { from, to, keyword, page, size, sort }`를 보유하고, 기간 변경·검색 확정 시 `page: 1`로 교체(FR-028). 잘못된 기간은 applied에 반영되지만 `enabled: false`로 요청을 막고 Table `isError`(FR-011 유지, DIFF-013).
2. **query key**: `['audit-logs','list', applied]` — applied 객체 전체가 키. `['audit-logs','detail', logId]`. 키가 다르면 캐시 항목이 달라 이전 응답이 새 결과를 덮어쓰지 않는다. fetcher는 queryFn `signal`을 전달해 키 변경 시 이전 요청을 abort. `placeholderData: keepPreviousData`는 **사용하지 않음**(이전 페이지가 새 결과처럼 보이는 것 방지 — Table `isLoading`으로 정직하게 표시).
3. **서버 페이징·정렬 단일화**: `useClientPagination` 제거, `totalCount = totalElements`, `pageIndex + 1 → page`. `sorting` 변경 → `sort` 문자열 → applied 교체(page 1). 클라이언트 측 정렬·필터 코드 전부 제거(현재 페이지만 정렬해 전체처럼 보이는 문제 차단).
4. **정렬 허용 필드 미확정 처리(DIFF-007)**: 실측 전 구현은 `startedAt`(Swagger 기본 정렬 필드)만 `enableSorting`, 나머지 7컬럼 `enableSorting: false`. 실측에서 허용 필드가 확인되면 mapper `SORT_FIELD_BY_COLUMN` 표만 확장. Figma 전 컬럼 정렬 아이콘과의 차이는 DIFF-007 주석으로 남긴다.
5. **상세 공통 query**: `useAuditLogDetail(logId)` — `enabled: /^\d+$/.test(logId)`. 하단 패널(선택 행 logId)과 상세 페이지(URL param)가 동일 훅·동일 키를 사용해 패널에서 본 항목을 상세 페이지에서 캐시로 즉시 표시. 목록 행에 없는 `userId`·`clientIp`는 상세 응답으로만 채운다(DIFF-002).
6. **오류 분류**: 공통 apiClient의 `ApiError.status`로 404 → Not Found(FR-035), 401/403 → 권한 오류 문구, 그 외·네트워크·envelope `success=false`·mapper 오류 → 서버 오류 문구. 로딩 중에는 Not Found를 표시하지 않는다(`isPending` 분기 선행). fixture fallback 없음.
7. **날짜**: mapper `parseApiDateTime(raw) → Date`(오프셋 없으면 정책 미정 — 실측 후 한 함수 수정), `formatDateTime(date)`가 브라우저 로컬·초 정밀도(밀리초 절삭) `YYYY. MM. DD HH:mm:ss`(FR-034). `from/to` 직렬화도 mapper `serializeRange` 한 함수에 격리(DIFF-004 잔여).
8. **결과 enum**: `SUCCESS→success`, `FAILURE→failure`, 그 외 → `MappingError` throw → query error(성공 취급 금지, FR-033). `inProgress` 제거.
9. **텍스트 렌더링**: 모든 로그 문자열은 React 텍스트 노드(기존 Table cell·KeyValueTable 그대로). `dangerouslySetInnerHTML` 금지. 긴 내용은 Table 기본 tooltip/ellipsis(Phase 1 레이아웃) 유지.
10. **Excel**: 감사 로그 다운로드·작업 생성 API 부재(api-contract §0) → FR-016 시각 표시 유지, `LogToolbar` Excel 버튼에 DIFF-008 주석. 다운로드 중 상태·오류 표시는 API가 생길 때의 범위.

## 차이 주석 규약 (LOG-API-UI-DIFF-xxx)

각 차이를 실제로 처리하는 코드 위치에 다음 4줄 형식의 주석을 둔다. 단순 `TODO` 금지, 인증정보·실제 로그 본문 인용 금지.

```ts
// LOG-API-UI-DIFF-006 (specs/011-log-management/api-ui-differences.md)
// 화면: 페이징 세트 — 전체 건수·페이지 이동 (FR-005→FR-024)
// Swagger: getAuditLogs page(1-based, min 1)·size(≤100)·data.totalElements
// 처리: pageIndex+1 → page, totalCount=totalElements, useClientPagination 제거
// 제한: 클라이언트 정렬·필터 없음 — 현재 페이지 데이터만 보유
```

| DIFF | 주석 위치 |
|------|-----------|
| 001 결과 enum | `api/auditLogMapper.ts` `mapResult` |
| 002 상세 전용 필드 | `components/LogBottomPanel.tsx`(상세 query 소비 이유), `api/auditLogMapper.ts` `mapListItem` |
| 003 날짜 시간대 | `api/auditLogMapper.ts` `parseApiDateTime`/`formatDateTime` |
| 004 기본 기간·from/to | `model/logQuery.ts` `initialLogQuery`, `api/auditLogMapper.ts` `serializeRange` |
| 005 keyword 범위 | `api/auditLogMapper.ts` `toListParams` |
| 006 서버 페이징 | `components/LogTable.tsx` |
| 007 정렬 허용 필드 | `api/auditLogMapper.ts` `SORT_FIELD_BY_COLUMN`, `components/LogTable.tsx` enableSorting |
| 008 Excel | `components/LogToolbar.tsx` Excel 버튼 |
| 009 logId int64 | `api/auditLogMapper.ts` `mapLogId`, `pages/LogManagementDetailPage.tsx` 정수 검증 |
| 010 nullable | `api/auditLogApi.ts` DTO 타입 선언부 |
| 011 오류 분류 | `api/auditLogQueries.ts` `classifyDetailError` |
| 012 인증 | `api/auditLogApi.ts` 상단(공통 apiClient 의존 명시) |
| 013 잘못된 기간 | `pages/LogManagementPage.tsx` `enabled` 계산부 |
| 014 첫 페이지·새로고침 | `pages/LogManagementPage.tsx` `applyQuery`/`handleRefresh` |

## Complexity Tracking

| 항목 | 필요 이유 | 기각한 단순 대안 |
|------|-----------|------------------|
| `LogBottomPanel`이 query hook을 직접 소비 | 상세 전용 필드가 목록에 없어 패널이 자체 조회 필요. 상세 페이지와 훅·오류 분기를 공유 | 페이지에서 조회 후 props 전달 — 두 화면의 로딩·오류 분기가 중복되어 기각. HTTP는 여전히 api 모듈에만 존재(§9 준수) |
| 정렬을 `startedAt` 1컬럼만 활성 | Swagger에 허용 필드 미기재 — 400을 유발할 수 있는 추측 요청 금지 | 전 컬럼 활성 후 오류 시 비활성 — 오류를 UX로 노출하는 셈이라 기각 |
| Phase 1 `LogRepository` 인터페이스 폐기 | async 전환 시 TanStack Query 훅이 곧 경계가 됨. 인터페이스를 유지하면 훅 위에 한 겹 더 생김 | repository를 async로 바꿔 유지 — 불필요한 추상화(규칙 §1) |
