# Research: 관측 로그 관리 UI

조사일: 2026-09-02. Figma 2개 노드(스크린샷 + 목록 metadata 세분 조사) + innogrid-ui 기검증 기록(003~010 research·메모리) + 기존 코드 선례.

## R-1. Figma 조사

### R-1a. 목록 (10:37545 — metadata 세분 + 스크린샷)

- breadcrumb `CMP > 관측 > 로그 관리`, 타이틀 "로그 관리".
- 필터 행: 날짜 범위 캘린더(YYYY-MM-DD ~ YYYY-MM-DD, 234px) │ 구분선 │ 검색창(260px). **010과 달리 검색대상 드롭다운 없음.** 우측 Excel·새로고침 아이콘(32px).
- 테이블: 8컬럼 **균등 폭(각 203px)** — 생성 일시·완료 일시·사용자·화면·작업·내용·결과·설명, **전 컬럼 정렬 아이콘**. 체크박스 없음. 행 선택 하이라이트(10:110314 — 파란 배경, 단일 선택). 값 없음 "-" 표기(화면·설명). 결과 = 칩(성공 초록).
- 페이징_세트: 페이지 크기 10 · 전체 326 · 1/58 — **fixture 건수로 계산(하드코딩 금지, Clarifications)**.
- 하단 패널(10:38992): 탭_small_세트(탭 1개 "상세") + tertiary "상세 보기"(77px) + 테이블_좌우 KV — 화면/사용자, 접속 IP/작업, 내용/결과(칩), 생성 일시/완료 일시, 설명(단일 행). 라벨 160px. **마지막 단일 행은 값이 전체 폭(1464px)** — 절반 폭 필러 없음.
- 하단 패널 표본 값: 사용자 "관리자 (superadmin)", 접속 IP 192.168.130.251, 내용 로그인, 작업 사용자, 생성/완료 "2025. 02. 05".

### R-1b. 상세 (10:40760 — 스크린샷)

- breadcrumb `CMP > 관측 > 로그 관리 > 로그 관리 상세`, 타이틀 "로그 관리 상세".
- 카드 1장 "상세 정보"(컨텐츠_헤더 44px) + 목록 하단 패널과 동일 KV 9항목. 목록 복귀 버튼 없음(Clarifications — breadcrumb·뒤로가기).

## R-2. innogrid-ui 컴포넌트 채택 (MCP + 설치본 기검증 — 컴포넌트별 근거)

| 컴포넌트 | 채택 | 근거 (검증 이력) |
|----------|------|------------------|
| MainContainer/MainContent/MainHeader/MainNav/BreadCrumb | 간접 사용(AppLayout 경유) | 002에서 검증·AppLayout.tsx가 사용 중. 페이지는 라우트 handle(breadcrumb·title)만 제공 — 중복 작성 금지 |
| DateField | 채택 | 008 검증 — `isRange`, `type:'date'`, startDate/endDate, onChange 튜플. 010 AlarmHistoryPanel 실사용 |
| SearchInput | 채택 | 004~010 실사용 — value/onChange/onSearch/customSize |
| IconButton | 채택(refresh) | 003 검증 icon union — excel 없음 → Excel은 010 원본 asset 버튼(R-5) |
| Table | 채택 | 005~010 실사용 — 정렬·클라이언트 페이징·빈 상태(emptyMessage/emptySearchMessage)·오류 상태(isError/errorMessage, 004 검증)·단일 선택(rowSelection, TBL-INTERACTION-SELECT). 가상 스크롤 → 고정 높이 grid 래퍼(010 h-[560px]) |
| Badge | 채택 | 색 매핑 렌더 확정(008·010): important=초록·error=빨강·normal=파랑 |
| useTableSort / useTablePagination | 채택 | 005~010 실사용. `setPagination`으로 필터 변경 시 pageIndex 0 리셋(FR-014) |
| Tabs | 채택(type 'primary' = 탭_small) | 010 확정(TAB-LAYOUT-VARIANT) — 하단 패널 '상세' 탭 |
| Button | 채택(tertiary '상세 보기') | color union 설치본 확정(010) |

MCP 문서와 설치본이 갈린 항목: 이번 범위에서는 없음(전부 기검증 API). 새 MCP 조회가 필요한 미검증 컴포넌트 없음.

## R-3. 기존 코드 재사용

- **AppLayout.tsx**: GNB/LNB/브레드크럼 슬롯 — 무수정, 라우트 handle만 추가.
- **010 AlarmHistoryPanel/AlarmHistoryTable**: 필터 행 + 사전 필터 + 고정 높이 테이블 골격 — LogToolbar/LogTable의 직접 선례(011은 필터가 더 단순: 캘린더+검색창만).
- **010 PolicyBottomPanel**: 탭_small + 절대 배치 '상세 보기' — LogBottomPanel 선례.
- **010 AlarmPolicyDetailPage ContentCard**: 상세 카드(헤더 44px) — LogManagementDetailPage 선례. ContentCard는 페이지 지역 함수라 log feature에 동일 패턴 재작성(feature 간 import 금지).
- **007 ActivityLogTable**: 로그성 테이블 ColDef·"-" 처리 선례.
- **shared/components/KeyValueTable.tsx**: R-4 참조.
- **005 NetworkZonePage**: 단일 선택 rowSelection + 하단 패널 + toolbarKey 초기화.

## R-4. KV 표 — shared KeyValueTable 재사용 + 단일 행 전체 폭 개선

- Decision: innogrid에 KV 대응 컴포넌트 부재(005 R-8 전수 대조 기확인) → 사용자 지시대로 shared KeyValueTable 재사용. 단, 현재 구현은 홀수 마지막 행에 **절반 폭 필러**를 넣는데 Figma 011(및 테이블_좌우 패턴 전반)은 **단일 쌍이 전체 폭**(값 1464px)이다 → 필러 제거로 단일 쌍 행이 전체 폭을 차지하게 소폭 수정한다.
- 안전 조건: 기존 사용처(005~007 하단 패널·상세)의 items 개수를 구현 시 전수 확인 — 짝수만 존재하면 렌더 무변화. 홀수 사용처가 있으면 해당 화면 Figma와 대조해 동일 패턴(전체 폭)임을 확인 후 적용.
- Alternatives: alarm처럼 feature 지역 변형 재작성 — 사용자 지시(shared 재사용)와 중복 증가로 기각. labelWidth prop 추가는 이번 요구(160px)에 불필요해 보류.
- 참고: 010의 alarm KeyValueTable(120px 라벨·rows 명시 API)은 알람 Modal 전용으로 잔존 — 이번 변경과 무관.

## R-5. Excel 아이콘 asset

- Decision: 010에서 다운로드한 Figma 원본 `features/alarm/assets/excel.svg`와 동일 아이콘 — **`features/log-management/assets/excel.svg`로 복사**(동일 원본, 목록 아이콘 위치·크기 동일 32px).
- Rationale: feature 간 import 금지(아키텍처 규칙). shared 승격은 alarm feature 수정을 수반해 최소 변경 원칙과 충돌 — 1파일 중복 허용(공통화 기준 규칙). 시각 표시만(Clarifications), aria-label 제공(FR-018).

## R-6. repository 경계 (FR-021)

- Decision: `logRepository.ts`에 `LogRepository` 인터페이스(`listLogs(): LogEntry[]`, `getLogById(id): LogEntry | null`) 정의, `fixtureLogRepository.ts`가 mocks/logs.ts로 구현. 페이지는 인터페이스 타입으로만 소비.
- **동기 함수로 정의** — 가짜 Promise·지연·네트워크 흉내를 만들지 않는다(FR-020). API 전환 시 인터페이스를 async로 바꾸고 TanStack Query를 붙이는 것은 그 시점의 변경.
- Alternatives: async 인터페이스 선반영 — 현재 가짜 비동기를 강제해 기각.

## R-7. 결과(LogResult) 상태 집합

- Decision: `'success' | 'failure' | 'inProgress'` 3종. Badge: important(성공)·error(실패)·normal(진행중). 라벨: 성공/실패/진행중.
- Rationale: Figma 표본은 성공만 노출되나 FR-004(상태 구분)·FR-003("-" — 완료 일시 없음 사례)·FR-017(상태 다양성) 검증에 최소 3종이 필요. 진행중은 완료 일시 null과 자연 결합. 문자열 직접 비교 금지 — union 타입(사용자 지시 5).

## R-8. 잘못된 기간 상태 (FR-011)

- Decision: `isValidRange(start,end)` 판정 → 무효 시 ① DateField 아래 오류 문구(설치본 DateField에 errMessage류 prop이 있으면 사용, 없으면 red-500 12px 텍스트 — 구현 시 확정) ② Table을 `isError` + `errorMessage="유효하지 않은 기간입니다. 시작일과 종료일을 확인해주세요."`로 전환해 목록 결과 미표시.
- Rationale: TBL-FEEDBACK-SWITCH(로딩→오류→빈→검색없음→정상)의 오류 상태 내장 기능 활용(004 검증) — Clarifications "조회 미수행 + 오류 상태".

## R-9. 라우팅·LNB 활성

- `/observability/log`는 menuTree 리프 기존재 — pageElements/pageHandles 등록만. 상세는 children에 `observability/log/:logId` 추가(005 R-9 방식).
- LNB 활성: useMenuActivation의 세그먼트 경계 prefix 매칭(005 R-11a)이 `/observability/log/:logId`에서도 로그 관리 메뉴를 활성 유지 — quickstart 검증 항목.

## 최종 판정 (2026-09-02 구현 완료 후 확정)

- **R-4 KeyValueTable: 홀수 사용처 존재 확인**(009 NodeOverview 9·VmOverview 11·VmGpuInstanceDetail 13 항목 등) → 필러 제거 대신 **opt-in prop `fullWidthLastRow`(기본 false)** 추가로 조정. 기존 화면 렌더 무변화, 011만 true로 사용. Figma 대조로 설명 행 전체 폭 확인.
- **R-8 DateField: `variant: 'default' | 'err'` 존재, errMessage류 prop 없음**(설치본 types.d.ts) → 무효 기간 시 variant 'err' + 필드 아래 red-500 문구 직접 표기 + Table `isError`/`errorMessage`로 목록 미표시. 참고: 달력 UI(react-datepicker range)는 시작>종료 선택을 만들기 어려워 브라우저 재현은 제한적 — 방어 로직(isValidRange)은 코드 경로로 존재.

### 구현 중 발견 사항 (추가)

- **정렬·페이징 훅은 Table을 렌더하는 컴포넌트 내부에 둔다** — 페이지 레벨로 끌어올려 props로 내리자 Table 내부 상태 갱신과 페이지 재렌더(매 렌더 새 filtered 배열)가 맞물릴 수 있는 구조가 됐다. 초기 구현에서 화면 프리즈가 관측되어 005·010 선례(내부 훅 + `pageResetKey` effect로 첫 페이지 리셋)로 회귀·해결. (프리즈의 직접 원인은 탭 CDP 세션 손상과 겹쳐 확정 불가 — 구조는 선례 유지가 안전)
- Sorting 타입은 `SortingState`가 아니라 **`Sorting`으로 export**됨(exports/table.d.ts:16).
- SearchInput의 X(지움) 버튼은 onSearch('')를 함께 발화 — 검색 초기화 UX가 별도 처리 없이 동작.

---

# Phase 2 Research: API 연동 조사 (2026-09-08)

조사 범위: Figma 403-77836 재조사, Swagger MCP(`swagger`: list/get-schema/invoke) + `GET /v3/api-docs`, 현재 구현 코드, 프로젝트 API·상태 관리 규칙(CLAUDE.md §6·§9, constitution II·IV). 인증정보는 이 세션에 제공되지 않아 인증 호출은 수행하지 않았다. 산출물: `contracts/api-contract.md`, `api-ui-differences.md`, spec.md Phase 2 요구사항(FR-022~037).

## R-10. Figma 403-77836 vs 기존 011 명세

- Decision: **UI 변경 없음**. `get_metadata`로 확인한 Section 3(403:77836)의 하위는 `10:37544/10:37545`(목록 1920×1258)와 `10:40759/10:40760`(상세)로, Phase 1 R-1이 조사한 노드와 동일 ID·동일 구조(툴바 캘린더 234 + 검색창 260 + 아이콘 2, 8컬럼×203, 페이징 세트, 하단 패널 탭+tertiary, 테이블_좌우 5행, 상세 카드 컨텐츠_헤더_large + 테이블_좌우).
- 따라서 Phase 2는 데이터 소스 교체이며 컴포넌트 구조·시각 요구사항(FR-001~019)은 그대로다.

## R-11. 해당 화면 API 식별 (Swagger MCP)

- Decision: 태그 `관측 > 로그 관리 (감사 로그)` — `GET /api/v1/monitoring/portal-logs`(getAuditLogs), `GET /api/v1/monitoring/portal-logs/{logId}`(getAuditLog) **2개만** 사용.
- Rationale: 두 endpoint의 description이 화면 컬럼(생성/완료 일시·사용자·화면·작업·내용·결과·설명)과 하단 패널 공용 상세(사용자 ID·접속 IP)를 그대로 명시한다. 전체 335 path를 `log|audit|history|export` 로 대조해 혼동 후보를 배제했다: `/monitoring/logs/system`(DB 시스템 로그)·`/monitoring/logs/search|sources|labels|health`(Loki), resource-explorer 서비스 로그, events, scheduler history, alarms history.
- 감사 로그 변경(POST/PUT/DELETE)·내보내기 endpoint 없음 → 조회 전용, Excel 시각 표시 유지.

## R-12. 목록 API 지원 기능 매트릭스

| 기능 | 지원 | 근거 | 미기재/한계 |
|------|------|------|-------------|
| 목록 | O | `getAuditLogs` | — |
| 상세 | O | `getAuditLog` (logId int64) | 미존재 ID 응답 미기재 |
| 기간 검색 | O | `from`,`to` string | 포맷·양 끝 포함·시간대 미기재. **미지정 시 오늘 00시~현재** |
| 키워드 검색 | O | `keyword` | 대상 필드·매칭·대소문자 미기재 |
| 정렬 | O | `sort` `{필드},{asc|desc}` 기본 `startedAt,desc` | 허용 필드·다중 정렬 미기재 |
| 페이지네이션 | O | `page`≥1 기본 1, `size` 1~100 기본 10, 응답 `items/page/size/totalElements/totalPages` | — |
| Excel 다운로드 | **X** | endpoint 부재 | — |
| 생성/수정/삭제 | **X** | endpoint 부재 | — |

## R-13. 목록 vs 상세 필드 차이

- 목록 `AuditLogListItemResponse`: logId, startedAt, completedAt, userName, screen, action, content, result(SUCCESS|FAILURE), description.
- 상세 `AuditLogDetailResponse`: 위 + **userId, clientIp**.
- 결론: 하단 패널(접속 IP·"이름 (id)")은 상세 API 호출 필수 → 행 선택 시 `getAuditLog` 조회, 패널에 로딩·오류 상태 신설(DIFF-002). Phase 1 `formatUser(entry)`는 목록 행에서는 계산 불가.

## R-14. 스키마 품질 관찰 (nullable·오류)

- 응답 스키마에 `required`·`nullable` 선언이 없다(OpenAPI 3.1인데 type 배열도 미사용) → 어느 필드가 생략될 수 있는지 판정 불가. mapper에서 표시용 필드를 `null | undefined | ''` 모두 "-"로 정규화, 필수 키(logId/startedAt/result) 누락은 오류로 처리(DIFF-010).
- 전 문서 모든 endpoint가 `200`만 문서화. 미인증 실측: **403 + 빈 body**(401 아님, JSON 없음). 404/400 형태 미확인 → Not Found 매핑 조건 clarify(DIFF-011).
- 공통 envelope `ApiResponse*{ success, data, message }`. `success=false` 사용 조건 미기재.

## R-15. 인증 현황 (프로젝트 코드)

- 문서 전역 `Bearer Token`(JWT). 로그인 `POST /api/v1/auth/login {email,password}` → `ApiResponseObject`(data 구조 미상세). refresh/validate endpoint 존재.
- 현재 코드: `src/shared/api` 없음, 로그인·토큰 저장·헤더 주입·401/403 처리 없음. `QueryClient`만 `src/app/providers.tsx`에 배선(002에서 "후속 기능용"으로 선언). 어떤 feature도 아직 실제 API를 호출하지 않는다(`useQuery|fetch|axios` 사용처 0).
- Decision: 011 Phase 2는 공통 인증 계층을 **만들지 않는다**(사용자 지시 — 관리자 자동 로그인 금지, 기존 처리 재사용). 재사용할 기존 처리가 없으므로 인증 계층은 별도 공통 결정으로 분리하고, 그때까지 Phase 2 구현은 차단 상태(DIFF-012, FR-036).

## R-16. 상태 관리·경계 전환 방향 (구현 전 방향만 — 확정은 plan 단계)

- 서버 상태 → TanStack Query(규칙 §6). `LogRepository` 동기 계약(R-6)은 API 단계에서 async로 바뀌는 것이 Phase 1에 예고된 변경이며, 화면 컴포넌트는 `LogEntry`만 소비하는 경계(FR-021)를 유지한다.
- 목록: `useClientPagination` 제거, `pagination`(0-based)→`page`(1-based)·`sorting`→`sort` 문자열 변환은 mapper. `pageResetKey` effect는 query key(page=1) 재설정으로 대체(DIFF-006·007·014).
- 필터: `isValidRange` 게이트 유지 + 무효 시 query `enabled=false`(DIFF-013). `matchesLogFilter`·`createdDate`(클라이언트 비교용 파생 필드)는 서버 필터로 대체되어 제거 후보(DIFF-004·005 확정 후).
- 정렬·페이징 훅을 Table 렌더 컴포넌트 내부에 두는 Phase 1 발견 사항은 유지하되, 서버 요청 파라미터는 페이지 레벨 query key로 올려야 하므로 상태 배치는 plan에서 재검토한다.

## R-17. 조사 한계 및 후속

- 인증정보 미제공으로 `invoke-api-endpoint` 인증 호출(표본 응답, from/to 포맷, keyword 범위, sort 필드, 404 형태) 미수행. 제공 시 MCP env(`API_HEADERS`)로만 주입해 각 1회 호출로 DIFF-003·004·005·007·011 갱신. 토큰·비밀번호는 문서·코드·커밋·메모리에 남기지 않는다.
- clarify 7건(api-ui-differences.md 요약)과 차단 1건(인증) 해소 후 `/speckit-plan`·`/speckit-tasks`로 Phase 2 계획·작업(T025~)을 추가한다. Phase 1 task T001~T024와 FR-001~021 ID는 변경하지 않는다.


## Phase 2 Plan Research (2026-09-08, /speckit-plan)

R-10~R-17(조사)에 이어 설계 결정을 기록한다. clarify 5건(spec Clarifications Session 2026-09-08)을 반영.

## R-18. 미확정 백엔드 사실의 격리

- Decision: 실측 대기 항목(from/to 포맷·양 끝 포함, keyword 범위, sort 허용 필드, 오프셋 없는 date-time)을 각각 mapper 한 함수(`serializeRange`, `toListParams`, `SORT_FIELD_BY_COLUMN`, `parseApiDateTime`)에 격리한다. 실측 후 그 함수와 quickstart 항목만 갱신한다.
- Rationale: 미기재 사항을 추측해 여러 파일에 퍼뜨리면 실측 후 수정 범위가 커진다(constitution II·V).
- Alternatives: 실측까지 Phase 2 전체 보류 — 인증 feature 선행이 이미 차단 조건이므로 설계는 지금, 함수 확정만 뒤로 미룬다.

## R-19. Phase 1 `LogRepository` 경계의 처리

- Decision: 인터페이스·fixture 구현을 **삭제**하고 `api/auditLogQueries.ts`의 훅이 경계가 된다. 컴포넌트는 `LogEntry`만 소비(FR-021 취지 유지).
- Rationale: 동기 repository를 async로 바꾸면 TanStack Query 훅 위에 한 겹이 더 생긴다(불필요한 추상화 금지). Phase 1 R-6도 "API 전환 시 그 시점의 변경"으로 예고했다.
- Alternatives: `LogRepository`를 async로 유지하고 queryFn이 호출 — 기각(두 경계).

## R-20. 하단 패널의 데이터 취득 위치

- Decision: `LogBottomPanel`이 `useAuditLogDetail(logId)`를 직접 소비. HTTP는 `api/auditLogApi.ts`에만 있어 "UI 컴포넌트에 HTTP 직접 작성 금지"(§9)를 위반하지 않는다.
- Rationale: 목록 응답에 `userId`·`clientIp`가 없어(DIFF-002) 패널이 별도 조회를 해야 하고, 상세 페이지와 훅·오류 분기를 공유하는 것이 중복을 줄인다. 동일 query key로 패널→상세 페이지 이동 시 캐시 적중.
- Alternatives: 페이지가 조회해 props로 전달 — 두 화면 분기 중복으로 기각.

## R-21. 경쟁 응답(race) 처리

- Decision: query key에 applied 조건 전체를 넣어 조건별 캐시 항목을 분리하고, queryFn `signal`을 fetcher에 전달해 키 변경 시 이전 요청을 abort. `placeholderData: keepPreviousData` 미사용.
- Rationale: TanStack Query는 키가 다른 쿼리의 응답을 서로 덮어쓰지 않는다. keepPreviousData는 이전 페이지가 새 결과처럼 보이는 상태를 만들어 "현재 페이지만 보유하면서 전체처럼 표시하지 않음" 원칙과 충돌한다.
- Alternatives: 수동 요청 시퀀스 번호 — 라이브러리가 이미 보장해 기각.

## R-22. fixture fallback 금지

- Decision: `mocks/logs.ts`·`fixtureLogRepository.ts` 삭제. 오류 시 빈 목록·fixture·이전 캐시로 대체하지 않고 Table `isError`/오류 문구.
- Rationale: 사용자 지시("API 오류 시 fixture 자동 fallback 금지") + constitution IV(실패 은닉 금지). 파일을 남기면 import 한 줄로 fallback이 생길 수 있다.

## R-23. innogrid Table 서버 모드 사용법 (설치본 확인)

- `components/table/type.d.ts:21-25`: `isLoading?`, `isError?`, `emptyMessage?`, `errorMessage?` 존재. `useClientPagination?`(32)을 생략하고 `pagination`/`setPagination`/`totalCount`(35)를 서버 값으로 제어(008·010에서 usePagination 사용 선례). `sorting`/`setSorting`은 Phase 1과 동일 훅.
- 정렬 비활성 컬럼: ColDef `enableSorting: false`(TanStack Table 표준 옵션 — 설치본 ColDef가 TanStack ColumnDef 기반, 구현 시 타입 확인 task).
- 페이지 이동 시 `setPagination`이 Table 내부에서 호출되므로 페이지는 이를 받아 `withPage`로 applied를 갱신하고, Table에는 applied에서 파생한 `pagination`을 다시 내린다(controlled). Phase 1 발견 사항(훅을 Table 렌더 컴포넌트 내부에 두라)은 클라이언트 페이징 전제였으므로 서버 모드에서는 controlled 방식으로 재검토 — 렌더 루프 여부는 구현 task에서 검증.

## R-24. Excel

- Decision: 감사 로그 관련 파일 응답·작업 생성 endpoint가 Swagger에 없다(전 path 대조, api-contract §0). FR-016 유지(시각 표시). 다운로드 상태·오류 UI는 API가 추가되는 시점의 범위.
- Alternatives: 목록 응답으로 클라이언트 CSV 생성 — 2026-09-02 clarify에서 기각된 결정을 유지.

## R-25. 공통 API Client 의존 계약

- Decision: `contracts/shared-api-client-dependency.md`에 011이 요구하는 최소 인터페이스(`get<T>(path,{params,signal})`, `ApiError.status`, Bearer 자동 주입, 비-2xx throw, undefined 파라미터 생략)를 명세. 011은 구현하지 않는다.
- Rationale: clarify Q1(공통 인증 feature 선행). 선행 feature가 형태를 달리 정하면 `auditLogApi.ts` 한 파일만 맞춘다.
