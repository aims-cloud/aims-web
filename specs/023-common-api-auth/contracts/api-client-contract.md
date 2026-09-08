# Contract: 공통 API Client (`src/shared/api`)

업무 feature가 소비하는 공개 인터페이스. shared/api는 `features/*`를 import하지 않는다. 인증 의존은 `configureApiClient`로 주입된다(app 계층).

## 1. 공개 API (`src/shared/api/index.ts`)

```ts
export const apiClient: {
  get<T>(path: string, options?: RequestOptions): Promise<T>
  post<T>(path: string, options?: RequestOptions): Promise<T>
  put<T>(path: string, options?: RequestOptions): Promise<T>
  patch<T>(path: string, options?: RequestOptions): Promise<T>
  delete<T>(path: string, options?: RequestOptions): Promise<T>
  /** envelope 전체가 필요할 때 (success/message 포함) */
  getRaw<T>(path: string, options?: RequestOptions): Promise<ApiResponse<T>>
}
export function configureApiClient(deps: {
  baseUrl: string                                   // import.meta.env.VITE_API_BASE_URL ?? ''
  getAccessToken: () => string | null
  getSessionId: () => number
  refreshAccessToken: () => Promise<string>         // single-flight는 제공자(auth) 책임. 실패 시 throw
  onAuthFailure: (err: ApiError) => void            // 갱신 불가·미인증 → auth가 logout + 로그인 이동
}): void
export { ApiError, StaleSessionError, isAbortError } from './ApiError'
export type { ApiResponse, RequestOptions, ResponseType, AuthMode } from './types'
```

`T`는 envelope의 `data` 타입이다(`get<PageResponse<X>>` → `data`만 반환). envelope 전체는 `getRaw`.

## 2. 동작 보증

| # | 보증 | 근거 |
|---|------|------|
| 1 | `auth:'bearer'`(기본)이고 토큰이 있으면 `Authorization: Bearer <token>` 자동 주입. UI·feature 코드는 헤더를 만들지 않음 | FR-016·019 |
| 2 | `params`의 `undefined` 생략, `URLSearchParams` 인코딩. `keyword`·`from`·`to` 미지정 시 파라미터 자체 미전송 | FR-015 |
| 3 | 비-2xx → `ApiError(status, message?, {code?, body?})` throw. 빈 body 403 포함(JSON 파싱 시도 안 함) | FR-017, R-7 |
| 4 | 2xx JSON `success === false` → `ApiError` throw(정상 데이터 취급 금지) | FR-017 |
| 5 | 네트워크 실패 → `ApiError(0)`. `AbortError`는 변환 없이 전달(취소 구분) | FR-017·018 |
| 6 | `signal` 전달 — TanStack Query `queryFn({ signal })`을 그대로 넘기면 키 변경·`cancelQueries` 시 fetch 중단 | FR-018 |
| 7 | 401(또는 토큰 없음 403)이고 `retryOnAuthFailure`(GET 기본 true)면 `refreshAccessToken()` 후 **1회** 재요청. 실패 시 `onAuthFailure(err)` 호출 후 원 오류 throw. `auth:'none'` 요청은 이 단계 미진입 | FR-021~024, R-9 |
| 8 | 토큰 보유 상태 403은 갱신·로그아웃 없이 그대로 throw(권한 오류는 화면이 표시) | FR-023 |
| 9 | 변경 요청(POST/PUT/PATCH/DELETE) 기본 `retryOnAuthFailure:false` | FR-024 |
| 10 | 응답 도착 시 `getSessionId()`가 요청 시점과 다르면 `StaleSessionError` throw(로그아웃 후 응답 폐기) | FR-012 |
| 11 | `responseType:'blob'`: 2xx는 Blob, 비-2xx는 `ApiError`(실패 응답을 파일로 만들지 않음). `'void'`: body 무시. 204/빈 body → `undefined` | R-7 |
| 12 | 토큰·헤더·body를 console에 출력하지 않음. `ApiError.message`는 서버 message만 | R-8 |
| 13 | base URL은 `VITE_API_BASE_URL`(기본 `''`, 동일 출처). 코드에 호스트 없음 | FR-014, R-11 |

## 3. 011 `contracts/shared-api-client-dependency.md` 대조

| 011 요구 | 충족 |
|----------|------|
| `get<T>(path, {params, signal})` | §1 `apiClient.get` (T = data) |
| `ApiError.status`(네트워크 0) | §2-3·5 |
| Bearer 자동 주입, 011은 토큰 미취급 | §2-1 |
| 401/403 → `ApiError` throw, 정책은 공통 계층 | §2-7·8 — 011은 `err.status`로 404/401·403/기타 분류(`classifyDetailError`) |
| 비-2xx throw(빈 body 403 포함) | §2-3 |
| envelope 파싱·`success=false` 정책 문서화 | §2-4 — `success=false`는 throw. 011 mapper의 `success!==true` 검사는 `getRaw` 사용 시에만 필요 |
| base URL env | §2-13 |
| `undefined` 파라미터 생략 | §2-2 |

011 계약의 `ApiClient.get<T>`가 "envelope 전체"를 T로 기대한 점만 차이 — 011 `auditLogApi.ts`는 `apiClient.get<PageResponse<...>>`(data 반환)로 맞추거나 `getRaw`를 쓴다(011 T029에서 한 파일만 조정 — 011 계약 문서에 예고된 바).

## 4. 금지

- feature 컴포넌트에서 `apiClient` 직접 import(feature `api/` 모듈 → TanStack Query 훅 경유).
- `configureApiClient`를 app 계층 외에서 호출.
- 인증 endpoint를 `auth:'bearer'`로 호출.
