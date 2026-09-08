# Contract: 011이 공통 API Client에 요구하는 계약 (의존 명세)

**Feature**: 011-log-management Phase 2 | **상태**: 의존 대상 **미구현**(2026-09-08 — `src/shared/api` 부재. LOG-API-UI-DIFF-012 확정: 별도 공통 인증 feature 선행)

이 문서는 011이 **소비**할 인터페이스를 적는다. 011은 이 계약을 구현하지 않는다. 선행 feature가 다른 형태로 구현하면 `features/log-management/api/auditLogApi.ts` 한 파일만 그 형태에 맞춘다.

## 1. 최소 인터페이스

```ts
// 예상 위치: src/shared/api/apiClient.ts (선행 feature가 확정)
export interface ApiRequestOptions {
  params?: Record<string, string | number | undefined>   // undefined는 생략
  signal?: AbortSignal                                    // TanStack Query queryFn의 signal 전달
}
export interface ApiClient {
  get<T>(path: string, options?: ApiRequestOptions): Promise<T>   // T = 응답 envelope 전체
}
export class ApiError extends Error {
  status: number            // HTTP status. 네트워크 실패는 0
  code?: string
  body?: unknown
}
```

## 2. 011이 의존하는 동작

| 요구 | 이유 |
|------|------|
| `Authorization: Bearer <accessToken>` 자동 주입 | 감사 로그 API 전역 security. 011은 토큰을 읽지도 저장하지도 않는다(FR-036) |
| 401/403 → `ApiError(status)` throw. 로그인 유도 등 정책은 공통 계층 담당 | 011은 status만 보고 "권한 오류" 문구 표시(FR-035) |
| 비-2xx → `ApiError(status)` throw (빈 body 403 포함) | 실측: 미인증 403은 body 길이 0 — JSON 파싱 실패를 성공으로 오인하지 않아야 함 |
| 2xx는 envelope `{ success, data, message }`를 파싱해 반환. `success=false` 처리 정책(throw 여부)을 문서화 | 011은 `success !== true`이면 mapper에서 오류로 승격(위장 금지) |
| base URL 환경 변수 관리 | `.env`(gitignore) — 011 코드에 호스트 하드코딩 금지 |
| `params`의 `undefined` 생략, 값 인코딩 | `keyword`·`from`·`to` 미지정 시 파라미터 자체를 보내지 않음(서버 기본 동작 유지) |

## 3. 011 측 사용 형태 (예시)

```ts
// features/log-management/api/auditLogApi.ts
fetchAuditLogs(params, signal) => apiClient.get<ApiResponse<PageResponse<AuditLogListItemResponse>>>(
  '/api/v1/monitoring/portal-logs', { params, signal })
fetchAuditLog(logId, signal)   => apiClient.get<ApiResponse<AuditLogDetailResponse>>(
  `/api/v1/monitoring/portal-logs/${logId}`, { signal })
```

## 4. 금지

- 011 내부에 fetch 래퍼·토큰 저장·자동 로그인·dev 토큰 주입 경로를 만들지 않는다(Clarifications 2026-09-08 Q1).
- 인증정보·토큰·쿠키를 코드·명세·로그·커밋에 남기지 않는다.
