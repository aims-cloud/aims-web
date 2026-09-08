# API Contract: 관측 로그 관리 (감사 로그) — API 연동 단계

**Feature**: 011-log-management | **조사일**: 2026-09-08 | **출처**: 연결된 Swagger MCP(`swagger`) + `GET /v3/api-docs` (AIMS Cloud Backend API v0.1.0, OpenAPI 3.1.0, server `http://101.79.72.52:8080`)

이 문서는 Swagger에 **기록된 내용만** 옮긴다. 미기재 항목은 "미기재"로 남기고 추측하지 않는다(constitution II). 인증정보·토큰은 기록하지 않는다.

## 0. 해당 화면의 API 식별

- 태그 `관측 > 로그 관리 (감사 로그)` 하위 endpoint는 **2개**뿐이다(전체 335 path 중).
- 동명 오인 주의 — 아래는 **이 화면과 무관**하며 사용하지 않는다.
  - 태그 `로그`: `/api/v1/monitoring/logs/system`(DB 시스템 로그), `/logs/search`·`/logs/sources`·`/logs/labels`·`/logs/health`(Loki 분산 로그).
  - `/api/v1/monitoring/resource-explorer/.../logs*`(서비스 로그, 008 자원 탐색기 영역).
  - `/api/v1/monitoring/events*`(이벤트), `/api/v1/scheduler/history*`(스케줄러 이력), `/api/v1/monitoring/alarms/history`(알람 이력, 010).
- 감사 로그 **생성·수정·삭제·Excel/내보내기 endpoint는 존재하지 않는다**(`excel|export|download|xlsx|csv` 검색 결과: `POST /monitoring/agents/prometheus-targets/export` 1건 — 무관).

## 1. 인증

- 문서 전역 security: `Bearer Token`(http bearer, JWT). 설명: "POST /api/v1/auth/login으로 발급받은 accessToken을 입력".
- `POST /api/v1/auth/login` body `LoginRequest { email: string(required), password: string(required) }` → `ApiResponseObject`. 토큰 응답 필드 구조는 `data: object`로만 기재(미상세).
- 관련 endpoint: `POST /api/v1/auth/refresh`(refreshToken), `POST /api/v1/auth/validate`(validateToken). 요청·응답 상세는 이 단계 범위 밖 — 인증 계층은 별도 결정 대상(api-ui-differences LOG-API-UI-DIFF-012).
- **실측(2026-09-08, 미인증 호출)**: 두 endpoint 모두 `HTTP 403`, 본문 길이 0(빈 body). 401이 아니라 403이며 JSON 오류 본문이 없다.
- 현재 프론트 코드에는 로그인·토큰 저장·Authorization 헤더 주입 로직이 **존재하지 않는다**(`src/shared/api` 없음, `QueryClient`만 `src/app/providers.tsx`에 배선). 관리자 자동 로그인은 추가하지 않는다(사용자 지시).

## 2. 목록 — `GET /api/v1/monitoring/portal-logs` (`getAuditLogs`)

Swagger description 원문: "생성/완료 일시, 사용자, 화면, 작업, 내용, 결과, 설명. 기간·키워드 필터와 컬럼 정렬, 페이징을 지원합니다. page 는 1부터, sort 는 '{필드},{asc|desc}' 형식, from/to 미지정 시 오늘 00시~현재입니다."

### Query Parameters (전부 optional)

| name | type | default | 제약 | 비고 |
|------|------|---------|------|------|
| `keyword` | string | — | — | 검색 대상 필드·대소문자 처리 **미기재** |
| `from` | string | — | — | 포맷(`date`/`date-time`) **미기재**. 미지정 시 서버 기본 "오늘 00시" |
| `to` | string | — | — | 포맷 미기재. 미지정 시 "현재" |
| `page` | integer(int32) | 1 | min 1 | **1-based** |
| `size` | integer(int32) | 10 | min 1, max 100 | |
| `sort` | string | `startedAt,desc` | `'{필드},{asc|desc}'` | 허용 필드 목록 **미기재**. 다중 정렬 지원 여부 미기재 |

requestBody: 없음.

### Response 200 — `ApiResponsePageResponseAuditLogListItemResponse`

```jsonc
{
  "success": boolean,
  "message": string,
  "data": {                      // PageResponseAuditLogListItemResponse
    "items": AuditLogListItemResponse[],
    "page": int32,
    "size": int32,
    "totalElements": int64,
    "totalPages": int32
  }
}
```

`AuditLogListItemResponse`

| field | type | enum | 비고 |
|-------|------|------|------|
| `logId` | integer(int64) | | 상세 path 파라미터로 사용 |
| `startedAt` | string(date-time) | | 화면 "생성 일시" |
| `completedAt` | string(date-time) | | 화면 "완료 일시" |
| `userName` | string | | 화면 "사용자". 목록에는 `userId`·`clientIp` **없음** |
| `screen` | string | | |
| `action` | string | | |
| `content` | string | | |
| `result` | string | `SUCCESS` \| `FAILURE` | **2종** (진행중 없음) |
| `description` | string | | |

- `required` 배열 **없음**, `nullable` 선언 **없음** → 모든 필드가 생략(undefined)/null일 수 있는지 스키마로 판정 불가. 화면은 undefined·null·''를 동일하게 "-"로 처리한다(FR-003 확장).

## 3. 상세 — `GET /api/v1/monitoring/portal-logs/{logId}` (`getAuditLog`)

Swagger description 원문: "하단 상세 패널과 로그 관리 상세 페이지 공용 — 화면/사용자(ID)/접속 IP/작업/내용/결과/생성·완료 일시/설명을 조회합니다."

### Path Parameter

| name | type | required |
|------|------|----------|
| `logId` | integer(int64) | yes |

### Response 200 — `ApiResponseAuditLogDetailResponse`

`data: AuditLogDetailResponse`

| field | type | enum | 비고 |
|-------|------|------|------|
| `logId` | integer(int64) | | |
| `screen` | string | | |
| `userName` | string | | |
| `userId` | string | | **상세 전용** |
| `clientIp` | string | | **상세 전용** — 화면 "접속 IP" |
| `action` | string | | |
| `content` | string | | |
| `result` | string | `SUCCESS` \| `FAILURE` | |
| `startedAt` | string(date-time) | | |
| `completedAt` | string(date-time) | | |
| `description` | string | | |

### 목록 vs 상세 필드 차이

- 상세에만 있음: `userId`, `clientIp`. 그 외 9필드는 동일 이름·타입.
- 화면의 하단 패널(9항목: 접속 IP·"이름 (id)" 사용자 표기 포함)은 **목록 응답만으로 채울 수 없다** → 행 선택 시 상세 API 호출이 필요(Swagger description도 하단 패널 공용으로 명시).

## 4. 오류 응답

- Swagger에는 **모든 endpoint에 200만 문서화**되어 있다(4xx/5xx 스키마 없음 — 전 문서 공통).
- 실측: 미인증 → `403`, 빈 body.
- 존재하지 않는 `logId`, 잘못된 `sort`/`from`/`to`, `size>100` 등의 응답 코드·본문은 **미확인**(인증 호출 미수행 — §6).
- 공통 envelope `{ success, data, message }`가 200 안에서 `success=false`를 쓸 수 있는지도 미기재.

## 5. 화면 ↔ API 필드 매핑 (mapper 대상)

| 화면(LogEntry) | 목록 API | 상세 API | 변환 |
|----------------|----------|----------|------|
| `id: string` | `logId` | `logId` | `String(logId)` (라우트 `:logId`는 문자열) — 요청 시 정수 변환 |
| `createdAtText` | `startedAt` | `startedAt` | date-time → `'YYYY. MM. DD HH:mm:ss'` (시간대 정책 clarify) |
| `createdDate` | (파생) | | 서버 기간 필터로 대체 — API 단계에서는 불필요(제거 검토) |
| `completedAtText` | `completedAt` | `completedAt` | 없음/null → null → "-" |
| `userDisplayName` | `userName` | `userName` | |
| `userId` | **없음** | `userId` | 상세에서만 채움 |
| `accessIp` | **없음** | `clientIp` | 상세에서만 채움 |
| `screen`/`action`/`content`/`description` | 동일 | 동일 | 없음/null/'' → "-" |
| `result: LogResult` | `SUCCESS\|FAILURE` | 동일 | `SUCCESS→success`, `FAILURE→failure`; **`inProgress` 대응값 없음** |

## 6. 조사 한계 (명시)

- 이 세션에는 Swagger 인증정보가 **제공되지 않아** 인증이 필요한 실제 호출(표본 응답, `from/to` 실제 포맷, `keyword` 검색 범위, `sort` 허용 필드, 404 형태)은 수행하지 못했다. 위 내용은 문서 스키마와 미인증 실측(403)까지다.
- 후속: 인증정보가 제공되면 `invoke-api-endpoint`로 표본 1건씩 확인해 §2·§3의 "미기재" 항목을 실측으로 갱신한다. 토큰은 env(`API_HEADERS`)로만 주입하고 문서·코드·커밋에 남기지 않는다.
