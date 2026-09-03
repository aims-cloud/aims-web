# Research: 스케줄러 UI (017-diagnostics-scheduler)

**Date**: 2026-09-03 | **Input**: spec.md, Figma 4노드, INNOGRID UI MCP + 설치본 d.ts(@innogrid/ui@0.0.54), 기존 011~016 구현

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
