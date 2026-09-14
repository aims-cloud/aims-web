# Research: 스케줄러 UI (017-diagnostics-scheduler)

**Date**: 2026-09-03 (Phase 1) · 2026-09-14 (Phase 2 API 연동 조사 R-5~R-8 추가) | **Input**: spec.md, Figma 4노드 + Section 479-78069, INNOGRID UI MCP + 설치본 d.ts(@innogrid/ui@0.0.54), 기존 011~016 구현, Swagger `/v3/api-docs`

## R-1. Figma 판독 (fileKey PuiZBVgfA7nUCKunjFessY)

### R-1a. 목록 10:115852

- breadcrumb `CMP > 지능형 예측 진단 > 스케줄러`, 제목 "스케줄러". LNB: 지능형 예측 진단 그룹 아래 스케줄러(활성)·자원 최적화 진단.
- 툴바: 좌측 생성(primary) + 편집·삭제·즉시 실행(secondary) + 세로 구분선 + 검색창(placeholder '검색어를 입력해주세요.', ~240px), 우측 Excel·새로고침 아이콘 버튼.
- 목록 10컬럼(전 컬럼 정렬 아이콘): 스케줄 ID·스케줄명·리소스 종류·실행 주기·설명·자동 실행 여부·사용 여부·시작 시간·종료 시간·처리 상태. 처리 상태 = 초록 "Completed" pill Badge. 페이지네이션 10 / 전체 326 / 1/58(더미 — R-1e).
- 선택 행 파란 하이라이트. 하단 패널: 탭 상세/실행 이력 + 우측 상세 보기 버튼(secondary).
- 하단 상세 탭 = 2열 key-value 표: (스케줄 ID/스케줄명)(실행주기/설명)(자동 실행/사용 여부)(생성자/등록 일시)(수정자/수정 일시)(처리 상태 — 마지막 홀수 행 full width, Badge).

### R-1b. 생성 10:118351

- breadcrumb `... > 스케줄러 > 생성`, 제목 "스케줄러 생성". 필드 컬럼 폭 ~556px, 세로 스택.
- 필드: 스케줄 ID*(Input) → 스케줄명*(Input) → 리소스 종류*(Select, placeholder '리소스 종류를 입력해주세요.') → 실행 주기*(라벨 옆 "자세히" 버튼, Input) → 자동 실행(Switch OFF) → 사용 여부(Switch OFF) → 설명(Textarea, placeholder '설명을 입력해주세요.').
- 필수 표시는 라벨 옆 빨간 `*`. Input placeholder는 '{라벨}을(를) 입력해주세요.' 패턴.
- 실행 주기 placeholder가 "비밀번호를 한번 더 입력해주세요."로 표시 — **오기 확정**(Clarifications: '실행 주기를 입력해주세요.'로 구현).
- 하단 고정 액션 영역: 콘텐츠 아래 전체폭 border-top + 우측 취소(secondary)·생성(primary) — ReportForm 하단 액션 바와 동일 구조(R-3b).

### R-1c. 실행주기 설명 모달 10:117975

- 제목 "실행주기 설명 (Cron Expression)" + X 닫기. 콘텐츠 740px 폭, 세로로 매우 긴 문서(스크롤).
- 구성: ① 회색 안내 박스(입력 형식 + 주의사항 2건) ② 필드 표(필드명/필수 여부/입력값/특수문자 — 7행) ③ 특수문자 설명 목록(`*` `?` `-` `,` `/` `L` `W` `#` `C` — 9항목) ④ 사용예제 표(실행주기/설명 — 19행).
- 전체 텍스트는 contracts/ui-contract.md에 전사 완료 — 컴포넌트 JSX 반복 작성 금지, 읽기 전용 상수 모듈로 분리(사용자 지정).

### R-1d. 상세 10:119383

- breadcrumb `... > 스케줄러 > 상세`, 제목 "스케줄러 상세". 제목 아래 편집·삭제·즉시 실행(secondary) 버튼 행.
- "상세 정보" 카드: 하단 패널 상세 탭과 동일한 2열 key-value 표(처리 상태 Badge 마지막 full-width 행) — FR-009 공유 컴포넌트 근거.
- 하단 실행 이력 영역: "실행 이력" 단일 탭 헤더 + 검색창 + 우측 Excel·새로고침 아이콘 + 5컬럼 테이블(스케줄 ID·시작 시간·종료 시간·처리 상태 Badge·메시지 '-') + 페이지네이션.
- 상세 정보 값들이 모두 "test", 이력 326건/58페이지 — 더미 데이터(R-1e).

### R-1e. Figma 더미/오기 판정

| 항목 | Figma 표시 | 판정 |
|------|-----------|------|
| 실행 주기 placeholder | "비밀번호를 한번 더 입력해주세요." | 오기 — '실행 주기를 입력해주세요.'로 구현(Clarifications) |
| 전체 326건 / 58페이지 | 목록·이력 공통 | 더미 — fixture 건수로 계산(FR-003), 하드코딩 금지 |
| 상세 정보 값 "test" | 상세·하단 패널 | 더미 — fixture 값 표시 |
| 이력 시각 "2025-10-20 16:52:37" 동일 반복 | 이력 테이블 | 더미 — fixture는 행별 상이한 결정적 시각 사용 |

### R-1f. ⚠ 처리 상태 Badge 색 — 스펙 FR-006과 Figma 충돌 (결정)

- **충돌**: 스펙 FR-006(요청 원문 그대로)은 "Completed=normal 계열"인데, 설치본 Badge에서 `normal`은 **파랑**으로 렌더된다(008/010 렌더 확인, `LOG_RESULT_COLORS` 선례: important=초록·error=빨강·normal=파랑). Figma 목록·상세·이력의 Completed Badge는 모두 **초록**이다. SC-002(Figma와 상태 표현 일치)와 FR-006 문구가 양립 불가.
- **Decision**: Figma 시각을 권위로 매핑한다 — **Completed=`important`(초록), Running=`normal`(파랑), Failed=`error`(빨강), Pending=`neutral`(회색)**.
- **Rationale**: ① Figma에 유일하게 나타나는 상태(Completed)가 초록으로 확정돼 있고 SC-002가 Figma 일치를 요구한다. ② 기존 로그 관리 선례도 성공=`important`(초록)를 사용한다. ③ 요청 원문의 "normal 계열"은 '정상(성공) 계열 색'의 의미로 쓰였을 가능성이 높고, 설치본 토큰명 `normal`(파랑)과 명칭이 어긋난 것으로 판단한다. Failed=error·Pending=neutral은 양쪽이 일치하므로 그대로 둔다.
- **Alternatives considered**: 스펙 문구 그대로 Completed=`normal`(파랑) — Figma·SC-002·로그 선례와 모두 어긋나 기각. 단, 사용자 지정 문구를 뒤집는 결정이므로 완료 보고에 명시하고, 다르게 원하면 매핑 상수 1곳만 수정하면 된다(FR-006 단일 관리).

## R-2. INNOGRID UI 검증 (MCP + 설치본 d.ts — 설치본 우선)

| 컴포넌트 | 검증 결과 |
|----------|-----------|
| Switch | `checked: boolean`(필수), `onCheckedChange(checked: boolean): void`(필수), `disabled?`. className/style/defaultChecked 없음(Radix root passthrough — `id` 전달 가능). 라벨 prop 없음 → 외부 `<label htmlFor>` 연결(gpu-dashboard 선례). MCP·d.ts 일치. |
| Badge | `color?: 'important'\|'error'\|'warning'\|'normal'\|'neutral'\|'purple'\|'pink'`. className/style 없음. 렌더 색: important=초록·normal=파랑·error=빨강·neutral=회색(008/010 확인). |
| Modal | `isOpen`/`title`/`onRequestClose`/`size`(`'small'\|'medium'\|'large'\|{width?,height?}`)/`action`/`buttonTitle`/`buttonDisabled`/`subButton`. 본문 세로 스크롤 내장(src 전 사용처가 별도 overflow 없이 의존). Cron 모달은 `{ width: 740 }`(Figma 콘텐츠 폭) + 내장 스크롤. 정보 모달이므로 확인 버튼 없이 X/Escape 닫기 — `action` 생략 가능 여부는 구현 시 d.ts 확인(불가하면 닫기 단일 버튼). |
| Table | 011~016 확정 패턴 재사용: `useTableSort`/`useTablePagination`/`useTableSelection`, `useClientPagination`, `getRowId`, `emptyMessage` 삼항, 행 클릭 단일 선택(객체 해제+함수 updater — 유지 wrapper는 015 수정판), `data-skip-row-click`(문자열 하드코딩), 고정 높이 `grid h-[520px]` 래퍼. |
| Tabs | 기존 하단 패널 선례(BillingChargeBottomPanel/PricePolicyBottomPanel) 재사용. |
| AlertDialog | type `'error'\|'success'\|'info'` — 삭제 확인은 기존 삭제 선례와 동일 구성. |
| Input/Select/Textarea/SearchInput/Button/IconButton | 011~016 사용 패턴 그대로. Input에 `disabled?: boolean` 존재. |

## R-3. 기존 구현 조사

### R-3a. 라우팅 (src/app/router.tsx, menuTree.ts)

- menuTree(90-99행): `/diagnostics`(지능형 예측 진단) → 리프 `/diagnostics/scheduler`(스케줄러)·`/diagnostics/resource-optimization`. 스펙 라우트와 정확히 일치.
- `pageElements`/`pageHandles`에 `/diagnostics/*` 항목 없음 → 현재 PlaceholderPage + breadcrumb 없음. 각 1줄 추가.
- 수동 자식 라우트는 `...leafRoutes` 뒤 report/integrated 선례 순서로: `create` → `:schedulerId` → `:schedulerId/edit` (생성 라우트를 `:schedulerId`보다 먼저 선언) + `handle: {...} satisfies AppRouteHandle`.

### R-3b. 전체 페이지 폼 (IntegratedReportFormPage + ReportForm — 직접 재사용할 구조)

- 페이지: `mode: 'create' | 'edit'` prop, 단일 repository 주입 라인, `useParams()`, 미존재 id 가드(안내 + "목록으로" 버튼), 제출 후 navigate. breadcrumb/title은 router handle 소관(페이지에 없음).
- 폼: 로컬 `FieldLabel`(13px semibold + 빨간 `*`)·`FieldError`(text-xs red-500), 외곽 `flex h-full min-h-0 flex-col` + 본문 `min-h-0 flex-1 overflow-y-auto px-6` + 콘텐츠 `max-w-[560px] flex-col gap-5 pb-10`, 필드 그룹 `flex flex-col gap-2.5`.
- 하단 액션 바(그대로): `flex shrink-0 items-center justify-end gap-1.5 border-t border-gray-50 p-6` + 취소(secondary)/생성·수정(primary). 017은 edit 시 버튼명 "저장"(FR-024).
- 검증 방식: 제출 시 `showErrors` 켜고 오류 있으면 차단 — 버튼 상시 활성 + 필드 오류 표시(FR-015의 "비활성화 또는 필드 오류" 중 후자, 선례 일치).

### R-3c. 상태 presenter·이력 테이블 선례

- `logPresentation.ts` 선례: `Record<Status, string>` 라벨 + `Record<Status, BadgeProps['color']>` 색 + `displayValue(null→'-')`. 017은 `schedulerPresentation.ts`에 상태 라벨·색·날짜 포맷·boolean 표기를 단일 관리(FR-006).
- `AlarmHistoryTable` 선례: hooks 내장, `columns useMemo`, Badge 셀 `enableSorting:false` 없음(정렬 유지 — 017 이력은 전 컬럼 정렬), `emptyMessage` 삼항. 017 이력 테이블도 동일 구조.

### R-3d. fixture repository (billing-charge 선례)

- 모듈 `let` 상태 + `Set<listener>` + `emitChange` + `useSyncExternalStore` 구독. id 생성 `x-${Date.now()}`, 단일 주입 지점 주석. 017은 mutable(생성·수정·삭제·즉시 실행)이므로 이 패턴 그대로.

### R-3e. 선택 유지 wrapper (015 수정판 — 필수)

설치본 Table은 다른 행 클릭 시 객체 `{}` 해제 후 함수 updater로 새 행을 넣는다. 유지 wrapper는 **함수 updater의 빈 결과만** 무시해야 한다(013 원형은 누적 결함):

```tsx
const setRowSelectionKeepingCurrent: typeof setRowSelection = (updater) => {
  setRowSelection((prev: RowSelection) => {
    if (typeof updater !== 'function') return updater
    const next = updater(prev)
    const hasSelection = Object.values(next).some(Boolean)
    return hasSelection ? next : prev
  })
}
```

### R-3f. 기타 확정

- Excel 아이콘: 기존 feature별 `excel.svg` 복사 + no-op seam 콜백(FR-028). 새로고침 = toolbarKey/tableKey 재마운트 + 상태 초기화 선례.
- Not Found: 안내 문구 + `text-status-positive underline` Link 선례(NetworkZoneDetailPage) 또는 R-3b의 "목록으로" 버튼 — 017은 전체 페이지이므로 R-3b 가드 형태.
- 상세 정보 표: `KeyValueTable`(`items`, `fullWidthLastRow`) — 처리 상태 마지막 홀수 행에 부합.
- 즉시 실행 시각: `toFullText`(YYYY-MM-DD HH:mm:ss) 포맷 헬퍼 선례 재사용.

## R-4. 결정 요약

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | Badge 매핑 Completed=`important`·Running=`normal`·Failed=`error`·Pending=`neutral` | R-1f — Figma 시각 권위, 단일 상수 관리 |
| D2 | 폼 페이지는 IntegratedReportFormPage+ReportForm 구조 복제(SchedulerFormPage+SchedulerForm) | R-3b 검증된 선례, 하단 액션 바 동일 |
| D3 | Cron 도움말 = Modal `{width: 740}` + 읽기 전용 상수 모듈(cronHelpContent.ts) | R-1c, 사용자 지정(JSX 반복 금지) |
| D4 | 즉시 실행 = 스케줄러별 fixture 지정 결과(manualRunResult) + 실행 시점 시각 | FR-026 결정적, Math.random 금지 — data-model 확정 |
| D5 | 검증은 필드 오류 표시 방식(버튼 상시 활성) | R-3b 선례 일치, FR-015 허용 범위 |
| D6 | 상세 정보 공유 = SchedulerDetailGrid(KeyValueTable), 이력 공유 = SchedulerHistoryTable+SchedulerHistoryToolbar | FR-009/010/021, 사용자 지정 |

## R-5. Phase 2 — 스케줄 API 조사 (2026-09-14, `/v3/api-docs` 직접 재조회 + GET·validate 실측)

**Decision**: 태그 `스케줄러 (스케줄)`의 7 endpoint(목록·생성·다중 삭제·상세·편집·즉시 실행·실행 주기 검증·실행 이력)와 `GET /scheduler/workloads/resource-types`를 연동 대상으로 확정한다. 실행 상세(`/runs/{runId}`)는 Figma 화면이 없어 제외. **Rationale**: 이 Swagger는 description에 required·enum·409/400 조건·필드 의미가 기재되어 추측이 거의 필요 없다. `/scheduler/workloads*`(워크로드 1회성 배치)·`/policies*`·`/history*`·`/dispatches*`는 다른 자원이다. **실측 제한**: 서버 스케줄 0건 — 오류 형태(404·비숫자 400·잘못된 sort/resourceType/size 400)·리소스 종류·`validateCron` 7종은 실측, 목록 항목·이력 행은 미실측. 조사 목적의 생성·즉시 실행은 하지 않았다(`DELETE ?ids=999999`는 "없는 ID 무시" 확인만).

**Decision**: 식별자 이원화 — 라우트·query key·삭제는 서버 PK `id`, 화면 "스케줄 ID"는 업무 키 `scheduleId`(이력은 `scheduleKey`). **Rationale**: description이 둘을 명확히 구분하고 비숫자 id는 400을 준다.

**Decision**: 실행 주기 검증을 6필드로 개정하고 `validateCron`을 blur 미리보기에 사용한다. 도움말은 Figma 원문 보존 + 미지원 주석. **Rationale**: 서버가 7필드·`C`를 400으로 거부(실측)하므로 Phase 1 "6개 또는 7개"를 유지하면 사용자가 서버 오류를 만난다. `validateCron`은 브라우저 cron 해석 없이 다음 실행 시각을 보여 주는 계약된 수단. **Alternatives**: 클라이언트에서 Quartz 파서 도입 — 사용자 지시(엔진 금지)·계약 중복, 기각.

**Decision**: 즉시 실행은 동기 완료 응답의 status로 결과를 알린다("접수" 없음). 사용 중지·실행 중은 버튼 비활성 + 서버 409 message. **Rationale**: description "지금 한 번 실행하고 완료된 실행 이력을 돌려줍니다(동기)", "사용 여부가 꺼져 있거나 이미 실행 중이면 409".

**Decision**: 목록·이력의 검색·정렬·페이지를 서버로 전환(011 감사 로그 서버 페이지 선례). 이력 검색은 파라미터가 없어 "현재 페이지 내 검색"으로 표기. Excel은 API 없음 → 비활성+툴팁.

**Decision**: fixture repository(`SchedulerRepository`·`fixtureSchedulerRepository`·`useSyncExternalStore`)를 TanStack Query 훅으로 대체하고 삭제한다. **Rationale**: 서버 페이지·비동기·mutation 상태(pending·토스트)가 필요해 동기 repository 인터페이스가 맞지 않는다. Phase 1의 "단일 주입 지점 1줄 교체" 결정은 그 지점을 훅 호출로 바꾸는 것으로 이행한다.

## R-6. Phase 2 — 공통 기반·재사용 확인

| 기반 | 실제 구현 | 재사용 |
|---|---|---|
| API Client·인증 | `src/shared/api`(`apiClient.get/post/put/delete`, envelope 언래핑, `ApiError`, GET만 인증 갱신 재시도) | `features/diagnostics-scheduler/api/schedulerApi.ts`(신규) |
| Mutation 토스트 | `src/shared/notification/mutationToast.ts`(025 — `success` 함수형·`status:'issue'`) | `hooks/useSchedulerMutations.ts`(신규) — 즉시 실행 FAILED는 issue |
| 서버 페이지네이션·정렬 | 011 `features/log-management/api/auditLogQueries.ts`(`AppliedLogQuery` key, `toListParams`, `mapListPage`), `components/LogTable.tsx`(controlled sorting ↔ `sort` 문자열, `totalCount`·`onPaginationChange`) | 동형 구현(`SchedulerListQuery{keyword,page,size,sort}`) |
| 오류 분류·상세 5상태 | 005/006/007 `classify*Error` | `schedulerQueries.ts classifyScheduleError`(비숫자 id는 요청 전 차단) |
| 일시·표시 | 007 mapper `formatServerDateTime`(UTC → 로컬) | `schedulerMapper.ts` |
| Phase 1 컴포넌트 | `SchedulerTable`·`SchedulerHistoryTable`(정렬·페이지 controlled 전환), `SchedulerToolbar`·`SchedulerHistoryToolbar`(Excel 비활성·isRefreshing·isRunning), `SchedulerForm`(형식 검증·미리보기·isSubmitting), `SchedulerDetailGrid`(2행 추가), `SchedulerStatusBadge`(Unknown), `CronHelpModal`(주석 행) | 구조 유지, props 확장 |

## R-7. Phase 2 — Figma 479-78069 비교

`get_metadata` 결과 3개 프레임(10:115852·10:118351·10:119383)과 하위 구성이 R-1과 동일하다. 신규 프레임·컨트롤 없음. Phase 2 화면 변경은 데이터 출처(API)·서버 페이지, Excel 비활성, 폼 검증 문구·미리보기 1줄·사용 여부 안내 1줄, 도움말 미지원 주석, 상세 카드 2행 추가, 즉시 실행 버튼 비활성 조건, 삭제 문구에 한정된다(api-ui-differences §G).

## R-8. Phase 2 — 이월 확인 항목 (구현 단계 확정)

| ID | 항목 |
|---|---|
| R-8a | `getRuns` `sort` 허용 필드 실측(5컬럼 각각 400 여부) → 불가 컬럼은 정렬 비활성 |
| R-8b | 서버에 스케줄이 생긴 뒤 목록 항목·이력 행 실측(`createdByName` null 여부, `resourceType` 빈 값, `lastRun*` null 조합) → api-contract §2 추기 |
| R-8c | 즉시 실행 동기 응답 소요 시간 — pending 표시·타임아웃 정책(공통 client 기본값) 확인 |
| R-8d | `keyword` 대상 필드 실측(스케줄 ID·이름·설명·리소스 종류 각각 검색) → FR-032 문구 확정 |
| R-8e | 상세 카드 2행 추가·도움말 주석의 시각 대조(디자인 확인 요청 병기) |


**구현 단계 판정 (2026-09-14, /speckit-implement)**

| ID | 판정 |
|---|---|
| R-8a | **미실측** — 서버 스케줄 0건. 코드는 `RUN_SORT_FIELDS`(scheduleKey·startedAt·finishedAt·status·message)로 요청. 400이 확인되면 해당 컬럼 `enableSorting: false` 처리 예정 |
| R-8b | **미실측** — 목록 항목·이력 행 실측 불가(0건). fetch 대체 데이터로 null 조합(lastRun* null, resourceType null)만 화면 검증 |
| R-8c | **미실측(실서버)** — fetch 대체 2.5초 지연으로 pending·중복 차단·토스트 1회 확인. 공통 client에 timeout 없음 → 응답까지 pending(계약 §F 요청 유지) |
| R-8d | **미실측** — 서버 0건. 화면 문구는 "검색어" 일반 표기 유지(필드 열거 안 함) |
| R-8e | 상세 카드 13항목(2행 추가) · 도움말 주의사항 1건 브라우저 표시 확인. 디자인 확인 요청은 유지 |
| R-9a | Button `isLoading` + `disabled`(설치본 d.ts 확인) — pending 중 로딩 표시로 확정 |
| R-9b | 13항목 홀수 → 마지막 "처리 상태" 행 `fullWidthLastRow`로 전체 폭 — 브라우저 확인 |
| R-9c | edit 페이지는 `useScheduleQuery` 5상태 분기 후 성공 시 `key={id}`로 폼 마운트(데이터 도착 후 draft 초기화, 재조회로 덮어쓰지 않음) — C14 확인 |

## R-9. Phase 2 — 계획 단계 결정 (2026-09-14, /speckit-plan)

**Decision**: query key에 `keyword·page·size·sort`를 전부 넣는다(007과 반대). **Rationale**: 스케줄 목록은 정렬·페이지가 서버 파라미터이고 응답이 페이지 단위라 key 분리가 정확하다(011 선례). 서버 데이터는 Query cache에만 두고 `useSyncExternalStore` snapshot을 제거한다.

**Decision**: 하단 패널은 `useScheduleRunsQuery`를 직접 호출한다. **Rationale**: 006의 slot 주입은 feature 간 import 경계 때문이었고, 017은 단일 feature라 불필요. 탭 활성 조건은 패널 내부 상태로 제어.

**Decision**: 즉시 실행 mutation은 자동 재시도 없음, pending 중 같은 스케줄의 즉시 실행·삭제 버튼 비활성, 결과 토스트는 응답 `run.status`로만 결정(재조회 결과·다른 사용자 실행으로 토스트 생성 금지). timeout·네트워크 오류는 "요청 실패"로 분류하고 "실행 여부는 실행 이력에서 확인" 안내를 덧붙인다. **Rationale**: 동기 API + 중복 실행 위험 + 25 토스트 1회 규칙.

**Decision**: 시간대 — 일시 표시는 UTC→브라우저 로컬 변환(005~007 규칙), cron 미리보기는 서버 `localTime`·`timezone`을 그대로 표시하고 브라우저에서 재계산하지 않으며 "Asia/Seoul 기준" 문구를 명시한다. **Rationale**: 사용자 지시 "로컬 시간대로 몰래 변환 금지" — 변환 사실을 숨기지 않고 cron 해석 시간대를 서버 값으로 드러낸다.

**Decision**: `validateCron`은 토스트 없이 인라인 표시(meta 미지정). **Rationale**: 필드 보조 검증이라 토스트가 소음이 되고, 025 공통 오류 처리와 중복을 피한다.

**Decision**: 이력 정렬 허용 필드는 구현 시 실측(R-8a) 후 불가 컬럼은 정렬 비활성. 서버 400 message가 허용 목록을 알려 준다.

**이월(구현 단계 확정)**: R-8a~e(research R-8) + R-9a 즉시 실행 pending 표시 형태(Button 로딩 여부 — innogrid Button `isLoading` prop 존재 확인), R-9b 상세 카드 13항목 배치(2열 홀수 유지 — 처리 상태 full-width 규칙), R-9c edit 페이지의 `useScheduleQuery` 5상태와 폼 초기화 순서(데이터 도착 후 마운트).

**analyze 반영(2026-09-14)**: FR-003·FR-004·FR-009·FR-029·SC-003·US 본문에 Phase 2 주석 병기(I1~I4·I6·A2), ui-contract에 우선순위 1줄(I5). **U1**: 공통 `httpClient`에 요청 timeout이 없음을 확인 — 즉시 실행은 응답까지 pending(임의 timeout 미도입, §F 확인 요청), A1 failure 문구를 "즉시 실행 요청에 실패했습니다."로 단순화.
