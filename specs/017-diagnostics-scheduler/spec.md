# Feature Specification: 스케줄러 UI

**Feature Branch**: `017-diagnostics-scheduler`

**Created**: 2026-09-03

**Status**: Phase 1 구현 완료(2026-09-03) · Phase 2 API 연동 구현 완료(2026-09-14 — quickstart §C C1~C22 검증, C20 네트워크 문구·C23 실서버 변경 검증은 미수행/승인 대기, 이력 sort 허용 필드 R-8a 미실측)

## 단계 구분

| 단계 | 범위 | 상태 |
|---|---|---|
| Phase 1 (2026-09-03) | Figma 4노드 기준 UI, fixture repository, 즉시 실행 시뮬레이션 | 구현 완료(tasks T001~T033) |
| Phase 2 (2026-09-14) | 실제 API 연동 — 목록(서버 검색·정렬·페이지)·상세·생성·편집·삭제·즉시 실행(동기)·실행 이력(서버 페이지)·리소스 종류·실행 주기 검증 미리보기 | 조사·명세 갱신 완료(contracts/api-contract.md, api-ui-differences.md, research R-5~R-8). 구현 미착수 |

**Phase 2 Input**: "specs/017-diagnostics-scheduler에 API 연동 단계를 추가한다. 새 feature를 생성하지 않고 기존 코드·완료 task·결정 이력을 보존한다. 조사와 명세 갱신만 수행한다. 참조: 017 문서·구현, 공통 API Client·인증·Mutation 토스트, 최신 Figma 479-78069, Swagger MCP. 목록·상세·생성·수정·삭제·즉시 실행·실행 이력·리소스 종류·검색/정렬/페이지·Excel 계약을 확인한다. 스케줄러 특화 항목(내부 ID vs 스케줄 ID, Cron 종류·필드 수·시간대·검증 API, 자동 실행 vs 사용 여부, 실행 중 재실행·편집·삭제, 즉시 실행 접수/완료, 실행 ID·상태 조회, idempotency, 목록 상태 기준, 삭제 영향)을 확인한다. 실행 접수를 완료로 표시하지 않는다. 브라우저에 Cron 실행 엔진·예약 실행을 두지 않는다. 조사 목적의 스케줄 생성·즉시 실행은 하지 않는다."

## Phase 2 조사 결과 (2026-09-14 — `/v3/api-docs` 직접 재조회 · GET/validate 실측 · Figma get_metadata)

| 항목 | 확인 결과 |
|---|---|
| 새 Figma 479-78069 | Section에 Phase 1 노드 10:115852·10:118351·10:119383 그대로, 구성 동일 — **신규 기능 없음**(api-ui-differences §G) |
| 스케줄 API | 태그 `스케줄러 (스케줄)` 8개: `GET/POST/DELETE(ids) /scheduler/schedules`, `GET/PUT /{id}`, `POST /{id}/run`(동기), `POST /cron/validate`, `GET /{id}/runs`(서버 페이지), `GET /{id}/runs/{runId}`(범위 외). description에 required·enum·409/400 조건이 대부분 기재됨 |
| 식별자 | 서버 PK `id`(경로·삭제) ≠ 사용자 업무 키 `scheduleId`(화면 "스케줄 ID", 형식 규칙 있음, 불변). 이력의 화면 스케줄 ID는 `scheduleKey` |
| Cron | **Quartz 6필드 고정**, 연도 필드·`C` 미지원, 일+요일 동시 구체값 400, 최소 간격 60초, 120자, KST 해석·응답 UTC. `validateCron`이 다음 5회 미리보기 제공(실측 400 message 7종) — Phase 1 "6개 또는 7개" 검증·도움말과 충돌(DIFF-013) |
| 자동 실행/사용 여부 | `enabled=false`면 자동·즉시 실행 모두 차단(즉시 실행 409). 서버 기본 `enabled true` ↔ Figma OFF → 명시값 전송(DIFF-011) |
| 즉시 실행 | **동기 완료** 응답(`ScheduleRunResponse`), 실행 중·사용 중지 409, 폴링·접수 개념 없음(DIFF-016) |
| 삭제 | `ids` 다중, 실행 중 포함 시 409 전체 거부, **실행 이력 함께 삭제**(DIFF-018) |
| 검색·정렬·페이지 | 목록 전부 서버(`keyword`·`sort` 13필드·`page/size≤100`·`totalElements`). 이력은 서버 페이지·정렬만(검색 없음)(DIFF-005·019) |
| 리소스 종류 | `GET /scheduler/workloads/resource-types` 4종 VM·GPU·NPU·CONTAINER(fixture `Storage` 없음)(DIFF-010) |
| Excel | export API 없음 → 미지원(DIFF-008) |
| 실측 | 서버 스케줄 0건 — 목록 항목·실행 이력 행은 미실측. 오류 형태(404·400·정렬/타입/size 400)·리소스 종류·validate는 실측 |

차이 대응표: [api-ui-differences.md](./api-ui-differences.md) (SCHEDULER-API-UI-DIFF-001~024). 계약: [contracts/api-contract.md](./contracts/api-contract.md).

**Input**: User description: "지능형 예측 진단 > 스케줄러 — 목록(10컬럼·정렬·페이지네이션·4필드 검색·Badge 상태·Excel/새로고침), 단일 행 선택 하단 상세/실행 이력 탭 패널, 전체 페이지 생성/편집 폼(/diagnostics/scheduler/create·/:schedulerId/edit — 스케줄 ID·스케줄명·리소스 종류·실행 주기+자세히·자동 실행/사용 여부 Switch·설명), 실행주기 설명(Cron Expression) 모달, 상세 페이지(/:schedulerId — 상세 정보+실행 이력 테이블), AlertDialog 삭제, 즉시 실행 시뮬레이션. Figma: 목록 10:115852 · 생성 10:118351 · 실행주기 설명 10:117975 · 상세 10:119383. API 미연동 — SchedulerRepository interface + fixture 구현, fetch/axios/서버 URL/cron 실행 엔진/신규 패키지 금지."

## 개요

지능형 예측 진단 > 스케줄러 화면을 구현한다. 목록(스케줄 ID·스케줄명·리소스 종류·실행 주기·설명·자동 실행 여부·사용 여부·시작 시간·종료 시간·처리 상태, 4필드 검색, 정렬·클라이언트 페이지네이션)에서 행을 단일 선택하면 하단에 상세/실행 이력 탭 패널이 열리고, 생성·편집은 전체 페이지 폼을 create/edit 모드로 재사용한다. 실행 주기 입력 옆 자세히 버튼은 Quartz Cron 설명 모달을 연다. 삭제는 확인 다이얼로그, 즉시 실행은 fixture 실행 이력 1건을 추가하는 UI 시뮬레이션이다. 모든 데이터 변경은 fixture repository의 세션 내 상태에 반영되며 실제 스케줄 등록·작업 실행은 수행하지 않는다. **[Phase 2]** 위 fixture·시뮬레이션 서술은 Phase 1 이력이다. Phase 2부터 모든 조회·변경·즉시 실행은 실제 API(`/scheduler/schedules*`)로 수행한다(FR-031~041 개정).

## Clarifications

### Session 2026-09-14 (Phase 2)

AI 직접 결정(Swagger 근거, 사용자 허용 — 질문 생략): ① 데이터 계층은 fixture repository에서 TanStack Query 훅으로 전환하고 repository·mocks를 삭제(DIFF-001). ② 라우트·식별자는 서버 PK, 화면 스케줄 ID는 업무 키(DIFF-002). ③ 목록·이력의 검색·정렬·페이지는 서버로 전환(DIFF-005·019). ④ 실행 주기 검증은 6필드로 개정하고 `validateCron` 미리보기를 blur 시 표시, 도움말에 6필드·연도/`C` 미지원 주석(DIFF-013). ⑤ 즉시 실행은 동기 완료 응답의 status로 결과 토스트, 사용 중지·실행 중은 버튼 비활성 + 서버 409 안내(DIFF-016·017). ⑥ 삭제 문구에 "실행 이력 함께 삭제·실행 중 불가" 명시(DIFF-018). ⑦ Excel은 비활성+툴팁(미지원, DIFF-008). ⑧ 리소스 종류는 API 옵션, Figma 필수 유지(DIFF-010). ⑨ 상세 카드에 다음 실행 예정·최근 실행 메시지 2행 추가(DIFF-021). Phase 1 Clarify Q1(6~7필드 검증)은 서버 계약으로 대체되었고 나머지는 유지.

- Q: 자동 실행으로 "Running" 상태가 된 스케줄의 처리 상태를 화면에서 어떻게 최신으로 갱신할까요? → A: **수동 새로고침·페이지 재진입만** — 폴링·서버 이벤트 없음(서버에 실행 상태 endpoint·이벤트 계약이 없고 브라우저 백그라운드 실행 금지 취지). 즉시 실행은 동기 응답이라 결과가 바로 반영된다(DIFF-009)
- Q: Excel 내보내기 API가 없는 상태에서 목록·실행 이력의 Excel 버튼을 어떻게 처리할까요? → A: **비활성 + 툴팁 "Excel 내보내기는 아직 지원되지 않습니다"** — 클라이언트 CSV(현재 페이지만)·버튼 제거는 기각. API 제공 시 연결(DIFF-008)
- Q: 실행 이력 조회 API에 검색 파라미터가 없는데 이력 검색창을 어떻게 처리할까요? → A: **검색창 유지 + "현재 페이지에서 검색" 명시**(placeholder) — 클라이언트 필터, 결과 0건은 "현재 페이지에 일치하는 이력이 없습니다." 서버 `keyword` 추가 시 서버 검색으로 전환. 비활성·100건 선로드는 기각(DIFF-019)
- Q: 처리 상태가 "Running"인 스케줄의 편집 버튼을 활성으로 둘까요, 비활성으로 막을까요? → A: **편집 활성 유지** — 계약이 편집을 제한하지 않아 프런트가 운영 정책을 확정하지 않음. 즉시 실행·삭제만 Running 시 비활성, 편집 거부가 있으면 서버 message 안내 + 백엔드 확인 항목(DIFF-017)
- Q: 상세 정보 카드에 Figma 11항목 외에 "다음 실행 예정"과 "최근 실행 메시지" 2행을 추가할까요? → A: **추가** — 하단 패널 상세 탭·상세 페이지 공통(값 없으면 "-"), 디자인 확인 요청 병기. 대상 0건 회차는 이력에 남지 않아 최근 실행 메시지가 유일한 확인 경로(DIFF-021)

### Session 2026-09-03

- Q: 실행 주기 입력은 어디까지 검증하는가? → A: **Quartz Cron의 공백 구분 6개 또는 7개 필드 형태만 UI 수준에서 검증**한다. 다음 실행 시각 계산·작업 예약 엔진은 구현하지 않는다.
- Q: Figma 생성 화면의 실행 주기 placeholder가 비밀번호 문구로 잘못 표시되어 있다 — 어떻게 하는가? → A: Figma 오기로 판정하고 구현에서는 **'실행 주기를 입력해주세요.'**로 표기한다.
- Q: 생성/편집 완료 후 어디로 이동하는가? → A: **생성 완료 → 생성된 항목의 상세 화면, 편집 완료 → 해당 상세 화면**으로 확정한다("상세 또는 목록" 애매함 제거).
- Q: 다른 행 선택·새로고침 시 초기화 범위는? → A: 다른 행 선택 시 하단 패널의 **탭(상세 복귀)과 실행 이력 탭의 검색·페이지 상태**를 초기화한다. 새로고침은 검색어·정렬·페이지·선택된 행·하단 탭 상태를 일관된 초기 상태로 복원한다.
- Q: 리소스 종류 선택 옵션은 어떻게 구성하는가? → A: 요구사항에 없는 전체 자원 체계를 임의로 만들지 않고, **화면 검증에 필요한 최소 fixture 옵션만** 제공한다.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 스케줄러 목록 조회 (Priority: P1)

사용자는 지능형 예측 진단 > 스케줄러 메뉴로 진입해 목록을 확인한다 (Figma 10:115852). breadcrumb `CMP > 지능형 예측 진단 > 스케줄러`, 제목 "스케줄러".

**Why this priority**: 화면 골격이자 모든 흐름의 진입점.

**Independent Test**: 툴바(생성·편집·삭제·즉시 실행·검색·Excel·새로고침) 렌더, 10컬럼 순서, 정렬·페이지네이션, Badge 상태, empty UX.

**Acceptance Scenarios**:

1. **Given** 스케줄러 진입, **Then** 툴바(생성·편집·삭제·즉시 실행 버튼 + 검색창, 우측 Excel·새로고침 아이콘)와 10컬럼 목록이 표시된다 — 스케줄 ID·스케줄명·리소스 종류·실행 주기·설명·자동 실행 여부·사용 여부·시작 시간·종료 시간·처리 상태 순.
2. **Given** 목록, **Then** 컬럼 정렬과 클라이언트 페이지네이션이 동작하고 건수·페이지는 fixture에서 계산된다. *(Phase 2: 서버 정렬·페이지·건수 — FR-032)*
3. **Given** 검색어 입력, **Then** 스케줄 ID·스케줄명·리소스 종류·설명 4개 필드 대상 부분 일치 행만 남는다.
4. **Given** 데이터 없음 또는 검색 0건, **Then** 목록 컴포넌트의 빈 상태 UX가 문구를 구분해 표시한다.
5. **Given** 처리 상태 셀, **Then** 상태가 Badge로 표시된다 — Completed=normal 계열, Failed=error 계열, Running=important 계열, Pending=neutral 계열.

---

### User Story 2 - 행 선택과 하단 탭 패널 (Priority: P1)

행을 단일 선택하면 목록 아래에 상세/실행 이력 탭 패널이 표시된다.

**Independent Test**: 단일 선택 강조, 선택 전 버튼 비활성, 기본 탭 상세, 행 변경 시 상세 탭 초기화, 상세 보기 이동.

**Acceptance Scenarios**:

1. **Given** 목록, **When** 행 클릭, **Then** 해당 행만 강조되고(한 번에 하나) 하단에 상세/실행 이력 탭 패널이 표시된다. 기본 탭은 상세.
2. **Given** 선택 전, **Then** 편집·삭제·즉시 실행 버튼이 비활성화된다.
3. **Given** 상세 탭, **Then** 스케줄 ID·스케줄명·실행 주기·설명·자동 실행·사용 여부·생성자·등록 일시·수정자·수정 일시·처리 상태가 표시된다.
4. **Given** 실행 이력 탭, **Then** 선택된 스케줄러의 실행 이력이 표시된다.
5. **Given** 다른 행 선택, **Then** 상세 탭으로 복귀하고 실행 이력 탭의 검색·페이지 상태가 초기화된다.
6. **Given** 우측 상세 보기 버튼 클릭, **Then** `/diagnostics/scheduler/:schedulerId`로 이동한다.

---

### User Story 3 - 스케줄러 생성 (Priority: P1)

생성 버튼으로 전체 페이지 생성 화면(`/diagnostics/scheduler/create`, Figma 10:118351)에 이동해 새 스케줄러를 등록한다.

**Independent Test**: 필드 7종 순서·필수 표시, Switch 기본 OFF, 하단 고정 액션, 유효성 → 생성 비활성/오류, 생성 후 fixture 반영·이동, 취소 복귀.

**Acceptance Scenarios**:

1. **Given** 생성 화면, **Then** 필드가 순서대로 표시된다 — ① 스케줄 ID(필수 입력) ② 스케줄명(필수 입력) ③ 리소스 종류(필수 선택) ④ 실행 주기(필수 입력 + 자세히 버튼) ⑤ 자동 실행(Switch) ⑥ 사용 여부(Switch) ⑦ 설명(여러 줄 입력).
2. **Given** 초기 상태, **Then** 자동 실행·사용 여부 기본값은 OFF다(Figma 기준).
3. **Given** 필수값이 비어 있거나 유효하지 않으면, **Then** 생성 버튼이 비활성화되거나 필드 오류가 표시된다.
4. **Given** 유효한 입력으로 생성, **Then** fixture repository에 추가되고 생성된 항목의 상세 화면으로 이동한다(Clarifications). 하단 고정 액션 영역에 취소·생성 버튼이 표시된다. *(Phase 2: `POST /scheduler/schedules` 성공 후 응답 id의 상세로 이동 — FR-016 개정)*
5. **Given** 취소, **Then** 변경 내용을 저장하지 않고 목록으로 돌아간다.

---

### User Story 4 - 실행 주기 도움말 (Priority: P2)

실행 주기 옆 자세히 버튼은 실행주기 설명(Cron Expression) 모달을 연다 (Figma 10:117975).

**Independent Test**: 모달 열림·긴 콘텐츠 스크롤·표 내용·닫기(X/Escape)·focus trap.

**Acceptance Scenarios**:

1. **Given** 자세히 버튼 클릭, **Then** Quartz Cron 표현식이 공백으로 구분된 6개 또는 7개 필드라는 설명과 함께 모달이 열린다.
2. **Given** 모달, **Then** 필드 설명 표(초·분·시·일·월·요일·년도 — 필수 여부·입력값 범위·사용 가능한 특수문자)와 특수문자 설명(`*` `?` `-` `,` `/` `L` `W` `#` `C`), Figma의 실행주기 예제 표가 표시된다.
3. **Given** 긴 콘텐츠, **Then** 모달 내부 세로 스크롤이 동작한다.
4. **Given** 모달, **Then** 닫기 버튼과 Escape로 닫히고 focus trap이 동작한다.
5. 도움말은 정보 문서다 — cron 해석·실행 엔진을 구현하지 않는다.

---

### User Story 5 - 상세 조회 (Priority: P1)

`/diagnostics/scheduler/:schedulerId` 상세 페이지 (Figma 10:119383). breadcrumb 마지막 "상세", 제목 "스케줄러 상세".

**Independent Test**: 상단 버튼 3종, 상세 정보(하단 패널과 동일 필드), 실행 이력 영역(검색·Excel·새로고침·테이블·정렬·페이지네이션), 미존재 id 안내.

**Acceptance Scenarios**:

1. **Given** 상세 진입, **Then** 상단에 편집·삭제·즉시 실행 버튼, 상세 정보 영역(하단 패널 상세 탭과 동일 필드)이 표시된다.
2. **Given** 실행 이력 영역, **Then** 검색·Excel·새로고침과 실행 이력 테이블(스케줄 ID·시작 시간·종료 시간·처리 상태·메시지)이 표시되고 정렬·페이지네이션이 동작한다.
3. **Given** 존재하지 않는 schedulerId, **Then** 빈 상세 화면 대신 안내 문구와 목록 이동 경로를 제공한다.

---

### User Story 6 - 편집 (Priority: P2)

목록 또는 상세의 편집 버튼으로 생성 폼을 edit 모드(`/diagnostics/scheduler/:schedulerId/edit`)로 재사용한다.

**Acceptance Scenarios**:

1. **Given** 편집 진입, **Then** 기존 값이 초기값으로 채워지고 스케줄 ID는 편집할 수 없다.
2. **Given** 하단 액션, **Then** 취소·저장 버튼이 표시된다.
3. **Given** 저장, **Then** fixture repository가 갱신되고 상세 화면으로 돌아간다. *(Phase 2: `PUT /scheduler/schedules/{id}` — FR-024 개정)*

---

### User Story 7 - 삭제 (Priority: P2)

삭제는 확인 다이얼로그를 거친다.

**Acceptance Scenarios**:

1. **Given** 선택 없음, **Then** 삭제 버튼 비활성. 선택 후 삭제 클릭, **Then** 확인 다이얼로그가 표시된다.
2. **Given** 확인, **Then** fixture에서 삭제되고 목록으로 이동한다(상세에서 삭제 시 포함). 취소 시 데이터·선택 상태가 유지된다. *(Phase 2: `DELETE /scheduler/schedules?ids=` — 실행 중 409 시 유지, FR-025 개정)*

---

### User Story 8 - 즉시 실행 (Priority: P2)

즉시 실행은 실제 작업 없이 fixture 실행 이력 1건을 추가하는 UI 시뮬레이션이다. **[Phase 2]** 시뮬레이션은 폐기되고 `POST /scheduler/schedules/{id}/run`(동기 완료)을 호출한다 — 아래 수용 시나리오의 fixture·결정적 결과 서술은 이력이며 FR-026·027 개정이 우선한다.

**Acceptance Scenarios**:

1. **Given** 미선택, **Then** 즉시 실행 버튼 비활성. 선택 후 즉시 실행, **Then** fixture 실행 이력이 1건 추가되고 처리 상태·시작/종료 시간이 화면에 반영된다.
2. **Given** 실행 결과, **Then** 성공/실패는 fixture가 정한 결정적 결과를 사용한다(무작위 금지).
3. **Given** 실행 후, **Then** 목록 하단 실행 이력 탭과 상세 페이지 실행 이력에 동일한 결과가 표시된다.

---

### Edge Cases

- 전체 fixture가 비어 있으면 목록 빈 상태가 표시되고, 검색 0건 문구와 구분되는가?
- 선택된 행이 검색으로 결과에서 제외되거나 삭제되면 선택과 하단 패널이 해제되는가?
- 실행 이력이 0건인 스케줄러의 실행 이력 탭·상세 이력 테이블에 빈 상태가 표시되는가?
- 편집 화면에 존재하지 않는 schedulerId로 진입하면 안내 후 목록으로 유도되는가?
- 즉시 실행을 연속으로 누르면 이력이 각각 추가되고 처리 상태가 최신 실행 기준으로 갱신되는가?
- 새로고침 후 검색·정렬·페이지·선택 상태가 초기 상태로 복원되는가?
- 실행 주기 도움말 모달이 열린 상태에서 폼 입력값이 유지되는가?

## Requirements *(mandatory)*

### Functional Requirements

#### 목록 (US1)

- **FR-001**: 지능형 예측 진단 하위 스케줄러 목록을 제공해야 한다 — 컬럼 순서: 스케줄 ID, 스케줄명, 리소스 종류, 실행 주기, 설명, 자동 실행 여부, 사용 여부, 시작 시간, 종료 시간, 처리 상태 (Figma 10:115852).
- **FR-002**: 툴바에 생성·편집·삭제·즉시 실행 버튼과 검색창을, 우측에 Excel·새로고침 아이콘 버튼을 표시해야 한다.
- **FR-003**: 컬럼 정렬과 클라이언트 페이지네이션을 지원하고 건수·페이지는 fixture에서 계산해야 한다. **[Phase 2 개정]** 정렬·페이지·전체 건수는 서버 응답(`sort`·`page`·`size`·`totalElements`)으로 대체한다(FR-032, DIFF-005). 클라이언트 페이지네이션은 두지 않는다.
- **FR-004**: 검색은 스케줄 ID·스케줄명·리소스 종류·설명 4개 필드 대상 부분 일치(대소문자 무시)여야 하며, 적용·초기화 시 첫 페이지로 이동한다. **[Phase 2 개정]** 검색은 서버 `keyword` 파라미터로 수행하며 대상 필드·대소문자 처리는 서버 정책을 따른다(description 미기재 — api-ui-differences §F 확인 요청). 첫 페이지 이동은 유지(FR-032, DIFF-005).
- **FR-005**: 데이터 없음과 검색 0건을 목록 컴포넌트의 빈 상태 UX로 구분 표시해야 한다.
- **FR-006**: 처리 상태는 Badge로 표시해야 한다 — Completed=normal 계열, Failed=error 계열, Running=important 계열, Pending=neutral 계열. 상태→색 매핑은 한 곳에서 관리해 목록·하단 패널·상세·실행 이력이 동일 규칙을 공유한다.

#### 행 선택·하단 패널 (US2)

- **FR-007**: 행은 한 번에 하나만 선택되고 선택 행이 강조되어야 한다. 선택 전에는 편집·삭제·즉시 실행 버튼이 비활성화된다.
- **FR-008**: 하단 상세/실행 이력 탭 패널은 선택된 행이 있을 때만 렌더링한다. 기본 탭은 상세이며, 다른 행 선택 시 탭(상세 복귀)과 실행 이력 탭의 검색·페이지 상태를 초기화한다(Clarifications).
- **FR-009**: 상세 탭에는 스케줄 ID·스케줄명·실행 주기·설명·자동 실행·사용 여부·생성자·등록 일시·수정자·수정 일시·처리 상태를 표시해야 한다. 이 상세 정보 표시는 상세 페이지의 상세 정보 영역과 동일한 구성 요소를 공유한다. **[Phase 2 개정]** FR-038에 따라 "다음 실행 예정"·"최근 실행 메시지" 2행이 추가되어 13항목이다.
- **FR-010**: 실행 이력 탭에는 선택된 스케줄러의 실행 이력을 표시해야 한다. 실행 이력 테이블은 상세 페이지의 실행 이력 테이블과 동일한 구성 요소를 공유한다.
- **FR-011**: 우측 상세 보기 버튼으로 `/diagnostics/scheduler/:schedulerId`에 이동해야 한다.
- **FR-012**: 선택된 행이 검색 결과에서 제외되거나 삭제되면 선택과 하단 패널을 해제해야 한다.

#### 생성 (US3)

- **FR-013**: 생성 버튼은 전체 페이지 생성 화면(`/diagnostics/scheduler/create`)으로 이동해야 한다 (Figma 10:118351).
- **FR-014**: 폼 필드는 순서대로 스케줄 ID(필수)·스케줄명(필수)·리소스 종류(필수 선택)·실행 주기(필수 + 자세히 버튼)·자동 실행(Switch)·사용 여부(Switch)·설명(여러 줄)이어야 하며, Switch 기본값은 OFF다. 실행 주기 placeholder는 '실행 주기를 입력해주세요.'로 표기한다(Figma의 비밀번호 문구는 오기 — Clarifications).
- **FR-015**: 하단 고정 액션 영역에 취소·생성 버튼을 표시하고, 필수값이 유효하지 않으면 생성 버튼 비활성화 또는 필드 오류를 표시해야 한다. 실행 주기는 공백 구분 6개 또는 7개 필드 형태만 UI 수준에서 검증한다(Clarifications — 구문 해석·다음 실행 시각 계산 없음). **[Phase 2 개정]** 클라이언트 검증은 계약 문면 범위로 한다 — 스케줄 ID 형식(영문·숫자로 시작하는 영문·숫자·`_ . -` 50자 이내), 스케줄명 100자, 설명 300자, 실행 주기 **공백 구분 6개 필드**(연도 필드 미지원)·120자. 그 외 구문·간격·중복은 서버 판정(400/409 message를 공통 토스트로 안내, 입력 유지). 실행 주기 입력 blur 시 `POST /scheduler/schedules/cron/validate`로 다음 실행 시각 미리보기(최대 3건, Asia/Seoul)를 필드 아래 표시하고 400이면 서버 message를 필드 오류로 표시한다. 브라우저에서 cron을 해석·계산하지 않는다(DIFF-012·013).
- **FR-016**: 생성 성공 시 fixture repository에 추가하고 **생성된 항목의 상세 화면으로 이동**한다(Clarifications). 취소 시 저장 없이 목록으로 돌아간다. **[Phase 2 개정]** 생성은 `POST /scheduler/schedules`(scheduleId·name·resourceType·cronExpression·autoRun·enabled·description 명시 전송, 엔진·정책 필드 생략)로 저장하고 성공 시에만 응답 `id`(서버 PK)의 상세로 이동한다. 실패 시 폼·입력 유지 + 토스트(DIFF-011·014). 스케줄 ID 중복 검사는 서버 409에 맡긴다(클라이언트 전체 목록 없음).

#### 실행 주기 도움말 (US4)

- **FR-017**: 실행 주기 옆 자세히 버튼은 실행주기 설명(Cron Expression) 모달을 열어야 한다 (Figma 10:117975). **[Phase 2]** 유지.
- **FR-018**: 모달은 Quartz Cron 표현식이 공백 구분 6~7개 필드라는 설명, 필드 설명 표(초·분·시·일·월·요일·년도 — 필수 여부·입력값 범위·특수문자), 특수문자 설명(`*` `?` `-` `,` `/` `L` `W` `#` `C`), 실행주기 예제 표를 표시해야 한다. **[Phase 2 개정]** Figma 원문은 보존하되 상단 안내 박스에 "이 시스템은 6필드(초 분 시 일 월 요일)만 지원하며 연도 필드와 `C`는 사용할 수 없고, 최소 실행 간격은 60초, 한국 시간(Asia/Seoul) 기준으로 해석됩니다" 1건을 추가하고 년도 행·`C` 행·연도 포함 예제에 "(미지원)"을 병기한다(서버 계약, DIFF-013 — 디자인 문구 갱신 요청 병기).
- **FR-019**: 모달은 긴 콘텐츠의 내부 스크롤, 닫기 버튼·Escape 닫기, focus trap을 제공해야 한다. cron 해석·실행 엔진은 구현하지 않는다.

#### 상세 (US5)

- **FR-020**: `/diagnostics/scheduler/:schedulerId` 상세 페이지를 제공해야 한다 — breadcrumb `CMP > 지능형 예측 진단 > 스케줄러 > 상세`, 제목 "스케줄러 상세", 상단 편집·삭제·즉시 실행 버튼, 상세 정보(FR-009와 동일 필드) (Figma 10:119383).
- **FR-021**: 실행 이력 영역에 검색·Excel·새로고침과 실행 이력 테이블(스케줄 ID·시작 시간·종료 시간·처리 상태·메시지)을 표시하고 정렬·페이지네이션을 지원해야 한다. 테이블은 하단 패널 실행 이력 탭과 동일한 구성 요소를 공유한다(FR-010).
- **FR-022**: 존재하지 않는 schedulerId는 빈 상세 화면 대신 안내 문구와 목록 이동 경로를 제공해야 한다(편집 라우트 포함).

#### 편집 (US6)

- **FR-023**: 편집은 생성 폼을 edit 모드(`/diagnostics/scheduler/:schedulerId/edit`)로 재사용하고 기존 값을 초기값으로 표시해야 한다. 스케줄 ID는 편집 불가다.
- **FR-024**: edit 모드 하단 버튼은 취소·저장이며, 저장 시 fixture를 갱신하고 상세 화면으로 돌아간다. **[Phase 2 개정]** 저장은 `PUT /scheduler/schedules/{id}`(scheduleId 생략 — 불변, 나머지 6필드 명시 전송, 엔진·정책 필드 생략으로 기존 값 유지)로 저장하고 성공 시에만 상세로 돌아간다. 실패 시 폼·입력 유지 + 토스트(DIFF-012·014).

#### 삭제 (US7)

- **FR-025**: 삭제는 선택된 스케줄러가 있을 때만 활성화되고, 확인 다이얼로그를 거쳐 fixture에서 삭제한 뒤 목록으로 이동한다. 취소 시 데이터·선택 상태를 유지한다. **[Phase 2 개정]** 삭제는 `DELETE /scheduler/schedules?ids={id}` 1회. 확인 문구에 "실행 이력도 함께 삭제되며, 실행 중인 스케줄은 삭제할 수 없습니다"를 표시한다. 서버 409(실행 중)는 message 토스트 + 다이얼로그 유지, 성공 시에만 닫고 목록 이동·선택 해제. 진행 중인 실행을 프런트가 중단·정리하지 않는다(DIFF-018).

#### 즉시 실행 (US8)

- **FR-026**: 즉시 실행은 실제 작업 없이 fixture 실행 이력 1건을 추가하는 시뮬레이션이어야 한다. 성공/실패는 fixture가 정한 결정적 결과를 사용한다 — 무작위 생성(Math.random 등) 금지. **[Phase 2 개정]** 즉시 실행은 `POST /scheduler/schedules/{id}/run`을 호출한다. 이 API는 **동기로 실행을 마치고 완료된 실행 이력을 돌려주므로** 응답 `status`가 COMPLETED면 성공 토스트, FAILED면 실패 결과 토스트(issue, 메시지 병기)를 표시하고 가짜 성공·"접수" 표현을 쓰지 않는다. 요청 중 버튼은 pending(중복 클릭 방지). 사용 여부가 꺼진 스케줄과 실행 중(RUNNING) 스케줄은 즉시 실행 버튼 비활성 + 툴팁, 서버 409/404는 message 토스트(DIFF-016·017). 편집 버튼은 실행 중에도 활성이다(계약에 제한 없음 — Clarify 2026-09-14 Q4=A). 시뮬레이션·결정적 결과 규칙은 fixture 삭제로 소멸한다(이력 보존).
- **FR-027**: 실행 결과(처리 상태·시작/종료 시간)는 목록·하단 실행 이력 탭·상세 실행 이력에 동일하게 즉시 반영되어야 한다. **[Phase 2 개정]** 즉시 실행 성공·실패 후 스케줄 목록·상세·해당 스케줄 실행 이력 query를 invalidate해 서버 값으로 반영한다. 자동 실행으로 RUNNING이 된 행은 **폴링·서버 이벤트 없이 새로고침·재진입으로만** 갱신된다(Clarify 2026-09-14 Q1=A, DIFF-009).

#### Excel·새로고침

- **FR-028**: Excel 버튼은 기존 선례와 동일한 통합 경계(no-op callback seam)로 두고 별도 xlsx 라이브러리를 설치하지 않는다. 새로고침은 검색어·정렬·페이지·선택된 행·하단 탭 상태를 일관된 초기 상태로 복원해야 한다(Clarifications). **[Phase 2 개정]** Excel 내보내기 API가 없어 목록·실행 이력의 Excel 버튼은 **비활성 + 툴팁 "Excel 내보내기는 아직 지원되지 않습니다"** 로 표시한다(no-op 침묵·가짜 다운로드·클라이언트 CSV 대체 금지 — Clarify 2026-09-14 Q2=A, DIFF-008). 새로고침은 초기 query(1페이지·기본 정렬·검색 없음)로 복귀하고 서버를 재조회한다(DIFF-007).

#### 접근성·표시

- **FR-029**: 키보드 탐색, label 연결, 필수 필드 안내, focus 상태를 제공해야 한다. 자동 실행·사용 여부는 내부적으로 boolean으로 관리하고 읽기 화면에서는 일관된 표기(예/아니오)를 사용한다. *(Phase 2: "fixture 원문" 삭제 — 서버 boolean)*
- **FR-030**: 1920px 기준 비율·간격을 맞추되 작은 화면에서는 가로 스크롤을 허용한다. 색상·간격은 기존 프로젝트 토큰을 사용한다.

#### 데이터·비연동 제약

- **FR-031**: SchedulerRepository interface 뒤에 fixture 구현을 두어야 한다 — 목록 조회·단건 조회·생성·수정·삭제·즉시 실행·실행 이력 조회 제공. 컴포넌트가 fixture 배열을 직접 import하지 않는다. fetch/axios/서버 URL/인증 헤더/cron 실행 라이브러리를 추가하지 않는다. **[Phase 2 개정]** 데이터 계층은 023 공통 `apiClient` + TanStack Query 훅(`features/diagnostics-scheduler/api/*`·`hooks/*`)으로 전환하고 `repository/`·`mocks/`를 삭제한다(단일 주입 지점 결정은 이행 완료로 기록). 컴포넌트·페이지는 훅만 사용하고 HTTP·토큰을 다루지 않는다. 오류 시 fixture 대체 없음. cron 실행·예약 라이브러리 금지는 유지(DIFF-001).

**Phase 2 추가 요구사항**

- **FR-032**: 목록의 검색·정렬·페이지·전체 건수는 `GET /scheduler/schedules`의 `keyword`·`sort`·`page`·`size`·`totalElements`를 사용한다(page 1부터, size ≤ 100). 컬럼 정렬은 서버 허용 필드로 매핑한다 — 스케줄 ID`scheduleId`·스케줄명`name`·리소스 종류`resourceType`·실행 주기`cronExpression`·설명`description`·자동 실행`autoRun`·사용 여부`enabled`·시작 시간`lastRunAt`·종료 시간`lastRunFinishedAt`·처리 상태`lastRunStatus`. 검색 대상 필드는 서버가 정한다(DIFF-005).
- **FR-033**: 화면의 "스케줄 ID"는 서버 `scheduleId`(업무 키)이고, 라우트 `/:schedulerId`·query key·삭제 대상은 서버 PK `id`(문자열화)다. 실행 이력의 스케줄 ID 컬럼은 `scheduleKey`다. 라우트 param이 숫자 형식이 아니면 요청 없이 미존재 안내(DIFF-002).
- **FR-034**: 처리 상태는 서버 `lastRunStatus`(COMPLETED→Completed, RUNNING→Running, FAILED→Failed, null→Pending)로, 알 수 없는 값은 "Unknown · 원문"(중립 배지)으로 표시한다. 시작/종료 시간은 `lastRunAt`/`lastRunFinishedAt`(UTC → 로컬), 생성자/수정자는 `이름 (email)` 조합(이름 없으면 email)이다(DIFF-003·004).
- **FR-035**: 리소스 종류 선택지는 `GET /scheduler/workloads/resource-types`(`{code,label}`)로 조회하며 fixture 상수를 두지 않는다. Figma대로 필수 선택을 유지한다. 응답의 리소스 종류가 비어 있으면 "-"로 표시한다(DIFF-010).
- **FR-036**: 자동 실행·사용 여부는 항상 명시 boolean으로 전송한다(서버 기본 `enabled true`에 의존하지 않음). 사용 여부 스위치 아래에 "끄면 자동 실행과 즉시 실행이 모두 막힙니다"를 안내한다(DIFF-011).
- **FR-037**: 실행 이력은 `GET /scheduler/schedules/{id}/runs`의 서버 페이지·정렬(기본 `startedAt,desc`)로 표시하고 하단 패널은 탭 활성 시 조회한다. 검색 파라미터가 없어 이력 검색창은 유지하되 placeholder "현재 페이지에서 검색", 결과 0건 문구 "현재 페이지에 일치하는 이력이 없습니다."로 범위를 명시한 클라이언트 필터로 둔다(Clarify 2026-09-14 Q3=A, DIFF-019).
- **FR-038**: 상세 정보 카드(하단 패널 상세 탭·상세 페이지 공통)에 "다음 실행 예정"(`nextRunAt`, 자동 실행·사용 여부가 모두 켜진 경우만 값)과 "최근 실행 메시지"(`lastRunMessage`)를 추가한다. 값이 없으면 "-"(Clarify 2026-09-14 Q5=A, DIFF-021 — 디자인 확인 요청 병기).
- **FR-039**: 목록·상세·이력·리소스 종류는 로딩·데이터 없음·검색 결과 없음·권한(403)·미존재(404)·네트워크/서버 오류를 구분해 표시하고 재조회 실패 시 이전 행을 남기지 않는다(DIFF-022·023).
- **FR-040**: 017은 `/scheduler/schedules*`·`/scheduler/workloads/resource-types`만 사용한다. 워크로드 배치(`/scheduler/workloads*`)·정책·엔진·디스패치·진단 API와 혼용하지 않으며, 실행 상세(`/runs/{runId}`)는 Figma에 화면이 없어 연동하지 않는다(DIFF-020·024).
- **FR-041**: 구현 착수 직전 `/v3/api-docs`를 재조회해 contracts/api-contract.md §0과 대조하고, 서버에 스케줄이 생기면 목록 항목·실행 이력 행을 GET으로 실측해 §2에 추기한다. 조사·검증 목적의 스케줄 생성·즉시 실행은 사용자 승인 후 지정된 테스트 스케줄로만 수행한다.

### Key Entities

- **스케줄러(Scheduler)**: 스케줄 ID(식별자·편집 불가), 스케줄명, 리소스 종류, 실행 주기(Quartz cron 문자열 — 해석하지 않음), 설명, 자동 실행(boolean), 사용 여부(boolean), 생성자, 등록 일시, 수정자, 수정 일시, 처리 상태, 최근 실행 시작/종료 시간(목록 표시).
- **처리 상태(SchedulerStatus)**: Completed / Running / Failed / Pending — Badge 색 계열 매핑은 FR-006. **[Phase 2]** 서버 `lastRunStatus`(RUNNING·COMPLETED·FAILED·null) 매핑 + Unknown(FR-034).
- **실행 이력(SchedulerRun)**: 소속 스케줄 ID, 시작 시간, 종료 시간, 처리 상태, 메시지 — 즉시 실행 시 1건 추가. **[Phase 2]** 서버 `ScheduleRunResponse`(runId·scheduleKey·triggerType AUTO/MANUAL·status·startedAt·finishedAt·message·집계 건수). 자동 실행이 대상 0건으로 끝난 회차는 이력에 남지 않는다(최근 실행 메시지로만 확인).
- **스케줄러 Draft**: 생성/편집 폼 입력(스케줄 ID는 create에서만 입력).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 사용자는 추가 안내 없이 목록 조회·검색·선택·생성·편집·삭제·즉시 실행·상세/이력 확인을 수행할 수 있다.
- **SC-002**: 네 화면(목록·생성 폼·실행주기 설명 모달·상세)이 각 Figma 노드와 구조·상태 표현에서 일치한다.
- **SC-003**: 생성·편집·삭제·즉시 실행이 목록·하단 패널·상세·실행 이력에 즉시 반영된다(세션 내). *(Phase 2: 변경 성공 후 관련 query 재조회로 반영 — 같은 query key 공유)*
- **SC-004**: 필수값 미충족 시 생성/저장이 차단되어 잘못된 스케줄러가 만들어지지 않는다.
- **SC-005**: 즉시 실행 결과가 목록 하단 이력과 상세 이력에서 동일하게 확인된다.
- **SC-006**: 8개 User Story의 Independent Test가 브라우저에서 통과한다.

## Assumptions

- 목록 라우트는 기존 menuTree의 지능형 예측 진단 하위 스케줄러 리프를 사용한다(정확한 경로는 계획 단계 menuTree 대조 — 사용자 지정 경로는 `/diagnostics/scheduler` 계열 4개). 생성·상세·편집은 수동 라우트로 추가한다(010/012 전체 페이지 폼 선례).
- 목록의 시작/종료 시간은 최근 실행의 시작/종료 시간이며 fixture 권위값으로 제공한다(계획 단계 Figma 대조).
- 리소스 종류 옵션은 화면 검증에 필요한 최소 fixture 옵션만 제공한다(Clarifications — 전체 자원 체계 임의 생성 금지). 처리 상태 표시 문구(원문 표기)는 Figma·fixture 기준으로 계획 단계에서 확정한다.
- 실행 주기는 공백 구분 6~7개 필드 형태만 UI에서 검증한다(Clarifications). 각 필드의 구문 검증·해석·다음 실행 시각 계산은 서버(API 연동) 범위이며 도움말 모달은 정보 문서다.
- 즉시 실행의 결정적 결과는 fixture가 스케줄러별로 정의한다(예: 지정된 다음 실행 결과 — 데이터 모델 단계에서 확정). 즉시 실행 후 스케줄러의 처리 상태·시작/종료 시간은 추가된 이력과 일치하게 갱신된다.
- 생성 완료 → 생성된 상세, 편집 완료 → 해당 상세로 이동한다(Clarifications 확정).
- 검색 부분 일치·대소문자 무시, 같은 행 재클릭 시 선택 유지, "-" 표시, Excel no-op seam, 새로고침 재마운트 초기화는 011~016 확정 패턴을 따른다.
- 하단 패널 실행 이력 탭의 컬럼·페이지네이션 구성은 상세 페이지 실행 이력 테이블과 동일 컴포넌트를 공용한다(Figma 대조는 계획 단계).

## Phase 2 Assumptions (2026-09-14)

- Swagger description에 기재된 required·enum·409/400 조건을 계약으로 신뢰한다. 조사 시점 서버 스케줄이 0건이라 목록 항목·실행 이력 행의 실제 값은 미실측이며 구현 착수 시 재확인한다(FR-041).
- 즉시 실행은 동기라 수 초 이상 걸릴 수 있다 — 요청 중 pending 표시로 중복 클릭을 막고, 서버 "이미 실행 중 409"에 의존한다(idempotency 키 없음).
- RUNNING 상태 갱신을 위한 폴링은 두지 않는다(사용자 지시의 백그라운드 실행 금지 정신). 새로고침·재진입으로 갱신한다.
- 편집 요청에서 엔진·정책·전력·온도·배치 순서를 생략하면 서버가 기존 값을 유지한다(description) — 유실 없음.
- 실행 이력 `sort` 허용 필드는 미기재라 구현 시 실측(400 message)으로 확정한다.
- 실서버 변경 검증(생성·편집·즉시 실행·삭제)은 사용자 승인 후 테스트 스케줄로만 수행한다.

## Out of Scope (Phase 2)

- 실행 상세(`/runs/{runId}` 배치 결정), 엔진·정책·전력/온도·배치 순서 필드, 워크로드 API, 실행 이력 서버 검색(백엔드 요청), Excel 내보내기(API 미제공), RUNNING 폴링, 다중 선택 삭제 UI(Figma 단일 선택).

## Out of Scope

- 실제 스케줄 등록·작업 실행·cron 해석/다음 실행 시각 계산/작업 예약 엔진, 백엔드 API·네트워크 요청·polling·서버 페이지네이션
- 실제 Excel 파일 생성, 외부 라이브러리 설치
- 새로고침 후 생성·수정·삭제·실행 이력 유지(영속화)
- Figma에 없는 카드·필터·드롭다운·통계 UI, 권한 정책
