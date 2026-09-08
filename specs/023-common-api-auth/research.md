# Research: 공통 API Client와 인증

조사일: 2026-09-08. 출처: Swagger MCP(`list-api-endpoints`·`get-api-endpoint-schema`)·`GET /v3/api-docs`(OpenAPI 3.1, AIMS Cloud Backend API v0.1.0)·미인증 curl 실측·프로젝트 코드·배포 구성·innogrid MCP·설치본 d.ts. **서비스 계정은 제공되지 않아 인증 호출은 미수행**.

## R-1. 로그인 응답 구조 (실측 완료 2026-09-08)

- **실측**: login data `{ accessToken, refreshToken }`(사용자 정보 없음). validate data `{ valid, userId:number, email, name, roles:string(콤마), organization }`. refresh data `{ accessToken }`. → `parseTokenData`·`parseValidateData` 로 확정, 로그인 직후 validate 1회로 사용자 정보 확보.

(아래는 실측 전 기록)

- 사실: `POST /api/v1/auth/login` → `ApiResponseObject { success, data: object, message }`. 보안 스킴 설명이 "발급받은 accessToken"을 언급하고, `/auth/refresh` 무효 응답 메시지가 "유효하지 않은 리프레시 토큰"이라 액세스·리프레시 2종 발급이 유력하나 **키 이름 미기재**.
- Decision: `authApi.login()`은 `data: unknown` 반환. `parseLoginData()` 한 함수가 필수 키를 검증해 `AuthSession`을 만든다. 키 이름은 실측 후 이 함수·contracts/auth-api-contract.md §2에만 기록.
- 실측 방법: 사용자가 대화로 계정을 제공 → `invoke-api-endpoint POST /api/v1/auth/login`(MCP env 없이 body만) → 응답 **키 이름과 타입만** 기록, 값은 기록·로그 금지.
- Alternatives: `accessToken`/`refreshToken` 가정 — constitution II 위반으로 기각.

## R-2. 보호 API 만료·미인증·권한 응답 (실측 완료 2026-09-08)

- **실측**: `/users` 에 토큰 없음·변조·형식 오류 모두 **403 빈 body**. 401 은 인증 endpoint 에서만 발생. 404 는 `{success:false,message}`. → status 로 만료/권한 구분 불가 확정. **적용**: `httpClient.request` 가 토큰 보유 403 에서 갱신 1회 → 재시도, 재시도 403 = 권한 부족(로그아웃 없음), 갱신 실패 또는 재시도 401 = 세션 종료. validate 별도 호출 대신 갱신 자체를 판정 수단으로 사용(요청 1건 절약).
- **추가 발견**: 유효 ADMIN 토큰으로 `/monitoring/portal-logs` 가 403(다른 endpoint 는 200). 백엔드 권한 설정 문제 — 011 실측을 막는다. 백엔드에 전달 필요.

(아래는 실측 전 기록)

- 사실: 미인증 `GET /monitoring/portal-logs` → **403, body 0바이트**(401 아님). 인증 endpoint 오류는 401 + `{success:false, message}`. 토큰 만료 시 코드·body는 미확인. Swagger는 전 endpoint 200만 문서화.
- Decision: 기본 분류표(plan §6) — 401 → expired, 403&토큰 없음 → 미인증, 403&토큰 보유 → forbidden. 만료가 403 빈 body로 확인되면 "403&토큰 보유 → `POST /auth/validate` 1회로 만료/권한 판정" 분기를 `classifyAuthFailure`에 추가한다(호출 1회 추가, 분기 위치 한 곳).
- 실측 방법: 만료 토큰(또는 변조 토큰)으로 보호 API 1회 호출 → status·body 형태 기록.

## R-3. 리프레시 토큰 발급 여부 (실측 완료 — 발급됨)

- **실측**: 로그인 응답에 `refreshToken` 포함. refresh 응답은 `accessToken` 만(리프레시 재발급 없음) → store 는 기존 refreshToken 유지. US5 자동 갱신(single-flight) 활성.

(아래는 실측 전 기록)

- 사실: `POST /auth/refresh` body `TokenRequest { token }`. 로그인 응답에 리프레시 토큰이 포함되는지 R-1에 종속.
- Decision: 포함 → US5 자동 갱신(single-flight) 구현. 미포함 → `refreshAccessToken`은 즉시 실패로 두고 만료 시 로그인 안내만(spec Assumptions). 코드 분기는 `authStore.refreshToken === null` 하나.

## R-4. 계층 분리와 순환 import 방지

- Decision: `shared/api/httpClient`는 `configureApiClient({ getAccessToken, refreshAccessToken, onAuthFailure, getSessionId })` 슬롯만 가진다. `app/apiClientSetup.ts`가 `features/auth`의 store·session 함수를 주입한다. `features/auth/api/authApi.ts`는 `apiClient`를 `auth:'none'`으로 호출한다.
- Rationale: shared에 도메인 코드 금지(constitution 기술 제약), 순환 금지(사용자 지시). 로그인·갱신·검증이 `auth:'none'`이라 인터셉터의 갱신·재시도 단계에 재진입하지 않는다.
- Alternatives: 이벤트 버스(`window.dispatchEvent`) — 타입 불명확·테스트 어려움으로 기각. React Context로 클라이언트 생성 — 훅 밖(queryFn) 사용 불편으로 기각.

## R-5. 인증 상태 단일 원본과 영속

- Decision: zustand store 1개 + 내장 `persist` 미들웨어(`createJSONStorage(() => sessionStorage)`), `partialize`로 `accessToken`·`refreshToken`·`user`만 영속. `status`·`sessionId`는 비영속(부트스트랩마다 `checking`, sessionId는 카운터).
- Rationale: 클라리파이 확정(sessionStorage). store가 원본, storage는 store의 저장소 — 두 곳에서 읽지 않는다. httpClient는 store를 모른 채 getter로 읽어 중복 보관 없음. zustand는 설치되어 있으나 미사용 상태 → 규칙 §6 "전역 클라이언트 상태 = Zustand"에 부합.
- 손상 값: persist `merge`에서 타입 검증 실패 시 세션 필드를 null로 초기화(요청 없이 미인증).
- Alternatives: TanStack Query에 세션을 쿼리로 보관 — 서버 상태가 아니며 로그아웃 clear와 충돌해 기각. React Context+useState — 훅 밖 접근 불가로 기각.

## R-6. innogrid-ui 컴포넌트 검증 (MCP props + 설치본 d.ts)

| 컴포넌트 | 용도 | 검증 |
|----------|------|------|
| `Input` | 이메일 | MCP: `type`, `errMessage`, `variant 'err'`, `autoComplete`, `id`, `disabled`, `size`. d.ts `type` union에 `'email'` 포함 |
| `Password` | 비밀번호 | MCP: `errMessage`, `autoComplete`(기본 `current-password`), `disabled`, `id`. d.ts 일치 |
| `Button` | 제출 | MCP/d.ts: `type:'submit'`, `isLoading`, `disabled`, `color 'primary'`, `size 'large'` |
| `Loading` | 인증 확인 중 | MCP: `size`, `color`; d.ts에 `label?: string` 추가 존재 |
| `Label` | 필드 라벨 | 설치본 `components/label` 존재 — 구현 시 props 확인 task(미검증 사용 금지) |

- 로그인 카드 컨테이너: innogrid에 카드/센터 레이아웃 컴포넌트 없음(`layout`은 MainContainer 계열 — GNB/LNB 셸). Tailwind flex 중앙 정렬로 직접 구성(constitution I 허용 범위: 구조 레이아웃). 보고 시 명시.
- 로그아웃: 기존 Header의 아이콘 버튼(`aria-label="로그아웃"`)에 onClick만 연결 — Header 재설계 없음(FR-013).

## R-7. fetch 응답 파싱 규칙

- Decision: `status 204` 또는 `content-length: 0` 또는 `text.length === 0` → `undefined`. `responseType:'blob'` → 2xx는 `Blob`, 비-2xx는 텍스트/JSON으로 읽어 `ApiError`(실패 응답을 파일로 다운로드하지 않음). `responseType:'json'`(기본) → `Content-Type`에 `json` 포함 시 파싱, 아니면 텍스트를 `body`로 보존하고 `data undefined`. `responseType:'void'` → body 무시.
- Rationale: 실측 403 빈 body에서 `res.json()`이 SyntaxError를 내는 것을 방지. 파일 응답과 JSON 구분(사용자 지시).
- Alternatives: axios 도입 — 신규 패키지 금지로 기각.

## R-8. 오류 모델

- Decision: `ApiError { status: number; message?: string; code?: string; body?: unknown }`. `message`는 envelope `message`, `code`는 envelope에 `code`/`errorCode`가 있으면 보존(현재 Swagger에는 `success·data·message`만 — code는 있으면 담고 없으면 undefined). `status 0` = 네트워크. `AbortError`(DOMException)는 변환 없이 전달해 취소 구분. `StaleSessionError`는 별도 클래스.
- 로그 금지: `ApiError.toString`은 status·message만. `body`·요청 헤더·토큰은 절대 console에 쓰지 않는다(개발 중에도).

## R-9. 갱신 single-flight와 재시도 한도

- Decision: `authSession.refreshAccessToken` 모듈 변수 `inFlight`. 요청별 재시도는 `httpClient` 내부 플래그로 최대 1회. 재시도 후에도 401 → `onAuthFailure()`(logout + 로그인 이동). 변경 요청(POST/PUT/PATCH/DELETE)은 `retryOnAuthFailure` 기본 false(FR-024) — 서버가 인증 실패 시 미처리임이 확인되기 전까지.
- 갱신 중 로그아웃: `sessionId` 비교로 결과 폐기.

## R-10. 라우터 통합

- Decision: `createBrowserRouter([{ path:'/login', element:<LoginPage/> }, { path:'/', element:<RequireAuth><AppLayout/></RequireAuth>, children:[기존] }])`. `returnTo`는 query string, `isInternalPath`로 검증(FR-005). 이미 인증된 사용자가 `/login` 접근 → `/`.
- Rationale: 기존 children·handle·menuTree 파생 무수정(constitution V).
- Alternatives: 각 페이지에 가드 — 중복. loader 기반 가드 — 상태 확인 중 UI(Loading) 표현이 element 방식이 단순.

## R-11. CORS·프록시·환경변수

- 사실: preflight 403(백엔드 CORS 미허용). `vite.config.ts` proxy 없음, `deploy/nginx.conf` `/api` 없음, `.env`는 레지스트리 토큰만(gitignore).
- Decision(클라리파이 확정): 동일 출처 `/api`. Vite `server.proxy['/api'] = { target: env.VITE_DEV_PROXY_TARGET, changeOrigin: true }`(`loadEnv`). nginx `location /api/ { proxy_pass ...; }`. `VITE_API_BASE_URL` 기본 `''`. `.env.example`에 두 변수와 "비밀값 금지" 주석. `VITE_*`는 번들에 노출되므로 비밀번호·키를 넣지 않는다.

## R-12. 011 연결 준비

- `contracts/api-client-contract.md`가 011 `contracts/shared-api-client-dependency.md` §1·§2의 6항목(Bearer 주입, 401/403 throw, 비-2xx throw, envelope 파싱·success=false 정책, base URL env, undefined 파라미터 생략)을 1:1로 충족함을 표로 대조. `usage-guide.md`에 로그 관리 `fetchAuditLogs`·`useAuditLogList`·`classifyDetailError` 예시를 기술한다(구현은 011 Phase 2에서).
