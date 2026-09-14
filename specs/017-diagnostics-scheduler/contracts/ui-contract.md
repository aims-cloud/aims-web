# UI Contract: 스케줄러 UI (017-diagnostics-scheduler)

**Date**: 2026-09-03 | **Figma**: 목록 10:115852 · 생성 10:118351 · 실행주기 설명 10:117975 · 상세 10:119383 (fileKey PuiZBVgfA7nUCKunjFessY)

> **Phase 2(2026-09-14)**: 데이터·동작 계약은 [api-query-contract.md](./api-query-contract.md)가 우선한다. 이 문서의 `runNow` fixture(§8)·`existingIds`·`useClientPagination`·Excel no-op seam 서술은 Phase 1 이력이다(DIFF-001·008·012·016).

## 1. 라우트 계약

| 경로 | 페이지 | handle(breadcrumb / title) |
|------|--------|---------------------------|
| `/diagnostics/scheduler` | SchedulerPage | `['CMP','지능형 예측 진단','스케줄러']` / `스케줄러` (pageElements/pageHandles 각 1줄) |
| `/diagnostics/scheduler/create` | SchedulerFormPage mode="create" | `['CMP','지능형 예측 진단','스케줄러','생성']` / `스케줄러 생성` |
| `/diagnostics/scheduler/:schedulerId` | SchedulerDetailPage | `['CMP','지능형 예측 진단','스케줄러','상세']` / `스케줄러 상세` |
| `/diagnostics/scheduler/:schedulerId/edit` | SchedulerFormPage mode="edit" | `['CMP','지능형 예측 진단','스케줄러','편집']` / `스케줄러 편집` |

- 수동 자식 라우트 선언 순서: `create` → `:schedulerId` → `:schedulerId/edit`(생성을 파라미터 라우트보다 먼저 — router 주석 선례).
- 편집 화면 breadcrumb/title은 Figma 미제공 — 010/012 폼 선례 규칙('편집')을 따른다.

## 2. 목록 화면 (SchedulerPage)

### 툴바 (SchedulerToolbar)

| 요소 | 계약 |
|------|------|
| 생성 | Button primary — `/diagnostics/scheduler/create` 이동. 항상 활성 |
| 편집 / 삭제 / 즉시 실행 | Button secondary — 선택 행 없으면 `disabled`(FR-007). 편집 → `/:id/edit`, 삭제 → AlertDialog, 즉시 실행 → `runNow` |
| 검색 | SearchInput placeholder '검색어를 입력해주세요.' — 4필드 부분 일치(FR-004), 적용·초기화 시 pageResetKey로 1페이지 복귀 |
| Excel | 아이콘 버튼(excel.svg, aria-label '엑셀 다운로드') — no-op seam 콜백(FR-028) |
| 새로고침 | IconButton — 검색·정렬·페이지·선택·하단 탭 전체 초기 상태 복원(toolbarKey/tableKey 재마운트 선례) |

버튼 그룹과 검색창 사이 세로 구분선(Figma).

### 테이블 (SchedulerTable)

- 10컬럼 순서 고정: 스케줄 ID · 스케줄명 · 리소스 종류 · 실행 주기 · 설명 · 자동 실행 여부 · 사용 여부 · 시작 시간 · 종료 시간 · 처리 상태. 전 컬럼 정렬.
- 자동 실행/사용 여부 = `예`/`아니오`, 설명 빈 값·종료 시간 null = `-`, 처리 상태 = SchedulerStatusBadge.
- 단일 행 선택(클릭 강조, 015 수정판 유지 wrapper — research R-3e), `getRowId = row.id`, `useClientPagination` 10건.
- `emptyMessage`: 검색 중 `'검색 결과가 없습니다.'` / 기본 `'등록된 스케줄러가 없습니다.'`(FR-005).
- 시작/종료 시간 정렬은 timestamp accessorFn(null → -1).

### 하단 패널 (SchedulerBottomPanel — 선택 행 있을 때만 렌더, FR-008)

- Tabs: `상세`(기본) / `실행 이력` + 우측 `상세 보기` Button secondary → `/:id`.
- 상세 탭 = SchedulerDetailGrid(§4). 실행 이력 탭 = SchedulerHistoryToolbar + SchedulerHistoryTable(§5).
- 다른 행 선택 시: 탭 상세 복귀 + 이력 검색·페이지 초기화(선택 id를 key로 재마운트). 선택 행이 검색 제외·삭제되면 선택·패널 해제(FR-012).

## 3. 생성/편집 폼 (SchedulerFormPage + SchedulerForm)

- 구조: ReportForm 선례 — 외곽 `flex h-full min-h-0 flex-col`, 본문 `min-h-0 flex-1 overflow-y-auto px-6`, 콘텐츠 `max-w-[560px] flex-col gap-5 pb-10`, 하단 액션 바 `flex shrink-0 items-center justify-end gap-1.5 border-t border-gray-50 p-6`.
- 필드 순서·계약:

| # | 필드 | 컴포넌트 | 계약 |
|---|------|----------|------|
| 1 | 스케줄 ID * | Input | placeholder '스케줄 ID를 입력해주세요.' — edit에서 `disabled`(FR-023, 값 표시 유지) |
| 2 | 스케줄명 * | Input | placeholder '스케줄명을 입력해주세요.' |
| 3 | 리소스 종류 * | Select | placeholder '리소스 종류를 입력해주세요.'(Figma 원문 유지) — RESOURCE_TYPE_OPTIONS |
| 4 | 실행 주기 * | Input + 라벨 옆 '자세히' Button secondary(small) | placeholder **'실행 주기를 입력해주세요.'**(Figma 비밀번호 문구는 오기 — Clarifications). 자세히 → CronHelpModal |
| 5 | 자동 실행 | Switch | 기본 OFF. 라벨은 외부 `<label htmlFor>` 연결(Switch에 라벨 prop 없음) |
| 6 | 사용 여부 | Switch | 기본 OFF |
| 7 | 설명 | Textarea | placeholder '설명을 입력해주세요.' — 선택 입력 |

- 필수 표시: FieldLabel(빨간 `*`). 검증은 제출 시 필드 오류 표시(data-model §5), 오류 필드는 `variant='err'`+`errMessage` 또는 FieldError.
- 하단 버튼: 취소(secondary) + create `생성` / edit `저장`(primary — FR-024, ReportForm의 '수정' 대신 스펙 문구 '저장').
- 제출 성공: create → 생성된 `/:id` 상세, edit → 해당 상세. 취소: create → 목록, edit → 상세(FR-016/024 — 취소 복귀는 IntegratedReportFormPage 선례와 동일 규칙).
- edit에 존재하지 않는 id: 안내 문구 + '목록으로' Button secondary 가드(FR-022).

## 4. 상세 정보 그리드 (SchedulerDetailGrid — 하단 패널·상세 공유, FR-009)

KeyValueTable 2열, 순서(Figma 목록 하단·상세 공통):

| 행 | 좌 | 우 |
|----|----|----|
| 1 | 스케줄 ID | 스케줄명 |
| 2 | 실행주기 | 설명 |
| 3 | 자동 실행 | 사용 여부 |
| 4 | 생성자 | 등록 일시 |
| 5 | 수정자 | 수정 일시 |
| 6 | 처리 상태(Badge) — 마지막 홀수 행 full width(`fullWidthLastRow`) | |

값 표기: boolean `예`/`아니오`, 빈 값 `-`, 처리 상태 SchedulerStatusBadge.

## 5. 실행 이력 (SchedulerHistoryToolbar + SchedulerHistoryTable — 하단 패널·상세 공유, FR-010/021)

- 툴바: SearchInput('검색어를 입력해주세요.') + 우측 Excel(no-op seam)·새로고침(이력 검색·페이지·정렬 초기화) 아이콘.
- 테이블 5컬럼(전 컬럼 정렬): 스케줄 ID(=schedulerId) · 시작 시간 · 종료 시간 · 처리 상태(Badge) · 메시지. null → '-'. 클라이언트 페이지네이션 10건.
- `emptyMessage`: 검색 중 '검색 결과가 없습니다.' / 기본 '실행 이력이 없습니다.'

## 6. 실행주기 설명 모달 (CronHelpModal — FR-017/018/019)

- Modal `size={{ width: 740 }}`, title `실행주기 설명 (Cron Expression)`, X·Escape 닫기 + focus trap(Modal 내장), 긴 콘텐츠 내부 세로 스크롤(내장). 정보 문서 — cron 해석·실행 없음.
- 콘텐츠는 `cronHelpContent.ts` 읽기 전용 상수 3종(안내·필드 표·특수문자·예제)을 map 렌더 — JSX 반복 금지.

### 6a. 안내 박스(회색 배경)

- 제목: `실행주기 입력 형식`
- 본문: `Quartz Cron 표현 식은 공백으로 구분되는 6개 또는 7개의 필드로 구성됩니다. 각 필드의 순서는 다음과 같습니다.` + `[초] [분] [시] [일] [월] [요일] [연도]`
- `주의사항` bullet 2건:
  - `일자를 나타내는 필드와 요일을 나타내는 필드는 동시에 설정 할 수 없습니다. 이 경우는 둘 중 하나의 필드는 "?"로 설정하여, 고려되지 않도록 하여야 합니다.`
  - `'C' 문자에 대한 구현은 완전하지 않습니다.`

### 6b. 필드 표 (필드명 / 필수 여부 / 입력값 / 특수문자)

| 필드명 | 필수 여부 | 입력값 | 특수문자 |
|--------|-----------|--------|----------|
| 초 | Y | 0-59 | `,-*/` |
| 분 | Y | 0-59 | `,-*/` |
| 시 | Y | 0-23 | `,-*/` |
| 일 | Y | 1-31 | `,-*?/LWC` |
| 월 | Y | 1-12 or JAN-DEC | `,-*/` |
| 요일 | Y | 1-7 or SUN-SAT | `,-*?/LC#` |
| 년도 | N | empty, 1970-2099 | `,-*/` |

### 6c. 특수문자 설명 (기호 / 설명)

| 기호 | 설명 |
|------|------|
| `*` | 매초, 매분, 매시, 매일, 매월, 매년을 의미합니다. 예를 들어, 분을 나타내는 두 번째 필드가 "\*"인 경우는 매분 수행한다는 의미입니다. |
| `?` | 해당 필드를 고려하지 않는다는 의미입니다. 일자를 나타내는 필드와 요일을 나타내는 필드는 동시에 설정 할 수 없습니다. 이 경우는 둘 중 하나의 필드는 "?"로 설정하여, 고려되지 않도록 하여야 합니다. |
| `-` | 일련의 범위를 나타낼 때 사용합니다. 예를 들어 "10-12"는 10,11,12를 의미합니다. |
| `,` | 일련의 값들을 나열하기 위하여 사용합니다. 예를 들어, 분을 나타내는 필드가 "1,3,5"로 설정되어 있을 경우, 1분, 3분, 5분에 Job이 수행된다는 의미입니다. 요일의 경우는 쉼표로 값을 나타내는 숫자와 문자열을 사용할 수 있습니다. 예를 들어, 요일 필드의 "MON,WED,FRI"는 월요일, 수요일, 금요일에 Job이 수행된다는 의미입니다. |
| `/` | 초기치를 기준으로 일정한 값으로 증가 되는 값들을 나타낼 때 사용합니다. 예를 들어, 초를 나타내는 필드의 "0/15"는 0초를 시작으로 15초씩 증가하는 값들을 의미합니다. 즉, "0, 15, 30, 45"와 동일한 의미입니다. 그리고 "5/15"은 "5, 20, 35, 50"과 같은 의미입니다. "/"앞에 "\*"를 사용할 경우는 "\*"가 0의 의미를 갖습니다. ("\*/5" == "0/5") |
| `L` | 마지막을 나타내는 "last"의 약어로 일자 필드 및 요일 필드에서 사용 할 수 있으며, 필드 마다 다른 의미를 나타냅니다. 일자 필드에서 사용 시에는 그 달의 마지막 날짜를 나타냅니다. 예를 들어, 1월은 31일이 마지막 날이고 2월은 28일이 마지막 날입니다. 그리고 요일 필드에서 "L"만을 사용할 경우는 7또는 SAT(토요일)을 나타냅니다. "L"앞에 숫자를 사용할 경우는 매달 마지막 XXX 요일이라는 의미를 갖습니다. 예를 들어, "6L"은 그 달의 마지막 금요일을 의미합니다. |
| `W` | 주중을 나타내는 "weekday"의 약어입니다. 일자를 나타내는 필드에서 사용하며 주어진 일자에 근접한 Weekday (Monday-Friday)를 나타낼 때 사용합니다. 예를 들어 "15W"는 매달 15일에 근접한 Weekday 를 의미합니다. 만약 그 달의 15일이 토요일이라면 금요일인 14일에 Job이 수행됩니다. 만약 그 달의 15일이 일요일이라면 월요일인 16일에 수행 됩니다. 만약 15일이 수요일이라면 15일에 수행됩니다. 그러나 "1W"로 설정되어 있고 1일이 토요일이라면 금요일인 이전달의 마지막 날이 아니라 3일 후인 월요일에 수행됩니다. |
| `#` | 그 달의 n 번째 요일을 나타내기 위하여 요일 필드에 사용합니다. 예를 들어 "6#3"은 3번째 금요일을 의미("6" = Friday, "#3" = 3번째)입니다. 다른 예로 "2#1"은 첫 번째 월요일을 "4#5"은 다섯 번째 수요일을 의미합니다. "4#5"의 경우 만약 그 달에 5번째 수요일이 없는 경우 해당 월에는 Job이 수행되지 않습니다. |
| `C` | "calendar"의 약자로 트리거에 설정된 Quartz Calendar에 의하여 해당 값이 결정됩니다. Calendar가 설정되어 있지 않으면, 트리거의 실행에 대하여 항상 허용하는 Calendar가 설정된 것으로 간주합니다. |

### 6d. 사용예제 표 (실행주기 / 설명)

| 실행주기 | 설명 |
|----------|------|
| `0 0 12 * * ?` | 매일 12시 정각에 실행 |
| `0 15 10 ? * *` | 매일 10시 15분에 실행 |
| `0 15 10 * * ?` | 매일 10시 15분에 실행 |
| `0 15 10 * * ? *` | 매일 10시 15분에 실행 |
| `0 15 10 * * ? 2005` | 2005년도에 한하여 매일 10시 15분에 실행 |
| `0 * 14 * * ?` | 매일 2시부터 2시 59분까지 매분 실행 |
| `0 0/5 14 * * ?` | 매일 2시 정각부터 2시 55분까지 매5분마다 실행 |
| `0 0/5 14,18 * * ?` | 매일 2시 정각부터 2시 55분까지 매 5분마다 그리고 6시 정각부터 6시 55분까지 매 5분마다 실행 |
| `0 0-5 14 * * ?` | 매일 2시 정각부터 2시 5분까지 매분마다 실행 |
| `0 10,44 14 ? 3 WED` | 3월 매주 수요일 2시 10분과 2시 44분에 실행 |
| `0 15 10 ? * MON-FRI` | 매주 월요일부터 금요일 10시 15분에 실행 |
| `0 15 10 15 * ?` | 매달 15일 10시 15분에 실행 |
| `0 15 10 L * ?` | 매달 마지막 날 10시 15분에 실행 |
| `0 15 10 ? * 6L` | 매달 마지막 금요일 10시 15분에 실행 |
| `0 15 10 ? * 6L 2002-2005` | 2002년부터 2005년 매달 마지막 금요일 10시 15분에 실행 |
| `0 15 10 ? * 6#3` | 매달 3번째 금요일 10시 15분에 실행 |
| `0 0 12 1/5 * ?` | 매달 1일부터 5일 간격으로 12시에 실행 |
| `0 11 11 11 11 ?` | 매년 11월 11일 11시 11분에 실행 |

(Figma 원문에는 동일 설명의 유사 예제가 연속 표기 — 위 목록이 Figma 표 전문이며 순서 그대로 렌더한다.)

## 7. 상세 페이지 (SchedulerDetailPage)

- 제목 아래 버튼 행: 편집·삭제·즉시 실행(Button secondary — Figma). 편집 → `/:id/edit`, 삭제 → AlertDialog 확인 후 `remove` + 목록 이동, 즉시 실행 → `runNow` 즉시 반영.
- ContentCard `상세 정보`: SchedulerDetailGrid(§4).
- 하단 영역: `실행 이력` 단일 탭 헤더(Figma — Tabs 1개 또는 동일 시각의 섹션 헤더, 구현 시 기존 단일 탭 선례 확인) + SchedulerHistoryToolbar + SchedulerHistoryTable(§5).
- 존재하지 않는 schedulerId: 안내 문구 + '목록으로' 이동 가드(FR-022) — 빈 상세 렌더 금지.

## 8. 삭제·즉시 실행 계약 (FR-025/026/027)

- 삭제 AlertDialog: 스케줄명 포함 확인 문구, 확인 시 `remove(id)` → 목록(상세에서 삭제 포함), 취소 시 데이터·선택 유지.
- 즉시 실행: `runNow(id)` → data-model §3 규칙으로 이력 1건 + 스케줄러 status/시각 갱신 → useSyncExternalStore 구독으로 목록·하단 패널·상세 동시 반영.

## 9. 상태 Badge 계약 (FR-006 — research R-1f 결정)

| 상태 | Badge color | 렌더 색 |
|------|-------------|---------|
| Completed | `important` | 초록(Figma 확정) |
| Running | `normal` | 파랑 |
| Failed | `error` | 빨강 |
| Pending | `neutral` | 회색 |

목록·하단 패널·상세·실행 이력 모두 SchedulerStatusBadge 단일 컴포넌트 사용.

## 10. 접근성 (FR-029)

- Switch·Input·Select·Textarea에 `<label htmlFor>`/`id` 연결, 필수 필드 `*` 표시 + 오류 문구.
- 아이콘 버튼 aria-label(엑셀 다운로드/새로고침). 모달 focus trap·Escape(Modal 내장).
- 링크·버튼 키보드 접근(기존 innogrid 컴포넌트 기본 동작).
