# Feature Specification: 관측 로그 관리 UI

**Feature Branch**: `011-log-management`

**Created**: 2026-09-02

**Status**: Draft

**Input**: User description: "관측 > 로그 관리 목록 및 상세 페이지 UI를 구현한다. Figma 목록 10:37545 · 상세 10:40760. API 미연동 — 타입 지정 fixture, repository/service 경계. 기존 010 알람·features/alarm 선례 우선."

**Phase 2 Input (2026-09-08)**: "기존 011에 API 연동 단계를 추가한다. 새 feature를 만들지 않고 기존 UI 요구사항·Clarifications·완료 task와 ID를 보존한다. Figma 403-77836, 연결된 Swagger MCP의 감사 로그 API를 기준으로 한다."

## 개요

AIMS Cloud 관측 메뉴의 로그 관리 페이지를 구현한다. 사용자는 로그 목록(생성/완료 일시, 사용자, 화면, 작업, 내용, 결과, 설명)을 조회하고, 기간·검색어로 필터링하며, 개별 로그의 상세 페이지를 URL로 직접 열 수 있다.

**단계 구분**:

- **Phase 1 — UI (2026-09-02, 완료)**: 백엔드 API를 연동하지 않고 타입이 지정된 fixture를 사용하되, 향후 API 교체가 가능하도록 fixture와 UI 사이에 repository/service 경계를 둔다. FR-001~FR-021, tasks T001~T024.
- **Phase 2 — API 연동 (2026-09-08, 명세 단계)**: Phase 1 화면을 유지한 채 감사 로그 API(`GET /api/v1/monitoring/portal-logs`, `GET /api/v1/monitoring/portal-logs/{logId}`)로 데이터 소스를 교체한다. FR-022 이후. Phase 1 요구사항 중 Phase 2에서 개정되는 항목은 원문을 보존하고 "Phase 2 적용 범위" 주석으로 표시한다.

## Clarifications

### Session 2026-09-02

- Q: Excel 버튼을 시각 표시만 할 것인가, 클라이언트 내보내기까지 구현할 것인가? → A: 시각 표시만 — 버튼 렌더와 accessible name만 제공하고 클릭 동작은 구현하지 않는다(010 알람 Excel 버튼과 동일, API 연동 시 실제 다운로드로 교체 예정).
- Q: 상세 진입 동작은 무엇인가? → A: Figma(10:37545) 확인 — 행 클릭은 단일 선택으로 하단 상세 패널(상세 탭 + KV)을 표시하고, 상세 페이지 이동은 패널 우측 "상세 보기" 버튼이 담당한다(005·010 목록 화면과 동일 패턴).
- Q: 상세 URL 경로는? → A: 기존 컨벤션(메뉴 리프 하위 `:id` — `/network/zone/:zoneId` 선례) 우선 — `/observability/log/:logId`. 권장안의 `/logs/`는 리프 경로(`/observability/log`)와 불일치라 채택하지 않음.
- Q: 유효하지 않은 기간(시작일>종료일)의 처리? → A: 목록 조회를 수행하지 않고 오류 상태를 표시한다(조건 무시·목록 유지가 아님).
- Q: 전체 건수·페이지 수 표기는? → A: Figma 샘플 숫자(전체 326·58페이지)를 하드코딩하지 않고 fixture 건수에서 일관되게 계산한다.
- Q: 상세에서 목록 복귀 방법은? → A: Breadcrumb 또는 브라우저 뒤로가기. Figma(10:40760)에 별도 목록 버튼이 없으므로 추가하지 않는다.
- Q: Excel 버튼을 CSV 클라이언트 내보내기로 변경할 것인가?(권장안 충돌 재확인) → A: 아니오 — 기존 결정 유지, 시각 표시만(FR-016). CSV 내보내기는 채택하지 않음.

### Session 2026-09-08 (Phase 2 — API 연동 조사)

조사 결과로 확정된 항목만 기록한다. 업무 동작 차이는 `api-ui-differences.md`의 clarify 항목으로 남기고 여기서 임의 결정하지 않는다.

- Q: Figma 403-77836은 기존 10:37545·10:40760과 다른 화면인가? → A: 아니오 — Section 3(403:77836)의 하위 프레임이 정확히 10:37545(목록)·10:40760(상세)이며 노드 구조가 Phase 1 조사(research R-1)와 동일하다. UI 요구사항 변경 없음.
- Q: 이 화면의 API는 무엇인가? → A: Swagger 태그 `관측 > 로그 관리 (감사 로그)`의 `getAuditLogs`·`getAuditLog` 2개만이다. `/monitoring/logs/*`(시스템·Loki 로그)·`/monitoring/events`·`/scheduler/history`·`/alarms/history`는 다른 종류의 로그로 사용하지 않는다.
- Q: 감사 로그 Excel 다운로드 API가 있는가? → A: 없다 — FR-016(시각 표시만)을 Phase 2에서도 유지한다(LOG-API-UI-DIFF-008).
- Q: 하단 상세 패널은 목록 응답으로 채울 수 있는가? → A: 아니오 — 목록 응답에 `userId`·`clientIp`(접속 IP)가 없다. 행 선택 시 상세 API를 호출한다(Swagger가 "하단 상세 패널과 상세 페이지 공용"으로 명시, LOG-API-UI-DIFF-002).
- Q: 페이지네이션·정렬은 클라이언트 유지인가? → A: 아니오 — API가 서버 페이징(`page` 1-based, `size`≤100, `totalElements`)·서버 정렬(`sort` `{필드},{asc|desc}`)을 제공하므로 Phase 2는 서버 방식으로 전환한다(FR-005 개정, LOG-API-UI-DIFF-006·007). 정렬 허용 필드는 미확인(clarify).
- Q: 기존 애플리케이션 인증 처리를 재사용할 수 있는가? → A: 재사용할 대상이 없다 — 현재 코드에 로그인·토큰 보관·헤더 주입이 존재하지 않는다. 관리자 자동 로그인은 추가하지 않으며, 인증 계층은 011 외부의 공통 결정으로 분리한다(LOG-API-UI-DIFF-012 — 처리 방식은 아래 clarify 답변으로 확정).
- Q: 로그 생성·수정·삭제를 추가하는가? → A: 아니오 — 해당 API도 없고 요구사항도 없다(LOG-API-UI-DIFF-015).
- Q: 감사 로그 API에 필요한 Bearer 인증을 Phase 2에서 어떻게 확보하는가? → A: 별도 공통 인증 feature(로그인 화면·토큰 보관·Authorization 주입·401/403 처리)를 선행하고, 011 Phase 2는 그 완료 후 착수해 공통 API 클라이언트를 소비만 한다. 011 내부 최소 클라이언트·dev 전용 토큰 주입 경로는 채택하지 않음(LOG-API-UI-DIFF-012).
- Q: 기간 미지정 진입·새로고침 시 목록은 어느 기간을 조회하는가? → A: 서버 기본(오늘 00시~현재)을 따르고, 캘린더 초기값에 오늘~오늘을 표시해 조회 기간을 화면에 드러낸다. 새로고침도 오늘로 복귀한다. "전체" 기본 유지(과거 최소 날짜 명시 전송)·최근 N일 기본은 채택하지 않음(LOG-API-UI-DIFF-004).
- Q: API 결과 값이 SUCCESS·FAILURE 2종뿐인데 Phase 1의 "진행중" 상태를 유지하는가? → A: 아니오 — `inProgress`를 제거하고 성공·실패 2종만 표시한다. 완료 일시 없음은 결과와 무관하게 "-"로만 표기하며, 완료 일시 없음을 "진행중"으로 파생 표시하지 않는다(LOG-API-UI-DIFF-001).
- Q: 일시(ISO date-time)를 `YYYY. MM. DD HH:mm:ss`로 표시할 때 어느 시간대로 변환하는가? → A: 브라우저 로컬 시간대 — 캘린더 입력 기준과 동일하게 맞춘다. KST 고정·무변환 포맷은 채택하지 않음. 서버 문자열에 오프셋이 없을 때의 해석은 인증 실측 후 확정(LOG-API-UI-DIFF-003).
- Q: 오류 응답 형태 실측 전, 존재하지 않는 로그 ID로 상세 접근 시 무엇을 보여주는가? → A: HTTP 404만 기존 Not Found 안내(FR-009)로 매핑하고, 그 외 상태·`success=false`·네트워크 오류는 "로그를 불러오지 못했습니다" 계열 일반 오류 안내로 구분한다(재시도 버튼 없음). 모든 오류 통일·`success=false`를 Not Found로 간주하는 안은 채택하지 않음. 실측 후 매핑 조건만 갱신(LOG-API-UI-DIFF-011).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 로그 목록 조회 (Priority: P1)

운영자는 관측 > 로그 관리 메뉴에서 로그 목록을 확인한다. 목록은 생성 일시, 완료 일시, 사용자, 화면, 작업, 내용, 결과, 설명을 표시한다(Figma 10:37545).

**Why this priority**: 로그 관리 페이지의 존재 이유인 핵심 조회 기능이며 단독으로 MVP가 된다.

**Independent Test**: 로그 관리 진입 시 fixture 목록이 8개 정보 컬럼으로 렌더링되고, 값 없는 필드가 "-"로, 결과가 상태 Badge로 구분되며, 클라이언트 페이지네이션과 컬럼 정렬이 동작하는지로 독립 검증한다.

**Acceptance Scenarios**:

1. **Given** 관측 > 로그 관리 진입, **When** 목록이 로드되면, **Then** 생성 일시·완료 일시·사용자·화면·작업·내용·결과·설명 컬럼이 표시된다.
2. **Given** 값이 없는 필드(완료 일시·설명 등), **When** 목록을 보면, **Then** "-"로 표시된다.
3. **Given** 결과 값, **When** 목록을 보면, **Then** 상태 Badge(텍스트 포함 — 색상만으로 구분하지 않음)로 표시된다.
4. **Given** 11건 이상 fixture, **When** 페이지를 이동하면, **Then** 다음 구간 데이터가 표시된다. 컬럼 헤더 클릭 시 정렬된다.

---

### User Story 2 - 로그 상세 조회 (Priority: P1)

운영자는 목록에서 로그 항목의 상세로 진입해 화면, 사용자, 접속 IP, 작업, 내용, 결과, 생성 일시, 완료 일시, 설명을 확인한다(Figma 10:40760). 상세는 고유 URL을 가진다.

**Why this priority**: 목록과 함께 로그 조회의 핵심 흐름을 완성한다.

**Independent Test**: 목록에서 상세 진입 → 상세 정보 9개 항목 표시 → 브라우저 새로고침 후에도 동일 상세가 열리고, 존재하지 않는 ID는 기존 Not Found 처리로 안내되는지로 독립 검증한다.

**Acceptance Scenarios**:

1. **Given** 로그 목록, **When** 행을 클릭하면, **Then** 행이 선택 표시되고 하단에 상세 패널(상세 탭 — 화면·사용자·접속 IP·작업·내용·결과·생성/완료 일시·설명 KV)이 나타난다. **When** "상세 보기" 버튼을 클릭하면, **Then** 해당 로그의 상세 경로(`/observability/log/:logId`)로 이동한다.
2. **Given** 상세 화면, **When** 내용을 보면, **Then** 화면·사용자·접속 IP·작업·내용·결과·생성 일시·완료 일시·설명이 표시된다.
3. **Given** 상세 URL, **When** 새로고침하거나 URL로 직접 접근하면, **Then** 동일한 상세 화면이 열린다.
4. **Given** 존재하지 않는 로그 ID의 URL, **When** 접근하면, **Then** 프로젝트의 기존 Not Found 처리 방식(안내 문구)을 따른다.

---

### User Story 3 - 기간 필터 (Priority: P2)

운영자는 시작일과 종료일을 선택해 생성 일시 기준으로 로그 목록을 좁힌다.

**Why this priority**: 조회(P1) 위에서 동작하는 탐색 보조 기능이다.

**Independent Test**: 기간 선택 시 생성 일시가 범위(양 끝 포함)에 드는 행만 남고, 시작일>종료일이면 유효하지 않은 조건으로 처리되며, 필터 변경 시 첫 페이지로 이동하는지로 독립 검증한다.

**Acceptance Scenarios**:

1. **Given** 로그 목록, **When** 시작일·종료일을 선택하면, **Then** 생성 일시가 범위에 포함(양 끝 날짜 포함)되는 행만 남는다.
2. **Given** 시작일이 종료일보다 늦은 입력, **When** 적용을 시도하면, **Then** 유효하지 않은 기간 오류 상태가 표시되고 목록 조회 결과를 표시하지 않는다(Clarifications).
3. **Given** 2페이지 조회 중, **When** 기간을 변경하면, **Then** 첫 페이지로 이동한다.

---

### User Story 4 - 검색어 필터 (Priority: P2)

운영자는 검색어로 사용자·화면·작업·내용·설명을 대상으로 부분 일치(대소문자 무시) 검색한다.

**Why this priority**: 기간 필터와 함께 목록 탐색을 완성한다.

**Independent Test**: 검색어 적용 시 5개 필드 중 하나라도 부분 일치하는 행만 남고(대소문자 무시), 기간 조건과 AND로 결합되며, 적용·초기화 시 첫 페이지로 이동하는지로 독립 검증한다.

**Acceptance Scenarios**:

1. **Given** 로그 목록, **When** 검색어를 적용하면, **Then** 사용자·화면·작업·내용·설명 중 부분 일치하는 행만 남는다(대소문자 무시).
2. **Given** 기간 조건 적용 상태, **When** 검색어를 적용하면, **Then** 두 조건이 AND로 결합된다.
3. **Given** 2페이지 조회 중, **When** 검색어를 적용하거나 초기화하면, **Then** 첫 페이지로 이동한다.

---

### User Story 5 - 새로고침 초기화 (Priority: P2)

운영자는 새로고침 버튼으로 기간·검색어 필터와 목록 상태(페이지·정렬)를 초기 상태로 되돌린다.

**Why this priority**: 필터 조합 후 복귀 수단.

**Independent Test**: 필터·페이지 변경 후 새로고침 클릭 시 필터 입력이 비워지고 전체 fixture 목록이 첫 페이지부터 표시되는지로 독립 검증한다.

**Acceptance Scenarios**:

1. **Given** 기간·검색어가 적용된 목록, **When** 새로고침을 클릭하면, **Then** 필터가 초기화되고 전체 목록이 첫 페이지부터 표시된다.

---

### User Story 6 - Excel 버튼 (Priority: P3)

사용자는 목록 상단에서 Excel 버튼을 볼 수 있다. API 미연동 범위에서 서버 파일 다운로드는 구현하지 않으며, 별도 라이브러리를 설치하지 않는다.

**Why this priority**: 시각 요소 재현이 주목적이다.

**Independent Test**: Excel 버튼이 accessible name과 함께 표시되는지로 검증한다(시각 표시만 — Clarifications).

**Acceptance Scenarios**:

1. **Given** 로그 목록, **When** 화면을 보면, **Then** Excel 버튼이 표시된다(aria-label 제공).

---

### Edge Cases

- 전체 fixture가 비어 있으면 "데이터 없음" 상태가 표시되는가?
- 필터 결과 0건이면 "검색 결과 없음" 상태가 데이터 없음과 구분되어 표시되는가?
- 시작일>종료일이면 오류 상태가 표시되고 목록 결과가 표시되지 않는가?
- 존재하지 않는 로그 ID 상세 URL 접근 시 Not Found 안내가 표시되는가?
- 내용·설명이 긴 행에서 목록 레이아웃이 유지되는가?

## Requirements *(mandatory)*

### Functional Requirements

#### 목록 (US1)

- **FR-001**: 관측 메뉴 하위 로그 관리 페이지에서 로그 목록을 제공해야 한다 (Figma 10:37545).
- **FR-002**: 목록은 생성 일시, 완료 일시, 사용자, 화면, 작업, 내용, 결과, 설명을 표시해야 한다.
- **FR-003**: 값이 없는 필드는 "-"로 표시해야 한다.
- **FR-004**: 결과는 상태 Badge로 구분하되 텍스트를 포함해 색상만으로 구분하지 않아야 한다.
- **FR-005**: 목록은 클라이언트 페이지네이션과 컬럼 정렬을 지원해야 한다. 전체 건수·페이지 수는 Figma 샘플 숫자를 하드코딩하지 않고 fixture 건수에서 계산한다.
  - *Phase 2 적용 범위*: 클라이언트 페이지네이션·정렬은 Phase 1 한정. Phase 2는 FR-024·FR-025(서버 페이지네이션·정렬)로 대체하며, 전체 건수는 API `totalElements`에서 계산한다. "하드코딩 금지" 원칙은 유지.

#### 상세 (US2)

- **FR-006**: 로그 상세는 고유 URL 경로 `/observability/log/:logId`를 가지며 새로고침·직접 접근으로 열 수 있어야 한다.
- **FR-007**: 상세는 화면, 사용자, 접속 IP, 작업, 내용, 결과, 생성 일시, 완료 일시, 설명을 표시해야 한다 (Figma 10:40760).
- **FR-008**: 행 클릭은 단일 선택 + 하단 상세 패널 표시이고, 상세 페이지 이동은 패널의 "상세 보기" 버튼이 담당한다(Figma 10:37545 — 005·010 동일 패턴). 상세에서 목록 복귀는 Breadcrumb·브라우저 뒤로가기를 사용하며 별도 목록 버튼은 추가하지 않는다.
- **FR-009**: 존재하지 않는 로그 ID는 기존 Not Found 처리 방식(안내 문구)을 따라야 한다.

#### 필터 (US3·US4·US5)

- **FR-010**: 시작일·종료일 기간 필터를 제공하며, 생성 일시 기준으로 양 끝 날짜를 포함해 비교해야 한다.
- **FR-011**: 시작일이 종료일보다 늦으면 유효하지 않은 기간 오류 상태를 표시하고 목록 조회 결과를 표시하지 않아야 한다.
- **FR-012**: 검색어는 사용자·화면·작업·내용·설명 대상 부분 일치(대소문자 무시)로 필터링해야 한다. 접속 IP는 목록에 표시되지 않으므로 검색 대상에서 제외한다.
- **FR-013**: 기간 조건과 검색어 조건은 AND로 결합해야 한다.
- **FR-014**: 필터 변경(기간 변경, 검색어 적용·초기화) 시 첫 페이지로 이동해야 한다.
- **FR-015**: 새로고침 버튼은 필터와 목록 상태(페이지·정렬)를 초기화해야 한다.

#### Excel (US6)

- **FR-016**: Excel 버튼을 accessible name과 함께 표시해야 한다. 시각 표시만 하며(클릭 동작 없음 — Clarifications), 서버 다운로드·클라이언트 내보내기·별도 라이브러리 설치를 하지 않는다.
  - *Phase 2 적용 범위*: **변경 없음**. 감사 로그 다운로드 API가 존재하지 않아(2026-09-08 조사) Phase 2에서도 시각 표시만 유지한다(LOG-API-UI-DIFF-008).

#### 상태 표현

- **FR-017**: 목록은 정상 데이터, 검색 결과 없음, 전체 데이터 없음, 잘못된 기간, 상세 데이터 없음 상태를 각각 구분해 표시해야 한다.

#### 접근성

- **FR-018**: 아이콘 버튼에는 명확한 aria-label 또는 accessible name을 제공해야 한다.
- **FR-019**: 필터, 테이블 행(상세 진입), 페이지네이션을 키보드로 조작할 수 있어야 한다.

#### 데이터·비연동 제약

- **FR-020**: 데이터는 타입이 지정된 fixture로 제공하며, 네트워크 요청·polling·서버 페이지네이션을 구현하지 않는다.
  - *Phase 2 적용 범위*: Phase 1 한정. Phase 2는 FR-022(감사 로그 API 조회)·FR-024(서버 페이지네이션)로 대체한다. polling·실시간 갱신 금지는 Phase 2에서도 유지한다.
- **FR-021**: fixture와 UI 사이에 repository/service 경계를 두어 향후 API 교체가 가능해야 한다.
  - *Phase 2 적용 범위*: 이 경계를 통해 교체한다(FR-023). 화면 컴포넌트(`features/log-management/components/*`)는 API 응답 DTO를 직접 소비하지 않고 Phase 1 ViewModel(`LogEntry`)만 소비한다.

### Phase 2 — API 연동 요구사항 (2026-09-08, 명세 단계)

근거: `contracts/api-contract.md`, `api-ui-differences.md`. Swagger에 없는 동작은 요구하지 않는다. `clarify` 표시 항목은 확정 전까지 구현하지 않는다.

#### 데이터 소스

- **FR-022**: 목록은 `GET /api/v1/monitoring/portal-logs`(`getAuditLogs`), 상세는 `GET /api/v1/monitoring/portal-logs/{logId}`(`getAuditLog`)로 조회해야 한다. 다른 로그 계열 API(`/monitoring/logs/*`, events, scheduler history, alarm history)를 사용하지 않는다.
- **FR-023**: API 응답 DTO(`AuditLogListItemResponse`·`AuditLogDetailResponse`)는 feature `api` 모듈에 타입으로 정의하고, mapper가 Phase 1 ViewModel `LogEntry`로 변환해야 한다. 변환 규칙은 api-contract §5를 따른다(`logId→id: string`, `startedAt→createdAtText`, `userName→userDisplayName`, `clientIp→accessIp`, `SUCCESS/FAILURE→success/failure`, 없음·null·''→"-"). API가 제공하지 않는 값(예: 목록의 접속 IP)을 fixture·임의 값으로 채우지 않는다.
- **FR-023a**: 서버 상태는 TanStack Query로 관리한다(프로젝트 규칙 §6). fixture repository·`mocks/logs.ts`는 Phase 2 완료 시 화면 경로에서 제거하되, 제거 범위는 tasks 단계에서 확정한다.

#### 목록 조회

- **FR-024**: 목록은 서버 페이지네이션을 사용해야 한다. Table `pageIndex`(0-based)를 API `page`(1-based)로 변환해 요청하고, `size`는 10(API 기본·Figma 페이징 세트)을 사용한다. 전체 건수·페이지 수는 응답 `totalElements`·`totalPages`에서 표시한다.
- **FR-025**: 컬럼 정렬은 API `sort`(`{필드},{asc|desc}`)로 요청해야 한다. 컬럼 id ↔ 정렬 필드 매핑은 mapper가 담당한다. 미지정 시 API 기본 `startedAt,desc`가 적용됨을 화면 초기 정렬 표시에 반영한다. **[clarify — LOG-API-UI-DIFF-007]** 정렬 허용 필드·다중 정렬 지원이 확인되기 전에는 전 컬럼 정렬 가능성을 가정하지 않는다.
- **FR-026**: 기간 필터는 API `from`/`to`로 전달해야 한다. 시작>종료 판정(FR-011)은 클라이언트에서 유지하고 무효 시 요청을 보내지 않는다(LOG-API-UI-DIFF-013). **기본 기간(확정, LOG-API-UI-DIFF-004)**: 초기 진입과 새로고침(FR-028)에서는 캘린더에 오늘~오늘을 초기값으로 표시하고 그 기간으로 조회한다(서버 기본 "오늘 00시~현재"와 일치). Phase 1의 "기간 미지정 = 전체 목록" 동작은 Phase 2에서 폐기한다. 빈 결과는 조회 기간 기준 "검색 결과가 없습니다."로 표시한다. **[clarify — LOG-API-UI-DIFF-004 잔여]** `from/to` 파라미터 포맷과 양 끝 날짜 포함 보장 방식은 인증 실측 후 확정한다.
- **FR-027**: 검색어는 API `keyword`로 전달해야 한다. 페이지 단위 응답에 클라이언트 후처리 필터(`matchesLogFilter`)를 적용하지 않는다. **[clarify — LOG-API-UI-DIFF-005]** 서버 검색 대상 필드·대소문자 처리가 확인되면 FR-012의 "5필드 부분 일치(대소문자 무시)"를 서버 동작 기준으로 개정한다.
- **FR-028**: 필터·정렬 변경 시 `page=1`로 재요청해야 한다(FR-014 유지). 새로고침(FR-015)은 검색어·정렬·페이지·선택을 초기화하고 기간을 오늘~오늘로 되돌린 뒤 재조회한다(FR-026 기본 기간).

#### 상세 조회

- **FR-029**: 행 선택(단일 선택, FR-008 유지) 시 선택 행의 `logId`로 상세 API를 호출해 하단 패널을 채워야 한다. 하단 패널은 로딩·오류·정상 상태를 구분해 표시하고, 목록 행 값만으로 접속 IP·사용자 ID를 "-"로 채워 표시하지 않는다(LOG-API-UI-DIFF-002).
- **FR-030**: 상세 페이지(`/observability/log/:logId`)는 URL 파라미터를 정수 문자열로 검증한 뒤 상세 API를 호출해야 한다. 비정수 파라미터는 요청 없이 Not Found 안내(FR-009)를 표시한다(LOG-API-UI-DIFF-009).
- **FR-031**: `LogEntry.id`는 문자열을 유지하며 `logId`(int64)는 문자열로 변환해 보관한다. 라우트·Table `getRowId`와의 호환을 위한 결정이다.

#### 상태·오류

- **FR-032**: 목록·하단 패널·상세 페이지는 로딩 상태와 API 오류 상태를 각각 표시해야 한다. 오류를 빈 목록·"데이터 없음"·정상 응답으로 위장하지 않는다. 미인증(실측 403, 빈 body)도 오류 상태로 표시한다.
- **FR-033**: 결과 값은 API enum `SUCCESS`·`FAILURE`를 `success`·`failure` 2종 union으로 변환해 Badge(성공 초록·실패 빨강, 텍스트 포함)로 표시한다. Phase 1의 `inProgress` 상태는 Phase 2에서 제거한다(LOG-API-UI-DIFF-001 확정). 완료 일시가 없는 행은 결과와 무관하게 완료 일시만 "-"로 표기하며 "진행중"으로 파생 표시하지 않는다. 알 수 없는 enum 값은 오류로 처리한다(FR-032).
- **FR-034**: 일시 표기는 `YYYY. MM. DD HH:mm:ss`를 유지하며, API date-time을 **브라우저 로컬 시간대**로 변환해 표시한다(LOG-API-UI-DIFF-003 확정). 캘린더 기간 입력(FR-026)도 같은 로컬 기준을 사용해 표시와 필터가 일관되게 한다. 서버 문자열에 시간대 오프셋이 없을 때의 해석(UTC로 간주할지)은 인증 실측 후 mapper에서 확정한다.
- **FR-035**: 상세 조회에서 **HTTP 404**만 Not Found 안내(FR-009 "존재하지 않는 로그입니다…")로 매핑한다. 그 외 HTTP 오류, 200이지만 envelope `success=false`, 네트워크 오류는 "로그를 불러오지 못했습니다." 계열의 일반 오류 안내로 구분 표시하며 재시도 버튼은 두지 않는다(LOG-API-UI-DIFF-011 확정). 인증 실측으로 미존재 응답 형태가 확인되면 매핑 조건만 갱신한다. 하단 패널(FR-029)의 오류 상태도 같은 구분을 따른다.

#### 인증·범위 제약

- **FR-036**: 감사 로그 API는 Bearer JWT가 필요하다. 011은 공통 인증 계층(토큰 보관·Authorization 헤더 주입·인증 실패 처리)이 제공하는 API 클라이언트를 소비만 하며, 자체 로그인·관리자 자동 로그인·토큰 하드코딩을 구현하지 않는다. 인증정보·토큰·쿠키를 코드·명세·로그·커밋에 남기지 않는다. **선행 조건(확정, LOG-API-UI-DIFF-012)**: 공통 인증 feature(로그인 화면·토큰 보관·Authorization 주입·401/403 처리·shared API 클라이언트)가 별도 spec으로 완료된 뒤 Phase 2 구현에 착수한다. 011 내부에 임시 API 클라이언트나 dev 전용 토큰 주입 경로를 만들지 않는다.
- **FR-037**: 로그 생성·수정·삭제·Excel 서버 다운로드 기능을 추가하지 않는다(해당 API 부재 — LOG-API-UI-DIFF-008·015).

### Key Entities

- **로그 항목**: 작업 감사 로그 1건. 생성 일시, 완료 일시(없을 수 있음), 사용자, 화면, 작업, 내용, 결과(상태), 설명(없을 수 있음), 접속 IP(상세 전용).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 사용자는 로그 관리 진입 후 추가 안내 없이 목록 조회·기간/검색 필터·상세 진입을 수행할 수 있다.
- **SC-002**: 목록·상세 화면이 해당 Figma 화면과 구조·상태 표현에서 시각적으로 일치한다.
- **SC-003**: 상세 URL 직접 접근·새로고침 시 동일 화면이 100% 재현된다.
- **SC-004**: 5가지 목록 상태(정상·검색 없음·데이터 없음·잘못된 기간·상세 없음)가 각각 구분 가능하다.
- **SC-005**: 6개 User Story의 Independent Test가 모두 브라우저에서 통과한다.

## Assumptions

- 라우트는 기존 menuTree 리프 `/observability/log`를 사용하고, 상세는 `/observability/log/:logId`로 확정(Clarifications) — 010 정책 상세 선례.
- 기존 AppLayout·Breadcrumb·MainContent 구조를 재사용하고 Navigation은 수정하지 않는다.
- 테이블·페이지네이션·검색 입력·날짜 선택·Badge는 @innogrid/ui 기존 컴포넌트를 사용하며 임의의 색상·SVG·컴포넌트를 새로 만들지 않는다(010 선례 우선).
- 상세 진입점은 행 클릭(하단 패널) + "상세 보기" 버튼으로 확정(Clarifications — Figma 10:37545 확인).
- "잘못된 기간" 상태의 구체 시각(오류 문구 위치 등)은 Figma에 정의가 없으면 디자인 시스템 필드 오류 표현을 따른다.
- 새로고침은 fixture 데이터 자체를 변경하지 않는다(데이터는 항상 불변).

## Out of Scope

### Phase 1 (2026-09-02 원문 — 이력 보존)

- 실제 로그 조회 API, 네트워크 요청, React Query queryFn, polling, 서버 페이지네이션
- 서버 파일 다운로드(Excel)
- 로그 생성·수정·삭제
- 권한 정책, 실시간 갱신
- 공통 Header·Navigation 재설계

### Phase 2 (2026-09-08) 적용 범위 변경

- Phase 1 제외 항목 중 **Phase 2 범위로 편입**: 실제 로그 조회 API(감사 로그 2 endpoint), 네트워크 요청, React Query queryFn, 서버 페이지네이션·정렬.
- **Phase 2에서도 제외 유지**: polling·실시간 갱신, 서버 파일 다운로드(Excel — API 부재), 로그 생성·수정·삭제(API 부재), 권한 정책, 공통 Header·Navigation 재설계.
- **Phase 2에서 새로 제외**: 로그인 화면·토큰 저장·Authorization 헤더 주입·인증 실패 처리 등 공통 인증 계층(별도 공통 feature 결정 대상, LOG-API-UI-DIFF-012). 관리자 자동 로그인.
- Phase 1 fixture(`mocks/logs.ts`)·`fixtureLogRepository`의 제거 시점은 Phase 2 tasks 단계에서 결정한다.
