# Implementation Plan: 스케줄러 UI

**Branch**: `develop` | **Date**: 2026-09-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/017-diagnostics-scheduler/spec.md`

## Summary

지능형 예측 진단 > 스케줄러 화면 4종을 구현한다 — 목록(10컬럼·4필드 검색·정렬·클라이언트 페이지네이션·단일 행 선택 + 하단 상세/실행 이력 탭 패널), 전체 페이지 생성/편집 폼(create/edit 모드 재사용, 실행 주기 자세히 → Quartz Cron 설명 모달), 상세 페이지(상세 정보 + 실행 이력), AlertDialog 삭제·즉시 실행 시뮬레이션. 모든 데이터는 `SchedulerRepository` interface 뒤 fixture 구현(mutable, useSyncExternalStore 구독)으로 제공하며 API·cron 엔진·신규 패키지는 사용하지 않는다. 폼 페이지는 IntegratedReportFormPage+ReportForm 구조를, 이력 테이블은 AlarmHistoryTable 구조를, 상태 presenter는 logPresentation 구조를 따른다(research R-3).

## Technical Context

**Language/Version**: TypeScript 5.x + React 19

**Primary Dependencies**: @innogrid/ui@0.0.54(Table·Tabs·Badge·Modal·AlertDialog·Switch·Input·Select·Textarea·SearchInput·Button·IconButton), react-router, Tailwind CSS 4 — 신규 패키지 없음(cron 라이브러리·xlsx 금지)

**Storage**: fixture repository(모듈 메모리 상태 + useSyncExternalStore — 세션 내 유지, 영속화 없음)

**Testing**: 브라우저 수동 검증(quickstart.md 시나리오) + `npm run build` + `npm run lint`

**Target Platform**: 데스크톱 웹(1920px 기준, 작은 화면 가로 스크롤 허용)

**Project Type**: React SPA 프론트엔드(features/pages 구조)

**Performance Goals**: 해당 없음(fixture 수십 건 규모 클라이언트 연산)

**Constraints**: API·fetch/axios/서버 URL/인증 헤더/polling 금지(FR-031), cron 해석·예약 엔진 금지(FR-015/019), Math.random 금지(FR-026), Figma 생성 코드 복사 금지, 컴포넌트의 fixture 배열 직접 import 금지

**Scale/Scope**: 화면 4종(목록/폼/모달/상세), 라우트 4개, feature 신규 파일 ~15개

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 모든 UI 요소가 MCP/설치본 검증된 innogrid-ui로 매핑(research R-2). 직접 구현은 FieldLabel/FieldError 로컬 헬퍼뿐 — innogrid에 Label/폼 오류 컴포넌트가 문서화되어 있지 않고 ReportForm 기존 선례를 그대로 재사용하므로 신규 직접 구현이 아님. |
| II. Spec-Driven | PASS(충돌 1건 명시) | FR-006 문구(Completed=normal 계열)와 Figma(초록)·SC-002가 충돌 — research R-1f에서 Figma 우선으로 결정하고 보고에 명시. 임의 은폐 없음. |
| III. Reuse | PASS | 폼 페이지·하단 패널·이력 테이블·presenter·fixture repo·라우팅 전부 기존 선례 복제(research R-3). |
| IV. Type Safety | PASS | Scheduler/SchedulerRun/SchedulerDraft/SchedulerRepository 명시 타입(data-model.md), any·단언 없음. |
| V. Minimal Scope | PASS | Figma에 없는 카드·필터·통계 UI 추가 없음. 013 ResourceUsagePage 선택 결함은 범위 밖 유지. |

**Post-Design Re-check**: PASS — Phase 1 산출물(data-model·ui-contract)에 신규 위반 없음.

## Project Structure

### Documentation (this feature)

```text
specs/017-diagnostics-scheduler/
├── spec.md
├── plan.md              # 이 파일
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks 산출(이 명령에서 생성 안 함)
```

### Source Code (repository root)

```text
src/
├── app/
│   └── router.tsx                              # [수정] pageElements/pageHandles 각 1줄 + 수동 자식 라우트 3개(create → :schedulerId → :schedulerId/edit)
├── pages/
│   ├── SchedulerPage.tsx                       # [신규] 목록 — 툴바+테이블+하단 패널 조합, 선택·삭제·즉시 실행 상태
│   ├── SchedulerDetailPage.tsx                 # [신규] 상세 — 상단 버튼 3종 + SchedulerDetailGrid + 실행 이력 영역, 미존재 id 가드
│   └── SchedulerFormPage.tsx                   # [신규] 생성/편집 — mode: 'create'|'edit', 미존재 id 가드(edit)
└── features/diagnostics-scheduler/
    ├── types/scheduler.ts                      # [신규] Scheduler·SchedulerStatus·SchedulerRun·SchedulerDraft·RESOURCE_TYPE_OPTIONS
    ├── repository/schedulerRepository.ts       # [신규] SchedulerRepository interface  [Phase 2 삭제]
    ├── mocks/fixtureSchedulerRepository.ts     # [신규] mutable fixture 구현(list/get/create/update/remove/runNow/listRuns/subscribe)  [Phase 2 삭제]
    ├── model/
    │   ├── schedulerPresentation.ts            # [신규] 상태 라벨·Badge 색 매핑, 날짜 포맷, boolean 표기, displayValue, 검색 필터
    │   └── cronHelpContent.ts                  # [신규] Cron 도움말 읽기 전용 상수(안내·필드 표·특수문자·예제)
    └── components/
        ├── SchedulerToolbar.tsx                # [신규] 생성·편집·삭제·즉시 실행 + 검색 + Excel/새로고침
        ├── SchedulerTable.tsx                  # [신규] 10컬럼, 단일 선택(015 수정판 wrapper), 정렬·페이지네이션
        ├── SchedulerStatusBadge.tsx            # [신규] presentation 매핑 1줄 렌더(로그 선례)
        ├── SchedulerBottomPanel.tsx            # [신규] 상세/실행 이력 Tabs + 상세 보기 버튼
        ├── SchedulerDetailGrid.tsx             # [신규] KeyValueTable 2열 11필드(하단 패널·상세 공유 — FR-009)
        ├── SchedulerHistoryToolbar.tsx         # [신규] 이력 검색 + Excel/새로고침(하단 패널·상세 공유)
        ├── SchedulerHistoryTable.tsx           # [신규] 이력 5컬럼(하단 패널·상세 공유 — FR-010/021)
        ├── SchedulerForm.tsx                   # [신규] 7필드 폼 + 하단 액션 바(ReportForm 구조)
        └── CronHelpModal.tsx                   # [신규] Modal {width:740} + cronHelpContent 렌더

src/shared/assets/icons/  # 기존 excel.svg·refresh 아이콘 재사용(feature 복사 선례) — 신규 Figma export 불필요 판단(목록 화면과 동일 아이콘)
```

**Structure Decision**: 기능 중심 구조(`features/diagnostics-scheduler` + `src/pages`) — 사용자 지정 구성(components/model/mocks/repository/types)과 011~016 선례를 그대로 따른다. 페이지는 조합·라우팅 연결만 담당하고 비즈니스 로직은 feature 내부에 둔다.

## Complexity Tracking

위반 없음 — 표 생략(FieldLabel/FieldError는 기존 ReportForm 선례 재사용으로 Design System First 예외에 해당하지 않음).

# Phase 2: API 연동 계획 (2026-09-14)

Phase 1 계획·결정은 위에 그대로 보존한다. 기준: [contracts/api-contract.md](./contracts/api-contract.md) · [contracts/api-query-contract.md](./contracts/api-query-contract.md) · [api-ui-differences.md](./api-ui-differences.md)(SCHEDULER-API-UI-DIFF-001~024) · spec Clarifications 2026-09-14(Q1~Q5) · research R-5~R-9.

## Summary (Phase 2)

스케줄 목록(서버 검색·정렬·페이지)·상세·생성·편집(설명 등 6필드, 스케줄 ID 불변)·삭제(`ids`)·즉시 실행(동기 완료)·실행 이력(서버 페이지)·리소스 종류·실행 주기 검증 미리보기를 `/scheduler/schedules*`·`/scheduler/workloads/resource-types`로 연동한다. 동기 fixture repository(`SchedulerRepository`·`useSyncExternalStore`)는 TanStack Query 훅으로 전환하고 삭제한다. 023 공통 `apiClient`, 025 공통 토스트, 011 서버 페이지네이션 선례를 재사용한다. UI 구조·컴포넌트·Phase 1 완료 이력(T001~T033)은 유지한다.

## Technical Context (Phase 2)

- **Dependencies**: @tanstack/react-query 5(기존), `src/shared/api`(023), `src/shared/notification/mutationToast.ts`(025), 011 `LogTable` controlled 정렬·페이지 패턴. 신규 패키지 없음(cron 파서·xlsx 금지 유지).
- **Storage**: 서버. QueryClient 캐시가 유일한 서버 데이터 출처(별도 snapshot·모듈 상태 없음). 폼 draft·탭·선택·검색 입력·목록 query 조건은 컴포넌트/페이지 로컬 상태.
- **Testing**: lint·build + quickstart §C(실서버 조회·validate, 변경·오류 경로는 `window.fetch` 대체, 실서버 변경은 승인된 테스트 스케줄로만).
- **Constraints**: Quartz 6필드·KST 해석·최소 60초(서버 판정, 클라이언트는 계약 문면 검증만), 즉시 실행 동기·중복 실행 위험(자동 재시도 금지), 폴링 없음(Q1), Excel 미지원(Q2), 이력 검색 현재 페이지(Q3), 인증정보 미기록, fixture fallback 금지.
- **Unknowns**: NEEDS CLARIFICATION 없음(Clarify 2026-09-14 완료). 백엔드 확인 항목은 api-ui-differences §F. 서버 스케줄 0건이라 목록·이력 행은 미실측 → 구현 착수 시 재확인(FR-041).

## Constitution Check (Phase 2)

| 원칙 | 판정 | 근거 |
|---|---|---|
| I. Design System First | PASS | 신규 UI는 Table `isLoading/isError`·controlled 정렬/페이지(011 검증), Select `isLoading/isError`, Button `disabled`+툴팁, 텍스트 안내 1~2줄. 직접 구현 추가 없음(FieldLabel·FieldError는 Phase 1 선례) |
| II. Spec-Driven | PASS | endpoint·필드·409/400 조건 전부 Swagger description·실측. 편집 제한 등 미서술 정책은 확정하지 않고 §F(Q4) |
| III. Reuse | PASS | 023 client, 025 토스트, 011 서버 페이지 패턴, 005~007 mapper·오류 분류, Phase 1 컴포넌트 전부 유지 |
| IV. Type Safety | PASS | DTO optional + `MappingError`, `SchedulerStatus`에 `'Unknown'`, `SchedulerListQuery`·`RunsListQuery`·`CronPreview` 명시 타입 |
| V. Minimal Scope | PASS | 데이터 계층 교체·컴포넌트 props 확장·상세 2행·검증 문구·도움말 주석에 한정. 다른 feature 수정 없음. 실행 상세·엔진/정책 필드 미도입 |

**Post-Phase-1 재평가**: PASS 유지. Complexity Tracking 추가 없음.

## Project Structure (Phase 2 변경분)

```text
src/
├── pages/diagnostics/
│   ├── SchedulerPage.tsx            # [수정] useSchedulesQuery(query)·로컬 query 상태·선택 규칙·즉시 실행/삭제 mutation·로딩/오류
│   ├── SchedulerDetailPage.tsx      # [수정] useScheduleQuery 5상태·useScheduleRunsQuery·편집/삭제/즉시 실행 연동
│   └── SchedulerFormPage.tsx        # [수정] create/edit mutation, edit는 useScheduleQuery 프리필·5상태, 성공 시 응답 id로 이동
└── features/diagnostics-scheduler/
    ├── api/schedulerApi.ts · schedulerMapper.ts · schedulerQueries.ts   # [신규]
    ├── hooks/useSchedulerQueries.ts · useSchedulerMutations.ts         # [신규]
    ├── model/schedulerQuery.ts       # [신규] 목록·이력 query 타입·초기값·with* 헬퍼
    ├── model/schedulerValidation.ts  # [수정] 계약 문면 검증(형식·길이·6필드), existingIds 제거
    ├── model/cronHelpContent.ts      # [수정] 6필드·미지원 주석 항목
    ├── model/schedulerPresentation.ts# [수정] Unknown 매핑, filterSchedulers 삭제
    ├── types/scheduler.ts            # [수정] id=PK·scheduleKey·statusRaw·lastRunMessage·nextRunAt·Unknown, RESOURCE_TYPE_OPTIONS·ManualRunResult 삭제
    ├── repository/schedulerRepository.ts · mocks/fixtureSchedulerRepository.ts  # [삭제]
    └── components/
        ├── SchedulerTable.tsx        # [수정] controlled sorting/pagination·totalCount·isLoading/isError
        ├── SchedulerHistoryTable.tsx # [수정] 동일 + 이력 정렬 허용 필드
        ├── SchedulerToolbar.tsx      # [수정] Excel disabled+툴팁, isRefreshing, 즉시 실행 disabled 조건·isRunning
        ├── SchedulerHistoryToolbar.tsx # [수정] Excel disabled+툴팁, placeholder "현재 페이지에서 검색", isRefreshing
        ├── SchedulerForm.tsx         # [수정] 리소스 종류 API 옵션, 형식 검증, cron blur 미리보기, 사용 여부 안내, isSubmitting
        ├── SchedulerDetailGrid.tsx   # [수정] 다음 실행 예정·최근 실행 메시지 2행
        ├── SchedulerBottomPanel.tsx  # [수정] useScheduleRunsQuery(id, query, active) 직접 사용(feature 내부)
        └── SchedulerStatusBadge.tsx  # [수정] Unknown(neutral+원문)
```

**Structure Decision**: 도메인 소유 유지(`features/diagnostics-scheduler`), 다른 feature 의존 없음. 하단 패널은 같은 feature 안이므로 훅을 직접 사용한다(006의 slot 주입은 feature 간 경계 때문이었음). 페이지는 훅 조합·라우팅·로컬 상태만 담당.

## 설계 결정 요약 (Phase 2)

| 결정 | 근거 | 대안 |
|---|---|---|
| fixture repository → TanStack Query 훅, repository·mocks 삭제 | 서버 페이지·비동기·mutation pending·토스트에 동기 interface 부적합(DIFF-001). Query cache 단일 출처(중복 snapshot 금지) | repository를 async로 유지 + 캐시 수동 — Query와 중복, 기각 |
| query key = `{keyword, page, size, sort}` 전부 포함 | 모두 서버 파라미터(DIFF-005). 007과 달리 정렬·페이지가 서버 계약에 있음 | — |
| 서버 페이지만(`useClientPagination` 제거), Table controlled | 중복 페이지네이션 금지, 011 `LogTable` 선례 | — |
| 식별자 이원화(PK 라우트 / 업무 키 표시) | DIFF-002 | 업무 키 라우트 — 조회 endpoint가 PK만 받음, 기각 |
| 상태 매핑 null→Pending, 미지 값→Unknown | Completed로 변환 금지(DIFF-004) | — |
| 시작/종료 null 표시 | Running: 종료 "-" / 실행 전(Pending): 둘 다 "-" | — |
| 리소스 종류 API 옵션, Figma 필수 유지, 응답 빈 값 "-" | DIFF-010 | fixture enum(Storage 없음), 기각 |
| Cron: 클라이언트 6필드·길이 검증 + `validateCron` blur 미리보기(서버 `localTime`·`timezone` 그대로 표시, 브라우저 재계산 없음) + 도움말 미지원 주석 | DIFF-013. 필드 수만 맞아도 유효 보장하지 않음 — 미리보기·서버 400이 최종 판정 | 브라우저 Quartz 파서 도입(엔진 금지), 기각 |
| 편집: `scheduleId` 생략·disabled+안내, 엔진/정책 필드 생략(기존 유지) | DIFF-012·015 — 부분 갱신 계약이라 전체 교체 유실 없음 | — |
| 실패 시 draft 유지, message 토스트(필드 오류 스키마 없음) | DIFF-014 | — |
| 성공 후 응답 `id`(PK)로 상세 이동 | FR-016·024 개정 | — |
| 삭제: `ids=[id]` 1회, 실행 중 409 유지, 문구 "실행 이력 함께 삭제" | DIFF-018. 실행 취소·강제 종료 호출 없음 | — |
| 즉시 실행: 동기 완료 → 응답 status로 결과 토스트(COMPLETED positive / FAILED issue / 요청 실패 negative), pending 중 버튼 비활성, **자동 재시도 없음**, timeout은 "요청 실패 + 이력 확인 안내" | DIFF-016·017. "접수" 응답이 아니므로 접수 문구 미사용. 결과는 이 mutation 응답만 사용(다른 사용자 실행 혼동 방지) | 폴링 추적 — 동기 API에 불필요, Q1 기각 |
| 상태 갱신 = 수동 새로고침·재진입만 | Clarify Q1=A, 폴링·이벤트 계약 없음 | 조건부 폴링(기각) |
| Excel 비활성+툴팁 | Clarify Q2=A, API 없음 | CSV·숨김(기각) |
| 이력 검색 = 현재 페이지 클라이언트 필터 명시 | Clarify Q3=A | 비활성·100건 선로드(기각) |
| Running 중 편집 활성 | Clarify Q4=A | — |
| 상세 카드 2행 추가 | Clarify Q5=A | — |
| 토스트 중복 방지 | 025 MutationCache 1회, `validateCron`은 meta 없음(인라인만), 재조회 결과로 토스트 생성 금지 | — |
| DIFF 주석 `// SCHEDULER-API-UI-DIFF-0NN: <요구> ↔ <계약> → <처리·제한>` | 대응표와 동일 ID | — |

## Phase 0/1 산출물 (Phase 2)

- research.md R-5~R-9, data-model.md §Phase 2, contracts/api-contract.md, contracts/api-query-contract.md, quickstart.md §C, api-ui-differences.md(DIFF-001~024)
