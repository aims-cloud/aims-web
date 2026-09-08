# Tasks: 관측 로그 관리 UI

**Input**: Design documents from `/specs/011-log-management/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: 명세에 테스트 요청 없음 — 검증은 quickstart.md 브라우저 절차 + lint/build 게이트.

**Organization**: User Story(US1~US6)별 독립 구현·검증.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Excel 원본 asset 복사 — `src/features/alarm/assets/excel.svg` → `src/features/log-management/assets/excel.svg` (research R-5, feature 간 import 금지)

## Phase 2: Foundational (모든 US의 전제)

- [X] T002 [P] LogEntry·LogResult 타입 정의(data-model.md) in `src/features/log-management/types/log.ts`
- [X] T003 fixture 26건 작성(결과 3종·null 필드·생성 일시 2026-02~03 분포·대소문자 혼합 — Figma 표본 텍스트 재사용, 전체 건수는 배열 길이로만 노출) in `src/features/log-management/mocks/logs.ts` (depends on T002)
- [X] T004 [P] repository 경계 — `LogRepository` 인터페이스(listLogs/getLogById, 동기) in `src/features/log-management/repository/logRepository.ts` + fixture 구현 in `src/features/log-management/repository/fixtureLogRepository.ts` (depends on T002, T003)
- [X] T005 [P] 필터 모델(isValidRange·matchesLogFilter — 기간 양 끝 포함·검색 5필드 부분 일치 대소문자 무시·AND, 접속 IP 제외) in `src/features/log-management/model/logFilters.ts` (depends on T002)
- [X] T006 [P] 표현 모델(LOG_RESULT_LABELS/COLORS·displayValue·formatUser) in `src/features/log-management/model/logPresentation.ts` (depends on T002)
- [X] T007 shared KeyValueTable 단일 쌍 행 전체 폭 개선 — grep 결과 009에 홀수 사용처 존재해 필러 제거 대신 opt-in `fullWidthLastRow` prop(기본 false, 기존 렌더 보존)으로 조정(research R-4 최종 판정) in `src/shared/components/KeyValueTable.tsx`
- [X] T008 라우트 2종 + 페이지 스켈레톤 — `src/app/router.tsx`에 `/observability/log`(pageElements/pageHandles)·children `observability/log/:logId` 추가(contracts C-3), `src/pages/LogManagementPage.tsx`·`src/pages/LogManagementDetailPage.tsx` 빈 골격 생성

**Checkpoint**: `/observability/log` 진입 시 빈 페이지 렌더, build 통과

## Phase 3: US1 — 로그 목록 조회 (P1) 🎯 MVP

**Goal**: 8컬럼 정렬·페이징 목록 (Figma 10:37545)

**Independent Test**: quickstart US1 — 26건·"-"·Badge 3종·정렬·페이징

- [X] T009 [P] [US1] 결과 Badge(LogResultBadge — union 매핑, 텍스트 포함) in `src/features/log-management/components/LogResultBadge.tsx`
- [X] T010 [US1] 로그 테이블(8컬럼 전 정렬·useClientPagination·단일 선택 rowSelection·빈 상태 분기·기간 무효 시 isError/errorMessage props, 고정 높이 grid 래퍼는 페이지가 제공) in `src/features/log-management/components/LogTable.tsx` (depends on T009)
- [X] T011 [US1] LogManagementPage 목록 배선(fixtureLogRepository.listLogs + 사전 필터 자리 + 테이블) in `src/pages/LogManagementPage.tsx` (depends on T010)
- [X] T012 [US1] 브라우저 검증(quickstart US1) + Figma 10:37545 대조·보정

**Checkpoint**: 목록 조회 단독 데모 가능 (MVP)

## Phase 4: US2 — 로그 상세 조회 (P1)

**Goal**: 하단 패널 + 상세 페이지 (Figma 10:37545 하단·10:40760)

**Independent Test**: quickstart US2 — 행 선택 패널·상세 이동·URL 직접 접근·Not Found

- [X] T013 [P] [US2] KV 구성(LogDetailTable — 화면/사용자(formatUser), 접속 IP/작업, 내용/결과 Badge, 생성/완료 일시, 설명 단일 전체 폭 행 — shared KeyValueTable 사용) in `src/features/log-management/components/LogDetailTable.tsx`
- [X] T014 [US2] 하단 패널(Tabs 'primary' ['상세'] + 절대 배치 tertiary "상세 보기" → navigate) in `src/features/log-management/components/LogBottomPanel.tsx` (depends on T013)
- [X] T015 [US2] 상세 페이지("상세 정보" 카드 — 010 ContentCard 패턴 + LogDetailTable, getLogById null → Not Found 안내) in `src/pages/LogManagementDetailPage.tsx` (depends on T013)
- [X] T016 [US2] LogManagementPage에 행 선택→하단 패널 배선 후 브라우저 검증(quickstart US2 — URL 직접 접근·LNB 활성 유지·Not Found 포함) in `src/pages/LogManagementPage.tsx` (depends on T014, T015)

**Checkpoint**: P1 완성

## Phase 5: US3 — 기간 필터 (P2)

**Goal**: DateField 범위 필터 + 무효 기간 오류 상태

**Independent Test**: quickstart US3

- [X] T017 [US3] 툴바 골격 + 기간 필터(DateField isRange·무효 시 필드 오류 문구 — 설치본 DateField 오류 prop 확인 R-8 확정) in `src/features/log-management/components/LogToolbar.tsx`
- [X] T018 [US3] LogManagementPage 배선 — matchesLogFilter 기간 적용·무효 시 Table 오류 상태·필터 변경 시 pageIndex 0(FR-014), 브라우저 검증(quickstart US3) in `src/pages/LogManagementPage.tsx` (depends on T017)

## Phase 6: US4 — 검색 필터 (P2)

**Goal**: 5필드 부분 일치 검색, 기간과 AND

**Independent Test**: quickstart US4

- [X] T019 [US4] LogToolbar에 SearchInput 추가(onSearch 확정) + 페이지 배선(AND 결합·초기화 시 1페이지·검색 결과 없음 문구 분기), 브라우저 검증(quickstart US4 — 접속 IP 미매칭 포함) in `src/features/log-management/components/LogToolbar.tsx`·`src/pages/LogManagementPage.tsx`

## Phase 7: US5 — 새로고침 초기화 (P2)

**Goal**: 필터·정렬·페이지·선택 초기화

**Independent Test**: quickstart US5

- [X] T020 [US5] refresh IconButton + toolbarKey 재마운트 + 정렬·페이지·선택 초기화 배선, 브라우저 검증(quickstart US5) in `src/features/log-management/components/LogToolbar.tsx`·`src/pages/LogManagementPage.tsx`

## Phase 8: US6 — Excel 버튼 (P3)

**Goal**: 시각 표시 + accessible name (Clarifications)

**Independent Test**: quickstart US6

- [X] T021 [US6] Excel asset 버튼(aria-label "Excel 내보내기", 동작 없음) 툴바 우측 배치, 브라우저 검증(quickstart US6) in `src/features/log-management/components/LogToolbar.tsx`

## Phase 9: Polish & Cross-Cutting

- [X] T022 접근성 검증(FR-018·019 — Tab 이동으로 필터·행 선택·페이지네이션·상세 보기 조작, 아이콘 accessible name) 및 보정
- [X] T023 `npm run lint`·`npm run build` 통과, 콘솔 오류 0·네트워크 요청 0 확인
- [X] T024 목록·상세 Figma(10:37545·10:40760) 최종 대조·보정, research.md 최종 판정 2건(R-4 홀수 사용처·R-8 DateField 오류 prop) 기입

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → US2(US1 테이블·페이지 의존) → US3 → US4(US3 툴바 의존) → US5 → US6 → Polish
- Phase 2 내 병렬: T002 완료 후 T004∥T005∥T006, T007∥T008 독립.

## Parallel Example: Phase 2

```text
T002 types → (T003 fixtures) → T004 repository ∥ T005 filters ∥ T006 presentation ∥ T007 KeyValueTable ∥ T008 routes
```

## Implementation Strategy

MVP = Phase 1~3(US1 목록). 이후 US2로 P1 완성 → 필터 3종(US3~US5) → Excel(US6) → Polish. 각 Checkpoint에서 quickstart 해당 절 수행.


---

# Phase 2 Tasks: API 연동 (2026-09-08)

**Input**: spec.md FR-022~037, plan.md Phase 2, data-model.md Phase 2, contracts/api-contract.md·log-query-contract.md·shared-api-client-dependency.md, api-ui-differences.md, research.md R-10~R-25, quickstart.md Phase 2

**Prerequisites**: 공통 API Client·인증 feature **023-common-api-auth 구현 완료(2026-09-08)** — `src/shared/api`(apiClient·ApiError), `src/features/auth`(로그인·복원·로그아웃·RequireAuth). 계약: `specs/023-common-api-auth/contracts/api-client-contract.md`·`usage-guide.md`. 023 실측 완료(로그인·갱신 정상). **단, 감사 로그 endpoint 가 유효 ADMIN 토큰에도 403 을 반환한다(LOG-API-UI-DIFF-016, 백엔드 권한 설정 문제)** — 백엔드 수정 전까지 T026 실측과 브라우저 검증 task(T036 이후)는 완료 처리하지 않는다. 코드 task(T027~T035 구현 부분)는 진행 가능.

**Tests**: 명세에 자동 테스트 요청 없음 — quickstart.md Phase 2 절(P2-1~P2-8) 브라우저 검증 + lint/build 게이트.

**완료 처리 규칙**: API 미지원(Excel)·미검증(실측 대기 4건) 항목은 체크하지 않는다. "확인 후 갱신" task는 실측 결과가 문서에 기록됐을 때만 체크한다.

**Organization**: Phase 1 T001~T024(완료)는 위에 보존. Phase 2는 T025부터 사용자 지정 작업 순서(1~10)를 Phase 10~19로 배치하고, 각 task에 관련 User Story(US1~US6)를 표기한다.

## Phase 10: API 계약·차이 대응표 확정 (작업 순서 1)

- [X] T025 공통 API Client 선행 확인(2026-09-08: 023 구현 확인 — `get<T>` 가 data 반환·`success=false` throw 라 `fetchAuditLogs` 반환 타입만 조정, contracts/log-query-contract §2 갱신) — `src/shared/api`에 `get<T>(path,{params,signal})`·`ApiError.status`·Bearer 자동 주입·비-2xx throw가 존재함을 contracts/shared-api-client-dependency.md §1·§2와 대조하고, 불일치 시 `auditLogApi.ts` 설계만 맞춘다(shared 수정 금지). 결과를 `specs/011-log-management/research.md` R-25에 기록
- [ ] T026 인증 실측(인증정보 제공 시, 토큰은 MCP env로만) — `getAuditLogs` 표본 1건·`getAuditLog` 표본 1건·미존재 logId·`from/to` 포맷 후보·`sort` 필드 후보를 각 1회 호출해 `specs/011-log-management/contracts/api-contract.md` §2·§3·§4의 "미기재"와 `specs/011-log-management/api-ui-differences.md` DIFF-003 잔여·004 잔여·005·007·011을 실측값으로 갱신. 응답 본문(로그 내용)은 문서에 옮기지 않고 형태만 기록. **실측 못 하면 미체크 유지**

## Phase 11: DTO·mapper·조회 조건·query key (작업 순서 2 — Foundational)

- [X] T027 [P] 타입 개정 — `LogResult`를 `'success' | 'failure'`로, `createdDate` 제거, `createdAt: Date` 추가, `userId`·`accessIp`를 `string | null`로 in `src/features/log-management/types/log.ts` (data-model Phase 2)
- [X] T028 [P] 적용 조회 조건 모델 — `AppliedLogQuery`·`LogSortColumn('createdAt')`·`initialLogQuery(today)`(from=to=오늘 로컬, page 1, size 10, sort null)·`withRange/withKeyword/withSort`(page→1)·`withPage` in `src/features/log-management/model/logQuery.ts` (contracts/log-query-contract §1; DIFF-004 주석 4줄: 화면 "전체 기본"/Swagger "from·to 미지정 시 오늘"/처리 "오늘~오늘 표시"/제한 "from·to 포맷 실측 전")
- [X] T029 DTO + fetch — `ApiResponse<T>`·`PageResponse<T>`·`AuditLogListItemResponse`(전 필드 optional, `result?: string`)·`AuditLogDetailResponse`·`AuditLogListParams`, `fetchAuditLogs(params, signal)`·`fetchAuditLog(logId, signal)`가 공통 apiClient만 호출 in `src/features/log-management/api/auditLogApi.ts` (상단 DIFF-012 주석: 공통 클라이언트 의존·토큰 미취급; DTO 선언부 DIFF-010 주석: required/nullable 미선언) (depends on T025)
- [X] T030 mapper — `MappingError(field)`(값 비포함), `mapResult`(SUCCESS/FAILURE만, 그 외 throw — DIFF-001 주석), `mapLogId`(safe integer→string — DIFF-009 주석), `parseApiDateTime`·`formatDateTime`(로컬·초 절삭 — DIFF-003 주석, 오프셋 없는 문자열 임시 처리 명시), `nullableText`, `mapListItem`(userId/accessIp null — DIFF-002 주석), `mapDetail`, `mapListPage`(`success!==true`/items 누락 throw — DIFF-011 주석), `serializeRange`(임시 'YYYY-MM-DD' 그대로 — DIFF-004 주석), `SORT_FIELD_BY_COLUMN={createdAt:'startedAt'}`·`toSortParam`(DIFF-007 주석), `toListParams`(keyword ''→생략, 후처리 없음 — DIFF-005 주석) in `src/features/log-management/api/auditLogMapper.ts` (depends on T027, T028, T029)
- [X] T031 query hooks — `auditLogKeys.list(q)`(q 전체)·`detail(logId)`, `useAuditLogList(q, enabled)`(queryFn signal 전달→`mapListPage`, placeholderData 미사용, refetchInterval 없음), `useAuditLogDetail(logId)`(enabled `/^\d+$/`), `classifyDetailError`(404→not-found, 401|403→forbidden, 그 외→server — DIFF-011 주석), retry에서 404/401/403 제외 in `src/features/log-management/api/auditLogQueries.ts` (depends on T030)
- [X] T032 [P] 표현 모델 개정 — `LOG_RESULT_LABELS/COLORS` 2종, `formatUser`가 `userId null`이면 이름만 in `src/features/log-management/model/logPresentation.ts`; `LogResultBadge`는 union 축소로 무변경 확인 in `src/features/log-management/components/LogResultBadge.tsx` (depends on T027)
- [X] T033 [P] 필터 모델 축소 — `matchesLogFilter`·`EMPTY_LOG_FILTER`·`LogFilter` 제거, `isValidRange`만 유지 in `src/features/log-management/model/logFilters.ts` (depends on T028)

**Checkpoint**: `npm run build`에서 새 모듈 타입 오류 0(페이지는 아직 fixture 사용 — 다음 Phase에서 교체)

## Phase 12: 목록 API 연결 (작업 순서 3 — US1 P1) 🎯 MVP

**Goal**: 오늘~오늘 기본 기간으로 서버 목록 1페이지 표시(FR-022·024·026 기본 기간)

**Independent Test**: quickstart P2-1 — 진입 시 요청 1건(page=1&size=10&from/to=오늘), 로딩→목록, 전체 건수=totalElements

- [X] T034 [US1] LogTable 서버 모드 — `useClientPagination` 제거, props `items·totalCount·pagination·onPaginationChange·sorting·onSortingChange·isLoading·isError·errorMessage·emptyMessage·rowSelection·setRowSelection`로 개정, `createdAt` 컬럼만 `enableSorting`, 나머지 7컬럼 `enableSorting:false`, `pageResetKey` effect 제거 in `src/features/log-management/components/LogTable.tsx` (DIFF-006 주석: pageIndex+1↔page·totalCount=totalElements·현재 페이지만 보유; DIFF-007 주석: 정렬 허용 필드 미기재→startedAt만) (depends on T031, T032)
- [X] T035 [US1] LogManagementPage 목록 배선 — `applied` state(`initialLogQuery(new Date())`), `rangeValid=isValidRange`, `useAuditLogList(applied, rangeValid)`, Table에 `items=data?.items??[]`·`totalCount=rangeValid?data?.totalElements??0:0`·`pagination={pageIndex:applied.page-1,pageSize:applied.size}`·`isLoading=rangeValid&&isPending`·`isError=!rangeValid||isError`·`errorMessage` 분기·`emptyMessage='검색 결과가 없습니다.'`, fixture import 전부 제거 in `src/pages/LogManagementPage.tsx` (DIFF-013 주석: enabled 계산부) (depends on T034)
- [ ] T036 [US1] 브라우저 검증 quickstart P2-1(초기 요청 파라미터·로딩·totalElements 일치·0건 문구) + Figma 10:37545 대조(레이아웃 무변화)

**Checkpoint**: 서버 목록 1페이지 단독 데모(MVP)

## Phase 13: 기간·검색·정렬·페이지네이션 연결 (작업 순서 4 — US1·US3·US4)

**Goal**: 모든 조회 조건이 서버로 전달되고 결과를 바꾸는 조건 변경마다 첫 페이지·새 query key

**Independent Test**: quickstart P2-2·P2-3

- [X] T037 [US1] 페이지 이동·정렬 배선 — Table `onPaginationChange→withPage`, `onSortingChange→withSort`(page 1), Table `sorting`은 applied.sort에서 파생(controlled) in `src/pages/LogManagementPage.tsx` (DIFF-014 주석: 필터·정렬 변경 시 page 1) (depends on T035)
- [X] T038 [US3] LogToolbar 기간 초기값·적용 — props `initialRange:{from,to}`로 오늘~오늘 draft 초기화, `onChangeRange`는 확정 값만 부모에 전달, 무효 기간 시 Phase 1 오류 문구 유지 in `src/features/log-management/components/LogToolbar.tsx`; 페이지 `onChangeRange→withRange`(page 1), 무효 시 `enabled=false`(요청 없음) in `src/pages/LogManagementPage.tsx` (depends on T035)
- [X] T039 [US4] 검색 배선 — SearchInput `onSearch(keyword)`만 `withKeyword`(page 1) 호출, 입력(onChange)은 draft 유지로 요청 미발생, X 클릭(onSearch(''))→keyword 제거 in `src/features/log-management/components/LogToolbar.tsx`·`src/pages/LogManagementPage.tsx` (depends on T035)
- [ ] T040 [US1] 브라우저 검증 quickstart P2-2·P2-3 — page=2 요청, sort=startedAt,asc/desc + page 1 복귀, 7컬럼 정렬 비활성, 기간 변경 page 1, 시작>종료 시 Network 요청 없음, 검색 Enter 전 요청 없음, 빠른 연속 변경 시 이전 요청 abort(Network cancelled)·최종 조건 결과만 표시

## Phase 14: 하단 패널·상세 API 연결 (작업 순서 5 — US2 P1)

**Goal**: 하단 패널과 상세 페이지가 공통 상세 query로 접속 IP·사용자 ID 포함 9항목 표시

**Independent Test**: quickstart P2-5·P2-6(1·2)

- [X] T041 [US2] LogBottomPanel — props `{logId, onClickDetail}`, 내부 `useAuditLogDetail(logId)`: pending→"상세 정보를 불러오는 중입니다." / error→`classifyDetailError` 문구(not-found·forbidden·server) / success→`LogDetailTable` in `src/features/log-management/components/LogBottomPanel.tsx` (DIFF-002 주석: 목록에 userId·clientIp 없음→상세 조회, 목록 값 대체 금지) (depends on T031)
- [X] T042 [US2] 상세 페이지 — `logId` 비정수→요청 없이 Not Found(DIFF-009 주석), `useAuditLogDetail`: pending→로딩 문구(Not Found 아님) / not-found→Phase 1 문구 / forbidden→"로그를 조회할 권한이 없습니다." / server→"로그를 불러오지 못했습니다." / success→상세 카드, fixture import 제거 in `src/pages/LogManagementDetailPage.tsx` (depends on T031)
- [X] T043 [US2] 페이지에서 `selectedLogId`(rowSelection 파생)→`<LogBottomPanel logId>` 배선, 페이지 이동·필터 변경 시 선택 해제 in `src/pages/LogManagementPage.tsx` (depends on T041)
- [ ] T044 [US2] 브라우저 검증 quickstart P2-5 — 행 클릭 시 상세 요청 1건·접속 IP·"이름 (id)", "상세 보기" 이동 시 캐시 적중(추가 요청 없음), 새로고침 후 동일 상세, LNB 활성 유지

## Phase 15: 새로고침·선택·오류·로딩 처리 (작업 순서 6 — US5·전 스토리)

**Independent Test**: quickstart P2-4·P2-6

- [X] T045 [US5] 새로고침 — `handleRefresh`: `applied=initialLogQuery(new Date())`, 툴바 key 재마운트, `setRowSelection({})`, 정렬 초기(sort null) in `src/pages/LogManagementPage.tsx` (DIFF-014 주석에 새로고침 항목 추가) (depends on T037, T038, T039)
- [X] T046 [US1] 목록 오류·로딩 상태 확정 — 미인증 403·네트워크 오류·`MappingError`(미지 enum·필수 키 누락)가 모두 Table `isError`+"로그 목록을 불러오지 못했습니다."로 표시되고 빈 목록·fixture로 위장되지 않음을 코드 경로로 확인 in `src/pages/LogManagementPage.tsx`·`src/features/log-management/api/auditLogQueries.ts`
- [X] T047 fixture·repository 삭제 — `src/features/log-management/mocks/logs.ts`, `src/features/log-management/repository/logRepository.ts`, `src/features/log-management/repository/fixtureLogRepository.ts` 삭제, 잔여 import 0건 확인 (depends on T035, T042)
- [ ] T048 [US2] 브라우저 검증 quickstart P2-4·P2-6 — 새로고침 초기화·재요청, `/observability/log/abc` 요청 없음, 미존재 id 404→Not Found(404 아니면 서버 오류 문구 + DIFF-011 갱신), 토큰 없음 403→목록 오류·상세 권한 문구, 백엔드 중단→오류 상태

## Phase 16: Excel 다운로드 (작업 순서 7 — US6 P3)

- [X] T049 [US6] Excel 계약 재확인(2026-09-08 재조회: endpoint 부재 확정 → 미지원 확인으로만 체크, 다운로드 미구현) — Swagger 전 path에서 감사 로그 파일 응답·작업 생성 endpoint 부재를 재조회해 `specs/011-log-management/api-ui-differences.md` DIFF-008에 조회 일자 기록. **부재 확정 시 다운로드 연결·다운로드 상태 UI는 구현하지 않고 이 task를 "미지원 확인"으로만 체크**; endpoint가 존재하면 이 task를 미체크로 두고 spec FR-016·037 개정 clarify로 되돌린다
- [X] T050 [US6] LogToolbar Excel 버튼에 DIFF-008 주석(화면 "Excel 내보내기"/Swagger "endpoint 부재"/처리 "시각 표시·aria-label 유지"/제한 "다운로드 미구현") in `src/features/log-management/components/LogToolbar.tsx` (depends on T049)

## Phase 17: 차이 주석·문서 연결 (작업 순서 8)

- [X] T051 DIFF 주석 전수 점검 — `grep -rn "LOG-API-UI-DIFF-" src/features/log-management src/pages/LogManagementPage.tsx src/pages/LogManagementDetailPage.tsx` 결과가 plan.md Phase 2 주석 위치표 14개 ID·위치와 일치하고, 각 주석이 4줄(화면/Swagger/처리/제한) 형식이며 인증정보·로그 본문·단순 TODO가 없음을 확인
- [X] T052 문서 동기화 — 구현 중 확정된 값(실측 결과·실제 함수명·파일 경로)을 `specs/011-log-management/api-ui-differences.md` "관련 코드 위치" 열, `contracts/log-query-contract.md`, `research.md` R-23(Table controlled 방식 렌더 루프 여부)에 반영. Phase 1 FR·T001~T024 무수정

## Phase 18: 주요 시나리오 검증 (작업 순서 9)

- [ ] T053 [US3] 종료일 경계·시간대 — 종료일 23:59:59(로컬) 로그가 결과에 포함되는지, 표시 일시가 로컬 `YYYY. MM. DD HH:mm:ss`인지 확인. 포함되지 않으면 `serializeRange`만 수정하고 DIFF-004 잔여를 실측값으로 갱신(quickstart P2-7·P2-3). **실측 불가 시 미체크**
- [ ] T054 [US3] 잘못된 기간 시 요청 없음 — 시작>종료에서 Network 무요청 + 기간 오류 문구 + Table 오류 상태(quickstart P2-3-1)
- [ ] T055 [US1] 필터 변경 후 페이지 초기화 — 3페이지에서 기간·검색·정렬 변경 각각 page=1 요청(quickstart P2-3)
- [ ] T056 [US1] 서버 total과 페이지 표시 일치 — 페이징 세트 전체 건수·페이지 수가 응답 totalElements·totalPages와 같고 size=10(quickstart P2-1·P2-2)
- [ ] T057 [US1] null·미지 enum — 완료 일시·화면·설명 null/''→"-", `result` 미지 값 응답(실측 또는 개발 중 응답 가공)→목록 오류 상태이며 성공 Badge로 표시되지 않음(quickstart P2-7)
- [ ] T058 [US4] 빠른 조건 변경 — 검색어·페이지 연속 변경 시 이전 요청 abort, 최종 조건 결과만 표시, 이전 페이지가 새 결과처럼 잔존하지 않음(quickstart P2-3-4)
- [ ] T059 [US2] 상세 URL 직접 접근·오류 구분 — 정상 id 새로고침, 비정수 id, 미존재 id(404), 토큰 없음(403), 백엔드 중단(서버 오류) 각각 문구 구분(quickstart P2-6)
- [ ] T060 [US6] 다운로드 성공·실패 — **Excel API 부재로 범위 밖(DIFF-008). API가 생겨 T049가 재개될 때만 수행. 그 전까지 미체크**

## Phase 19: build·lint·UI 회귀 (작업 순서 10)

- [X] T061 `npm run lint` 0오류·`npm run build` 성공, 콘솔 오류 0, `matchesLogFilter`·`inProgress`·`createdDate`·`fixtureLogRepository` 참조 0건(grep), `src/features/log-management/mocks`·`repository` 부재
- [ ] T062 UI 회귀 — 목록·하단 패널·상세를 Figma 10:37545·10:40760과 대조(컬럼 폭·Badge·KV·상세 카드 무변화), Phase 1 quickstart US1~US6 중 데이터 소스와 무관한 항목(레이아웃·접근성 FR-018·019·Excel 버튼 표시) 재수행
- [X] T063 인증정보·토큰 문자열이 `src/`·`specs/`·커밋 diff에 없음을 grep으로 확인, `.mcp.json`·`.env`가 gitignore 상태 유지

## Phase 2 진행 상태 (2026-09-08)

- 코드 구현 완료: T027~T035·T037~T039·T041~T043·T045~T047·T049~T052·T061·T063. lint 0·build 성공. DIFF 주석 14개 ID 전부 코드에 존재. fixture·repository 삭제.
- **미완(차단)**: 브라우저 검증·실측 task(T026·T036·T040·T044·T048·T053~T060·T062) — `GET /api/v1/monitoring/portal-logs` 가 유효 ADMIN 토큰에도 403 빈 body 를 반환(LOG-API-UI-DIFF-016, 백엔드 권한 설정). 현재 화면은 목록 오류 상태("로그 목록을 불러오지 못했습니다.")·상세 권한 오류 문구로 표시된다. 백엔드 수정 후 quickstart P2-1~P2-8 을 수행한다.
- T060(Excel 다운로드 검증)은 API 부재로 범위 밖 유지.

## Dependencies & Execution Order (Phase 2)

- **차단**: T025(공통 API Client 존재) → T029 이후 전부. T026(실측)은 T053·T057·T059 판정에 선행하지만 코드 구현(T027~T045)은 임시 함수로 진행 가능.
- Phase 11 내: T027 → T028∥T032∥T033, T029 → T030 → T031.
- Phase 12(US1 MVP) → Phase 13(US1·3·4) → Phase 14(US2, T041·T042는 T031 직후 병렬 가능) → Phase 15 → Phase 16(독립 — T049는 언제든) → Phase 17 → 18 → 19.
- 삭제(T047)는 페이지 두 곳의 fixture import 제거(T035·T042) 이후.

## Parallel Example: Phase 11

```text
T027 types ──→ T028 logQuery ∥ T032 presentation ∥ T033 filters
T029 api (T025 후) ──→ T030 mapper (T027·T028 후) ──→ T031 queries
```

## Implementation Strategy

- MVP = Phase 10~12(서버 목록 1페이지). 이후 조건 연결(13) → 상세(14) → 상태 처리(15) → Excel 미지원 확인(16) → 주석·문서(17) → 시나리오(18) → 게이트(19).
- 미검증 항목 규칙: T026·T049·T053·T057(미지 enum 실측)·T060은 실측·계약 확인 없이는 체크하지 않는다. 실측 대기 항목은 mapper 한 함수에 격리되어 있어 코드 구현을 막지 않는다.
