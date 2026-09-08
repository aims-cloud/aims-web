# Contract: 로그 관리 Query·Mapper 계약 (Phase 2)

**Feature**: 011-log-management | 파일: `src/features/log-management/api/auditLogApi.ts`(DTO·fetch), `auditLogMapper.ts`(변환), `auditLogQueries.ts`(query key·hooks), `model/logQuery.ts`(적용 조건)

Phase 1 `LogRepository`(동기 fixture 경계, ui-contract.md C-1)를 대체한다. 화면 컴포넌트는 여전히 `LogEntry`만 소비한다(FR-021·023).

## 1. 적용 조회 조건 (`model/logQuery.ts`)

```ts
export type SortDirection = 'asc' | 'desc'
export type LogSortColumn = 'createdAt'   // LogTable ColDef id. DIFF-007: 실측 후 확장
export interface AppliedLogQuery {
  from: string | null        // 'YYYY-MM-DD' 로컬 날짜 — API 직렬화는 mapper.serializeRange (DIFF-004 잔여)
  to: string | null
  keyword: string            // 확정(Enter/검색 버튼)된 검색어. '' = 미전달
  page: number               // 1-based (API 계약)
  size: number               // 10 고정 (Figma 페이징 세트 = API 기본)
  sort: { column: LogSortColumn; direction: SortDirection } | null   // null = API 기본 startedAt,desc
}
export function initialLogQuery(today: Date): AppliedLogQuery     // from=to=오늘(로컬), keyword '', page 1, size 10, sort null
export function withRange(q, from, to): AppliedLogQuery           // page → 1
export function withKeyword(q, keyword): AppliedLogQuery          // page → 1
export function withSort(q, sort): AppliedLogQuery                // page → 1
export function withPage(q, page): AppliedLogQuery
```

- 입력(draft)은 `LogToolbar` 로컬 state, 적용(applied)은 페이지 state. 새로고침 = `initialLogQuery(new Date())`로 교체 + 툴바 key 재마운트 + 선택 해제(FR-015·028).
- 무효 기간(`!isValidRange(from,to)`)도 applied에 저장되지만 query `enabled=false`(FR-011·026, DIFF-013).

## 2. DTO (`api/auditLogApi.ts`) — Swagger 그대로, optional 명시(DIFF-010)

> **023 호환 조정(2026-09-08)**: 공통 `apiClient.get<T>` 는 envelope 의 `data` 를 반환하고 `success === false`·비-2xx 는 `ApiError` 로 throw 한다(`specs/023-common-api-auth/contracts/api-client-contract.md`). 따라서 `fetchAuditLogs` 는 `PageResponse<...>` 를, `fetchAuditLog` 는 `AuditLogDetailResponse` 를 직접 반환하고 `ApiResponse<T>` 타입은 011 이 다시 선언하지 않는다(shared 에서 import). `mapListPage(page)`·`mapDetail(dto)` 는 `data` 를 입력으로 받는다.

```ts
export interface PageResponse<T> { items?: T[]; page?: number; size?: number; totalElements?: number; totalPages?: number }
export interface AuditLogListItemResponse {
  logId?: number; startedAt?: string; completedAt?: string | null; userName?: string
  screen?: string | null; action?: string; content?: string
  result?: string           // 문서 enum SUCCESS|FAILURE — 미지 값 대비 string으로 받고 mapper가 판정(DIFF-001)
  description?: string | null
}
export interface AuditLogDetailResponse extends AuditLogListItemResponse { userId?: string; clientIp?: string }
export interface AuditLogListParams { keyword?: string; from?: string; to?: string; page: number; size: number; sort?: string }
export function fetchAuditLogs(params: AuditLogListParams, signal?: AbortSignal): Promise<PageResponse<AuditLogListItemResponse>>
export function fetchAuditLog(logId: string, signal?: AbortSignal): Promise<AuditLogDetailResponse>
```

## 3. Mapper (`api/auditLogMapper.ts`) — 순수 함수, 위장 대신 throw

| 함수 | 출력 | 규칙 | DIFF |
|------|------|------|------|
| `toListParams(q)` | `AuditLogListParams` | keyword '' → 생략, from/to → `serializeRange`, sort → `toSortParam`. 클라이언트 후처리 없음 | 004·005·007 |
| `serializeRange(from,to)` | `{from?,to?}` | **실측 전 임시**: 'YYYY-MM-DD' 그대로. 실측 후 이 함수만 수정(양 끝 포함 보장 포함) | 004 |
| `toSortParam(sort)` | `'startedAt,desc'` 등 \| undefined | `SORT_FIELD_BY_COLUMN: Record<LogSortColumn,string> = { createdAt: 'startedAt' }` | 007 |
| `mapListPage(page)` | `LogListPage` | `items` 누락 → `MappingError`(envelope 검사는 023 apiClient 담당). item마다 `mapListItem` | 010·011 |
| `mapListItem(dto)` | `LogEntry` | `logId`·`startedAt`·`result` 누락 → `MappingError`. `userId: null`, `accessIp: null`(목록 미제공) | 002·009·010 |
| `mapDetail(dto)` | `LogEntry` | 위 + `userId`·`clientIp`(누락 시 null → "-") | 002 |
| `mapResult(raw)` | `LogResult` | `'SUCCESS'→'success'`, `'FAILURE'→'failure'`, 그 외 → `MappingError`(성공 취급 금지) | 001 |
| `mapLogId(n)` | `string` | `Number.isSafeInteger` 검사 후 `String(n)`; 실패 → `MappingError` | 009 |
| `parseApiDateTime(raw)` | `Date` | ISO 파싱, Invalid Date → `MappingError`. **오프셋 없는 문자열 해석은 실측 후 확정**(임시: `new Date(raw)`) | 003 |
| `formatDateTime(d)` | `'YYYY. MM. DD HH:mm:ss'` | 브라우저 로컬, 초 정밀도(밀리초 절삭) | 003 |
| `nullableText(v)` | `string \| null` | `undefined`/`null`/`''` → null (displayValue가 "-") | 010 |

`MappingError extends Error { field: string }` — 응답 필드명만 담고 **값(로그 본문)은 담지 않는다**.

## 4. Query hooks (`api/auditLogQueries.ts`)

```ts
export const auditLogKeys = {
  all: ['audit-logs'] as const,
  list: (q: AppliedLogQuery) => ['audit-logs', 'list', q] as const,   // 결과를 바꾸는 모든 조건 = q 전체
  detail: (logId: string) => ['audit-logs', 'detail', logId] as const,
}
export function useAuditLogList(q: AppliedLogQuery, enabled: boolean)
// queryFn: ({ signal }) => fetchAuditLogs(toListParams(q), signal).then(mapListPage)
export function useAuditLogDetail(logId: string | null)
// enabled: logId !== null && /^\d+$/.test(logId); queryFn: ({ signal }) => fetchAuditLog(logId, signal).then(mapDetail)
export type DetailErrorKind = 'not-found' | 'forbidden' | 'server'
export function classifyDetailError(e: unknown): DetailErrorKind
// ApiError 404 → not-found, 401|403 → forbidden, 그 외(네트워크·MappingError 포함) → server
```

- `placeholderData` 미사용(이전 페이지를 새 결과처럼 보이지 않게). `retry`: 404·401·403은 재시도 없음, 그 외 QueryClient 기본. `refetchInterval` 없음(polling 금지).
- 상세 캐시는 하단 패널과 상세 페이지가 동일 key로 공유한다.

## 5. 페이지·컴포넌트 배선

### C-1′ LogManagementPage

- state: `applied: AppliedLogQuery`(초기 `initialLogQuery(new Date())`), `rowSelection`(→ `selectedLogId`), `toolbarKey`.
- `rangeValid = isValidRange(applied.from, applied.to)`; `useAuditLogList(applied, rangeValid)`.
- LogTable props: `items = data?.items ?? []`, `totalCount = rangeValid ? data?.totalElements ?? 0 : 0`, `pagination = { pageIndex: applied.page - 1, pageSize: applied.size }`, `onPageChange → withPage`, `sorting ↔ applied.sort`, `onSortChange → withSort`, `isLoading = rangeValid && isPending`, `isError = !rangeValid || isError`, `errorMessage = !rangeValid ? Phase 1 기간 문구 : '로그 목록을 불러오지 못했습니다.'`, `emptyMessage = '검색 결과가 없습니다.'`(기본 기간이 항상 존재 → "데이터 없음" 분기 제거, FR-026).
- 행 선택 시 `<LogBottomPanel logId={selectedLogId} />`. 페이지 이동·필터 변경 시 선택 해제.

### C-1c′ LogBottomPanel

- props `{ logId: string; onClickDetail(logId: string) }`. 내부 `useAuditLogDetail(logId)`: pending → "상세 정보를 불러오는 중입니다." 텍스트, error → `classifyDetailError` 문구, success → `LogDetailTable entry`.
- 접속 IP·사용자 ID를 목록 값으로 대체하지 않는다(DIFF-002).

### C-2′ LogManagementDetailPage

- `logId` 비정수 → 요청 없이 Not Found 문구(DIFF-009). 그 외 `useAuditLogDetail`: pending → 로딩 문구(Not Found 아님), `not-found` → Phase 1 Not Found 문구, `forbidden` → "로그를 조회할 권한이 없습니다.", `server` → "로그를 불러오지 못했습니다.", success → 상세 카드(Phase 1 유지).

### 삭제

- `repository/logRepository.ts`, `repository/fixtureLogRepository.ts`, `mocks/logs.ts`, `model/logFilters.ts`의 `matchesLogFilter`·`EMPTY_LOG_FILTER`·`LogFilter`, `types/log.ts`의 `createdDate`·`inProgress`. fixture는 fallback으로도 남기지 않는다.
