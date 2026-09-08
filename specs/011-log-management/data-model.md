# Data Model: 관측 로그 관리 UI

정의 위치: `src/features/log-management/types/log.ts`. 화면용 ViewModel이며 실제 API 계약이 아니다(FR-020). repository 경계(FR-021)는 이 타입만 노출한다.

## LogEntry

```ts
/** 결과 상태 — 문자열 직접 비교 금지(union) */
export type LogResult = 'success' | 'failure' | 'inProgress'

/** 작업 감사 로그 1건 (Figma 10:37545 컬럼 + 10:40760 상세 항목) */
export interface LogEntry {
  id: string
  /** 생성 일시 — 정렬·기간 필터 기준. 'YYYY. MM. DD HH:mm:ss' 고정 문자열 */
  createdAtText: string
  /** ISO 'YYYY-MM-DD' — 기간 비교용(문자열 파싱 대신 fixture에 병기) */
  createdDate: string
  /** 완료 일시 — 진행중이면 null → "-" */
  completedAtText: string | null
  userId: string
  userDisplayName: string
  /** 화면 — 없으면 null → "-" */
  screen: string | null
  /** 접속 IP — 상세·하단 패널 전용(목록 컬럼·검색 대상 아님) */
  accessIp: string
  action: string
  content: string
  result: LogResult
  /** 설명 — 없으면 null → "-" */
  description: string | null
}
```

- 사용자 표시: 목록 컬럼은 `userDisplayName`, 하단 패널·상세는 `관리자 (superadmin)` 형태 → `formatUser(entry) = \`${userDisplayName} (${userId})\`` (logPresentation).
- `createdDate` 병기 이유: 기간 필터가 'YYYY-MM-DD' 문자열 비교(양 끝 포함)로 단순·안전 — 010 listFilters 선례.

## Repository 계약 (FR-021)

```ts
// repository/logRepository.ts
export interface LogRepository {
  listLogs(): LogEntry[]
  getLogById(id: string): LogEntry | null
}
// repository/fixtureLogRepository.ts — mocks/logs.ts 기반 구현(동기, 네트워크 흉내 없음)
export const fixtureLogRepository: LogRepository
```

## 필터 모델 (model/logFilters.ts)

```ts
export interface LogFilter {
  rangeStart: string | null   // 'YYYY-MM-DD'
  rangeEnd: string | null
  keyword: string             // 확정 검색어
}
export function isValidRange(start: string | null, end: string | null): boolean  // start<=end (한쪽 null 허용)
export function matchesLogFilter(entry: LogEntry, filter: LogFilter): boolean
// 기간: createdDate 기준 양 끝 포함(FR-010).
// 검색: userDisplayName·screen·action·content·description — 목록에 표시되는 5필드만.
// userId·접속 IP는 목록 미표시라 검색 대상 제외(FR-012의 제외 논리와 일관 — analyze F3 확정).
// 부분 일치·대소문자 무시. 두 조건 AND(FR-013).
```

## 표현 모델 (model/logPresentation.ts)

```ts
export const LOG_RESULT_LABELS: Record<LogResult, string>            // 성공/실패/진행중
export const LOG_RESULT_COLORS: Record<LogResult, BadgeProps['color']> // important/error/normal
export function displayValue(value: string | null): string           // null → '-' (FR-003)
```

## Fixture (mocks/logs.ts)

- `LOG_FIXTURES: LogEntry[]` 26건 — 페이지 크기 10 기준 3페이지(페이지네이션 검증).
- 분포: 결과 success 다수·failure 3건·inProgress 2건(완료 일시 null), 화면 null 다수(Figma "-"), 설명 null 다수, 생성 일시 2026-02~2026-03 분포(기간 필터 검증), 대소문자 혼합 영문 값 포함(검색 검증).
- 표본 텍스트는 Figma 원문 재사용: 내용 '로그인', 작업 '사용자', 사용자 '관리자(superadmin)', IP '192.168.130.251', 일시 '2026.02. 25 11:33:00' 형식은 프로젝트 표기 규칙('2026. 02. 25 11:33:00')으로 통일.
- 전체 건수·페이지 수는 항상 fixture에서 계산(Clarifications — 326/58 하드코딩 금지).


---

# Phase 2 Data Model: API 연동 (2026-09-08)

위 Phase 1 모델은 이력으로 보존한다. Phase 2에서 `LogEntry`는 API 응답에서 mapper로 생성되는 ViewModel이 되고, fixture·`createdDate`·`inProgress`는 제거된다. DTO·mapper 상세는 [contracts/log-query-contract.md](./contracts/log-query-contract.md) §2·§3.

## LogEntry (Phase 2)

```ts
export type LogResult = 'success' | 'failure'          // API enum SUCCESS|FAILURE (DIFF-001 확정 — inProgress 제거)

export interface LogEntry {
  id: string                    // API logId(int64) → String (DIFF-009). 라우트 :logId·Table getRowId
  createdAtText: string         // startedAt → 브라우저 로컬 'YYYY. MM. DD HH:mm:ss' (DIFF-003)
  createdAt: Date               // 원본 시각 — 정렬·표시 재계산용(문자열 재파싱 금지)
  completedAtText: string | null
  userDisplayName: string       // userName
  userId: string | null         // 상세 응답에만 존재 (DIFF-002) — 목록 항목은 null
  accessIp: string | null       // clientIp — 상세 전용, 목록 항목은 null
  screen: string | null
  action: string
  content: string
  result: LogResult
  description: string | null
}
```

- 제거: `createdDate`(클라이언트 기간 비교용 — 서버 필터로 대체), `inProgress`.
- `formatUser(entry)`: `userId === null`이면 `userDisplayName`만, 있으면 `'이름 (id)'`. 목록 컬럼은 항상 `userDisplayName`.
- 문자열 필드는 텍스트 노드로만 렌더한다(HTML 해석 금지).

## LogListPage

```ts
export interface LogListPage {
  items: LogEntry[]
  page: number            // API 1-based
  size: number
  totalElements: number   // Table totalCount
  totalPages: number
}
```

## AppliedLogQuery (적용된 조회 조건)

contracts/log-query-contract.md §1. 초기값 `from=to=오늘`, `page=1`, `size=10`, `sort=null`, `keyword=''`. 필터·정렬 변경은 `page`를 1로 되돌린다. query key는 이 객체 전체다.

### 상태 전이

| 이벤트 | applied 변화 | 부수 효과 |
|--------|--------------|-----------|
| 기간 변경(DateField onChange) | `withRange` (page 1) | 무효 기간이면 요청 없음 + Table 오류 상태 |
| 검색 확정(SearchInput onSearch) | `withKeyword` (page 1) | |
| 정렬 변경 | `withSort` (page 1) | `startedAt` 외 컬럼은 정렬 불가(DIFF-007) |
| 페이지 이동 | `withPage` | 선택 해제 |
| 새로고침 | `initialLogQuery(now)` | 툴바 재마운트, 선택 해제, 정렬 초기화 |

## 상세 조회 상태 (하단 패널·상세 페이지 공용)

| 상태 | 판정 | 표시 |
|------|------|------|
| 비정수 id | `!/^\d+$/.test(logId)` | Not Found 문구(요청 없음) |
| 로딩 | `isPending` | 로딩 문구 — Not Found 표시 금지 |
| not-found | `ApiError.status === 404` | Phase 1 Not Found 문구 |
| forbidden | 401 \| 403 | 권한 오류 문구 |
| server | 그 외·네트워크·MappingError·`success=false` | 서버 오류 문구 |
| 정상 | data | `LogDetailTable` |

## 검증 규칙 (mapper)

- 필수: `logId`(safe integer), `startedAt`(파싱 가능), `result`(SUCCESS|FAILURE). 하나라도 실패 → `MappingError(field)` → query error. 부분 성공 렌더 없음.
- 선택: `completedAt`·`screen`·`description`·`userId`·`clientIp` — `undefined|null|''` → null → "-".
- `MappingError`에는 필드명만 담는다(로그 본문 비포함).
