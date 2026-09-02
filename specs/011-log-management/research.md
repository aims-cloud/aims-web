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
