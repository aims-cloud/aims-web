# Data Model: 공통 API Client와 인증

정의 위치: `src/shared/api/types.ts`·`ApiError.ts`(오류·envelope), `src/features/auth/model/authStore.ts`(인증 상태). 비밀번호는 어떤 모델에도 존재하지 않는다.

## 1. 인증 상태 (`features/auth/model/authStore.ts`) — 단일 원본

```ts
export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated' | 'check-failed'

/** 로그인 응답에서 표시용으로 보관하는 최소 정보 — 실제 키는 실측(R-1) 후 확정 */
export interface AuthUser {
  id: string | null
  email: string | null
  name: string | null
  roles: string[]          // 표시·진단용. 클라이언트 권한 제어에 사용하지 않는다(Out of Scope)
}

export interface AuthSession {
  accessToken: string
  refreshToken: string | null    // 발급되지 않으면 null → 자동 갱신 비활성(R-3)
  user: AuthUser | null
}

interface AuthState {
  status: AuthStatus             // 비영속. 부트스트랩마다 'checking'
  sessionId: number              // 비영속. 로그인·로그아웃마다 +1 — 이전 세션 응답 폐기 키
  accessToken: string | null     // 영속(sessionStorage)
  refreshToken: string | null    // 영속
  user: AuthUser | null          // 영속
  setSession(s: AuthSession): void          // status='authenticated', sessionId+1
  setAccessToken(t: string): void           // 갱신 성공 시
  setStatus(s: Exclude<AuthStatus,'authenticated'>): void
  clearSession(): void                      // 토큰·user null, status='unauthenticated', sessionId+1, storage 제거
}
```

- persist: `name 'aims-auth'`, storage `sessionStorage`, `partialize → { accessToken, refreshToken, user }`. `merge`에서 타입 검증 실패 시 세 필드 null(손상 값 처리, Edge Case).
- 불변식: `status === 'authenticated'` ⇒ `accessToken !== null`. `status === 'unauthenticated'` ⇒ 토큰 둘 다 null.

### 상태 전이

| 현재 | 이벤트 | 다음 | 부수 효과 |
|------|--------|------|-----------|
| (부트스트랩) | 토큰 없음 | unauthenticated | — |
| checking | validate 200 success | authenticated | — |
| checking | validate 401 & refreshToken 있음 & refresh 성공 | authenticated | accessToken 갱신 |
| checking | validate 401 & (refreshToken 없음 \| refresh 실패) | unauthenticated | clearSession |
| checking | status 0 / 5xx | check-failed | 재시도 버튼 → checking |
| unauthenticated | 로그인 성공 | authenticated | setSession(sessionId+1), returnTo 이동 |
| authenticated | 보호 API expired & refresh 실패 | unauthenticated | logout 순서(§3) → /login?returnTo |
| authenticated | 로그아웃 클릭 | unauthenticated | logout 순서(§3) |
| any | 403 & 토큰 보유 | (변화 없음) | 호출 화면이 권한 오류 표시 |

## 2. API 공통 모델 (`shared/api`)

```ts
/** 백엔드 공통 envelope (Swagger ApiResponse*) */
export interface ApiResponse<T> { success?: boolean; data?: T; message?: string; code?: string }

export type ResponseType = 'json' | 'blob' | 'void'
export type AuthMode = 'bearer' | 'none'

export interface RequestOptions {
  params?: Record<string, string | number | boolean | undefined>   // undefined 생략
  body?: unknown                 // JSON 직렬화. FormData면 그대로
  signal?: AbortSignal
  auth?: AuthMode                // 기본 'bearer'. 인증 endpoint는 'none'(재시도 루프 진입 금지)
  responseType?: ResponseType    // 기본 'json'
  retryOnAuthFailure?: boolean   // 기본: GET만 true (FR-024)
}

export class ApiError extends Error {
  readonly status: number        // HTTP status. 네트워크 실패 0
  readonly code?: string         // envelope code(있을 때)
  readonly body?: unknown        // 원 응답(JSON 또는 텍스트). 로그 출력 금지
  constructor(status: number, message?: string, options?: { code?: string; body?: unknown })
}
export class StaleSessionError extends Error {}     // 로그아웃 후 도착한 응답 — 캐시·화면 반영 금지
export function isAbortError(e: unknown): boolean    // DOMException 'AbortError' — 취소 구분
```

### 응답 → 결과 매핑

| 응답 | 결과 |
|------|------|
| 2xx, 204 / Content-Length 0 / 빈 텍스트 | `undefined` |
| 2xx JSON, `success !== false` | `data`(envelope 전체는 `getRaw`로만) |
| 2xx JSON, `success === false` | throw `ApiError(status, message, {code, body})` |
| 2xx non-JSON (`json` 모드) | `undefined` + `body` 텍스트 보존(throw 없음) |
| 2xx (`blob` 모드) | `Blob` |
| 비-2xx (`blob` 모드 포함) | throw `ApiError(status, message?, {body})` — 파일로 취급 금지 |
| fetch reject (네트워크) | throw `ApiError(0, '네트워크 오류')` |
| abort | rethrow DOMException(AbortError) |
| 응답 도착 시 sessionId 불일치 | throw `StaleSessionError` |

## 3. 인증 실패 분류 (`features/auth/model/authErrors.ts`)

```ts
export type AuthFailureKind = 'expired' | 'forbidden' | 'network' | 'server' | 'not-auth'
export function classifyAuthFailure(err: unknown, hadToken: boolean): AuthFailureKind
// ApiError 401 → 'expired'
// ApiError 403 & !hadToken → 'expired'(미인증 — 로그인 이동)
// ApiError 403 & hadToken → 'forbidden'(로그아웃 금지)   ※ 실측: 만료도 403 — httpClient 가 갱신+재시도로 먼저 판정하므로 여기 도달한 403 은 권한 부족
// ApiError 0 → 'network'
// 그 외 ApiError → 'server'
// ApiError 아님 → 'not-auth'(인증 무관 오류)
```

## 4. 로그아웃 절차 (`authSession.logout(queryClient)`)

1. `store.clearSession()` — sessionId+1(이후 도착 응답은 StaleSessionError), 토큰·user null, status unauthenticated, sessionStorage 항목 제거
2. `await queryClient.cancelQueries()` — 진행 중 쿼리 abort(signal 전달된 fetch 중단)
3. `queryClient.clear()` — 이전 사용자 캐시 제거
4. 호출자 `navigate('/login', { replace: true })` (만료 유도 시에는 `?returnTo=` 포함)

## 5. 로그인 폼 모델 (지역 상태)

```ts
interface LoginFormState { email: string; password: string }   // password는 컴포넌트 useState에만 존재, 제출 후 비움
// 검증: 둘 다 trim() !== '' 이어야 제출(FR-002). 형식 검증은 서버 message에 위임(추측 금지)
```

## 6. 복귀 경로

```ts
export function isInternalPath(p: string | null): p is string
// p !== null && p.startsWith('/') && !p.startsWith('//') && !p.startsWith('/login')
export function resolveReturnTo(search: string): string   // isInternalPath(returnTo) ? returnTo : '/'
```
