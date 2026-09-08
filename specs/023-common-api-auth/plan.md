# Implementation Plan: 공통 API Client와 인증

**Branch**: `023-common-api-auth` | **Date**: 2026-09-08 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/023-common-api-auth/spec.md`

## Summary

`src/shared/api`에 전송·파싱·오류·취소만 담당하는 HTTP 클라이언트를 두고, `src/features/auth`가 로그인·복원·갱신·로그아웃 정책과 인증 상태(zustand 단일 원본, sessionStorage 영속)를 담당한다. 보호 라우트는 인증 확인 상태에 따라 접근을 제어하고, `/login`은 `AppLayout` 바깥의 최소 폼이다. shared → auth 방향 import는 없으며, auth가 앱 부트스트랩에서 클라이언트에 토큰 getter·갱신 함수·인증 실패 콜백을 주입한다. 로그인·갱신·검증 호출은 `auth: 'none'` 옵션으로 Bearer 주입과 재시도 루프를 우회한다. 011 등 업무 feature는 `apiClient` + TanStack Query 훅만 사용한다.

## Technical Context

**Language/Version**: TypeScript 5.x + React 19

**Primary Dependencies**: 설치본만 사용 — `@tanstack/react-query ^5.102`(QueryClient 기배선), `zustand ^5.0`(설치됨·미사용, `persist` 미들웨어 내장), `react-router-dom ^7.18`, `@innogrid/ui 0.0.54`(Input·Password·Button·Loading — MCP·설치본 d.ts 검증, research R-6), 브라우저 `fetch`/`AbortController`. **HTTP 라이브러리·상태 라이브러리 추가 없음**.

**Storage**: 인증 세션은 zustand store가 단일 원본, sessionStorage는 그 store의 영속 계층(persist)일 뿐 별도 원본이 아니다(FR-010, 중복 보관 금지). 비밀번호는 어디에도 보관하지 않는다.

**Testing**: `npm run lint`, `npm run build`, quickstart.md 브라우저 절차. 실측 3건(로그인 응답 구조·만료 응답 코드·리프레시 발급 여부)은 실제 계정으로 1회 수행 후 문서 갱신.

**Target Platform**: 데스크톱 웹 SPA. 개발 Vite dev server(proxy) / 운영 nginx(`/api` 리버스 프록시 — 확정 FR-014).

**Project Type**: React SPA — `shared/api` 신설, `features/auth` 신설, `pages/LoginPage` 신설, `app/router.tsx`·`app/providers.tsx`·`vite.config.ts`·`deploy/nginx.conf` 수정.

**Constraints**: shared/api ↔ features/auth 순환 import 금지. 인증 endpoint는 재시도 로직 재진입 금지. 204·빈 body는 JSON 파싱 금지. Blob 응답은 명시 옵션으로만. 오류 모델에 HTTP status·서버 message·body 보존. 토큰·비밀번호·응답 본문 console 출력 금지. `VITE_*` 환경변수에 비밀값 금지. 갱신은 single-flight. 보호 라우트는 UX 제어이며 서버 권한 검증을 대체하지 않는다.

**Scale/Scope**: 신규 파일 약 14, 수정 5. 라우트 1 추가(`/login`). 후속 feature 사용 지침 1편(contracts/usage-guide.md).

**실측 대기(NEEDS MEASUREMENT — 사용자 결정 아님, 계정 제공 시 tasks 초반 수행)**: ① 로그인 응답 `data` 필드(액세스·리프레시 토큰 키, 사용자 정보 포함 여부) ② 보호 API 토큰 만료 응답 코드(401/403)와 body ③ 리프레시 토큰 발급 여부. research R-1~R-3에 임시 처리와 확정 방법을 기록했다.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 원칙 | 판정 | 근거 |
|------|------|------|
| I. Design System First | PASS | 로그인 폼 = `Input`(type email, errMessage)·`Password`(errMessage, autoComplete current-password)·`Button`(type submit, isLoading, disabled)·`Loading`(인증 확인 중). 4종 모두 innogrid MCP props + 설치본 d.ts로 검증(R-6). 로그인 카드 컨테이너·중앙 정렬은 레이아웃 Tailwind. 대응 컴포넌트 부재 항목: 페이지 전체 레이아웃 셸(MainContainer는 GNB/LNB 셸이라 로그인에 부적합 — 직접 flex 컨테이너, 보고 시 명시) |
| II. Spec-Driven | PASS | 인증 endpoint 5종·오류 형태·CORS·배포 구성을 Swagger·실측으로 확인(spec 조사 결과). 미확인 3건은 추측 대신 실측 task + 임시 처리 격리(R-1~R-3) |
| III. Reuse Before Creation | PASS | zustand·TanStack Query·fetch 기존 의존성만. Header 로그아웃 아이콘 재사용(동작만 연결). 신규 패키지 0 |
| IV. Type Safety | PASS | `ApiError`·`AuthSession`·`AuthStatus` 명시 타입. 로그인 응답은 `unknown`으로 받아 파서가 검증(구조 미확정). 빈 catch 없음, 실패는 상태로 노출 |
| V. Minimal Change Scope | PASS | 기존 페이지·feature 무수정. router는 `/login` 추가 + `AppLayout` 래핑 1곳. Header는 로그아웃 버튼 onClick만. 011 업무 API 구현은 하지 않음 |

**Post-design re-check (Phase 1 후)**: 위 판정 유지. Complexity Tracking에 예외 2건(부트스트랩 주입, 세션 식별자) 사유 기록.

## Project Structure

### Documentation (this feature)

```text
specs/023-common-api-auth/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── auth-api-contract.md        # 실제 인증 API 5종 (Swagger·실측)
│   ├── api-client-contract.md      # shared apiClient 사용 계약 (011 shared-api-client-dependency.md 충족)
│   └── usage-guide.md              # 후속 feature 사용 지침 + 011 로그 관리 예시
└── tasks.md                        # /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── shared/api/                          # [계층 1] 전송·파싱·오류·취소 — features import 금지
│   ├── ApiError.ts                      # ApiError(status, message?, code?, body?) · isAbortError · StaleSessionError
│   ├── types.ts                         # ApiResponse<T> envelope, RequestOptions, ResponseType
│   ├── parseResponse.ts                 # 204/Content-Length 0/빈 body → undefined, JSON, Blob 분기
│   ├── httpClient.ts                    # fetch 래퍼 + 인터셉터 훅(getAccessToken·refresh·onAuthFailure·getSessionId) 주입 슬롯
│   └── index.ts                         # apiClient(get/post/put/patch/delete), configureApiClient, 타입 re-export
├── features/auth/                       # [계층 2] 인증 정책 — shared/api import, 역방향 없음
│   ├── api/authApi.ts                   # login/refresh/validate 호출 (auth:'none') + 응답 파서(구조 실측 후 확정)
│   ├── model/authStore.ts               # zustand + persist(sessionStorage): status·accessToken·refreshToken·sessionId·user
│   ├── model/authSession.ts             # restoreSession · refreshAccessToken(single-flight) · logout(순서 정의) · isInternalPath
│   ├── model/authErrors.ts              # classifyAuthFailure(ApiError, hadToken) → 'expired' | 'forbidden' | 'network' | 'server'
│   ├── hooks/useAuth.ts                 # store 셀렉터 훅(status, user, isAuthenticated)
│   ├── hooks/useLogin.ts                # useMutation(login) → store.setSession → navigate(returnTo)
│   ├── hooks/useLogout.ts               # authSession.logout(queryClient) → navigate('/login')
│   └── components/
│       ├── LoginForm.tsx                # Input·Password·Button, 필수 검증, 서버 message 표시
│       ├── RequireAuth.tsx              # checking→Loading / unauthenticated→Navigate(/login?returnTo) / check-failed→재시도 / authenticated→children
│       └── AuthBootstrap.tsx            # 마운트 시 restoreSession 1회
├── pages/LoginPage.tsx                  # AppLayout 밖 중앙 카드, 이미 인증이면 '/'로 이동
├── app/
│   ├── providers.tsx                    # 수정: queryClient export + AuthBootstrap 배선
│   ├── apiClientSetup.ts                # 신규: configureApiClient({ getAccessToken, refreshAccessToken, onAuthFailure, getSessionId }) — app 계층이 두 계층을 연결(순환 방지)
│   └── router.tsx                       # 수정: /login 라우트(AppLayout 밖) + AppLayout element를 <RequireAuth>로 래핑
├── shared/components/layout/Header.tsx  # 수정: 로그아웃 아이콘 onClick → useLogout
vite.config.ts                           # 수정: server.proxy['/api'] → env VITE_DEV_PROXY_TARGET (개발 전용, 비밀값 없음)
deploy/nginx.conf                        # 수정: location /api/ { proxy_pass <backend>; } (README에 변수 안내)
.env.example                             # 신규: VITE_API_BASE_URL(기본 '' — 동일 출처), VITE_DEV_PROXY_TARGET 예시. 비밀값 금지 주석
```

**Structure Decision**: 기능 중심 구조 유지. HTTP 공통은 `shared/api`(도메인 무관), 인증 정책은 `features/auth`(도메인). 두 계층의 연결은 `app/apiClientSetup.ts`가 담당해 shared가 features를 모르게 한다(R-4). 업무 feature는 `features/<x>/api/*.ts`에서 `apiClient`만 import하고 TanStack Query 훅으로 감싼다(011 Phase 2 plan과 정합).

## 핵심 설계 (상세: research.md, contracts/)

### 1. 계층·의존 방향

```
pages → features/auth(hooks·components) → shared/api
app/apiClientSetup → features/auth(store·session) + shared/api(configureApiClient)
features/<업무>/api → shared/api  (auth 직접 import 금지 — 상태는 useAuth 훅으로만)
```

### 2. 요청 파이프라인 (`httpClient`)

1. `RequestOptions { method, params, body, signal, auth: 'bearer' | 'none', responseType: 'json' | 'blob' | 'void', retryOnAuthFailure }`. 기본 `auth:'bearer'`, `responseType:'json'`, `retryOnAuthFailure = method === 'GET'`(FR-024 — 변경 요청 기본 재시도 없음).
2. 요청 시작 시 `sessionId = getSessionId()` 캡처. `auth:'bearer'`이고 토큰이 있으면 `Authorization` 헤더. `params`는 `undefined` 생략 후 `URLSearchParams`.
3. 응답 도착 후 `sessionId !== getSessionId()`이면 `StaleSessionError` throw(로그아웃 후 응답 폐기, FR-012). TanStack Query에서는 `queryClient.clear()`·`cancelQueries` 이후라 캐시에 쓰이지 않지만, 훅 밖 호출까지 보장하기 위한 2차 방어.
4. `parseResponse`: 204 또는 `Content-Length: 0` 또는 빈 텍스트 → `undefined`; `responseType:'blob'` → `Blob`(오류 status면 JSON/텍스트로 읽어 `ApiError`); 그 외 JSON. Content-Type이 JSON이 아닌 2xx 텍스트는 `body`에 텍스트로 보존하고 `data`는 `undefined`.
5. 비-2xx → `ApiError(status, message?, code?, body?)`. 2xx JSON envelope에 `success === false` → `ApiError(status, message)`로 승격(FR-017). 네트워크 실패 → `ApiError(0)`. `AbortError`는 그대로 전달(취소 구분).
6. **인증 실패 처리**: `auth:'bearer'` 요청이 `classifyAuthFailure`상 `expired`이고 `retryOnAuthFailure`이며 아직 재시도 전이면 `refreshAccessToken()`(single-flight) 후 새 토큰으로 **1회** 재요청. 갱신 실패 → `onAuthFailure()` 호출 후 원 `ApiError` throw. `auth:'none'` 요청(login/refresh/validate)은 이 단계에 진입하지 않는다.

### 3. 인증 상태 단일 원본 (`authStore`)

- zustand store 1개: `{ status, accessToken, refreshToken, sessionId, user }`. `persist(name:'aims-auth', storage: sessionStorage, partialize: accessToken·refreshToken·user만)`. `status`는 영속하지 않고 부트스트랩이 `checking`으로 시작(R-5).
- httpClient는 store를 import하지 않고 부트스트랩이 주입한 getter로 읽는다. React 컴포넌트는 `useAuth()` 셀렉터만 사용.

### 4. 복원·갱신·로그아웃 (`authSession`)

- `restoreSession()`: 토큰 없음 → `unauthenticated`. 있음 → `POST /auth/validate {token}` (auth:'none'). 200 success → `authenticated`. 401 → 리프레시 있으면 `refreshAccessToken()` 1회 → 성공 `authenticated` / 실패 정리 후 `unauthenticated`. 네트워크(0)·5xx → `check-failed`(재시도 버튼).
- `refreshAccessToken()`: 모듈 스코프 `inFlight: Promise<string> | null`. 있으면 반환(single-flight). `POST /auth/refresh {token: refreshToken}` (auth:'none'). 성공 시 store 갱신, 실패 시 throw. 완료 후 `inFlight = null`. 로그아웃으로 `sessionId`가 바뀌었으면 결과 폐기.
- `logout(queryClient)` 순서(FR-011·012): ① `store.clearSession()` — sessionId 증가, 토큰·user 제거, status `unauthenticated`, persist 스토리지 삭제 ② `await queryClient.cancelQueries()` ③ `queryClient.clear()` ④ 호출자가 `navigate('/login')`. 서버 호출 없음(endpoint 부재).
- `isInternalPath(p)`: `/^\/(?!\/)/.test(p) && !p.startsWith('/login')`.

### 5. 보호 라우트 (`RequireAuth`)

- `status` 분기: `checking` → `<Loading>` 전면 / `unauthenticated` → `<Navigate to={'/login?returnTo=' + encode(pathname+search)} replace/>` / `check-failed` → 안내 + "다시 시도" 버튼(restoreSession) / `authenticated` → children.
- router: `{ path:'/login', element:<LoginPage/> }`와 `{ path:'/', element:<RequireAuth><AppLayout/></RequireAuth>, children:[...] }`. 기존 children 무수정. 클라이언트 제어는 UX용이며 서버 403은 각 화면이 표시한다(FR-023).

### 6. 오류 분류 (`classifyAuthFailure(err, hadToken)`)

| 조건 | 분류 | 클라이언트 동작 |
|------|------|-----------------|
| status 401 | `expired` | 갱신 시도(리프레시 있을 때) → 실패 시 onAuthFailure |
| status 403 & `!hadToken` | `expired`(미인증) | onAuthFailure(로그인 이동) |
| status 403 & `hadToken` | `forbidden` | 로그아웃 없음, 화면이 권한 오류 표시 |
| status 0 | `network` | 화면 오류 / 복원 시 check-failed |
| 그 외 | `server` | 화면 오류 |

**실측 결과(2026-09-08)**: 보호 API 는 만료·변조·권한 부족을 모두 403 빈 body 로 응답한다. 구현은 위 표 대신 **"401 또는 403 → (토큰 보유·GET) 갱신 1회 후 재시도 → 재시도 403 = forbidden(로그아웃 없음), 갱신 실패·재시도 401 = onAuthFailure"** 로 확정했다(R-2). 토큰 없음 403 은 즉시 onAuthFailure.

### 7. 로그인 응답 파서 (구조 미확정)

- `authApi.login()`은 `ApiResponse<unknown>`을 받고 `parseLoginData(data: unknown): AuthSession`이 필수 키 존재를 검증한다. 키 이름은 실측 후 이 함수 한 곳에만 기록(R-1). 검증 실패 → `ApiError(200, '로그인 응답 형식을 확인할 수 없습니다')` → 성공 이동 없음(Edge Case).

### 8. 환경변수·프록시

- `VITE_API_BASE_URL` 기본 `''`(동일 출처, Swagger path가 `/api/v1/...`로 시작). `VITE_DEV_PROXY_TARGET`는 vite.config 전용. 둘 다 비밀값 아님, `.env.example`에 명시. 운영 nginx `location /api/ { proxy_pass http://<backend-host>:8080; proxy_set_header Host $host; }` — 호스트는 배포 시 치환(README 갱신).

## Complexity Tracking

| 항목 | 필요 이유 | 기각한 단순 대안 |
|------|-----------|------------------|
| `configureApiClient` 주입 슬롯(app 계층 연결) | shared/api가 features/auth를 import하면 순환·도메인 침투 | shared가 store를 직접 import — 순환 및 shared 규칙(도메인 코드 금지) 위반 |
| `sessionId` + `StaleSessionError` | 로그아웃 후 도착한 이전 사용자 응답 폐기(FR-012)를 훅 밖 호출까지 보장 | `queryClient.clear()`만 — 훅 밖 fetch 결과와 취소 경쟁을 막지 못함 |
| `parseLoginData` 지연 확정 | 응답 구조 미기재 — 추측 금지 | 필드명 가정 후 구현 — constitution II 위반 |
