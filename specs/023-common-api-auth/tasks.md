# Tasks: 공통 API Client와 인증

**Input**: Design documents from `/specs/023-common-api-auth/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/(auth-api-contract·api-client-contract·usage-guide), quickstart.md

**Tests**: 명세에 자동 테스트 요청 없음 — quickstart.md 브라우저 절차 + lint/build 게이트. **실제 관리자 계정·토큰을 fixture·코드·문서에 넣지 않는다.** 검증은 브라우저에 직접 입력하고, 실측은 응답 키 이름·status만 기록한다.

**Organization**: 사용자 지정 의존 순서(1~10)를 Phase 1~10으로 배치하고 각 task에 관련 User Story(US1 로그인 · US2 복원/보호 라우트 · US3 로그아웃 · US4 공통 Client · US5 만료 처리)를 표기한다. 실측 대기 항목(로그인 응답 키·만료 응답 코드·리프레시 발급)이 확정되지 않은 task는 완료 처리하지 않는다.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: 실제 인증 계약과 설정 확정 (순서 1)

- [X] T001 실측 — 사용자가 대화로 제공한 계정으로 `POST /api/v1/auth/login` 1회 호출(Swagger MCP `invoke-api-endpoint`, body만). 응답 `data`의 **키 이름·타입**만 `specs/023-common-api-auth/contracts/auth-api-contract.md` §2 표에 기록. 값·계정은 어디에도 기록하지 않음. 리프레시 토큰 유무를 research R-3에 확정. **계정 미제공 시 미체크**
- [X] T002 실측(결과: 보호 API 는 만료·변조·권한 모두 403 빈 body → httpClient 갱신+재시도 판정으로 반영) — 변조 토큰(임의 문자열)으로 `GET /api/v1/monitoring/portal-logs` 1회 호출해 status·body 형태를 `contracts/auth-api-contract.md` §3에 기록. 만료가 403 빈 body이면 research R-2의 validate 판정 분기를 plan §6·data-model §3에 반영 (depends on T001 — 유효 토큰 대비 확인)
- [X] T003 [P] 환경변수 설계 확정 — `.env.example` 신규(`VITE_API_BASE_URL=`(비움=동일 출처), `VITE_DEV_PROXY_TARGET=http://<backend-host>:8080`, "VITE_* 는 번들에 노출 — 비밀값 금지" 주석). `.gitignore`에 `.env.*`가 이미 있고 `!.env.example`이 허용됨 확인
- [X] T004 [P] Vite dev proxy — `vite.config.ts`에 `loadEnv`로 `VITE_DEV_PROXY_TARGET` 읽어 `server.proxy['/api'] = { target, changeOrigin: true }` 추가. 값 없으면 proxy 미설정(오류 대신 콘솔 경고 1회, 토큰·비밀 무관)
- [X] T005 [P] 운영 nginx 프록시 — `deploy/nginx.conf`에 `location /api/ { proxy_pass http://<BACKEND_HOST>:8080; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; }` 추가(placeholder는 배포 시 치환). `deploy/README.md`에 치환 절차·"백엔드 CORS 변경 불필요" 명시

**Checkpoint**: 인증 계약(키 이름·만료 코드) 문서 확정, 동일 출처 `/api` 경로 준비

## Phase 2: 공통 API Client 및 오류 모델 (순서 2 — US4, Foundational)

- [X] T006 [P] [US4] 오류 모델 — `ApiError(status, message?, {code?, body?})`(toString은 status·message만), `StaleSessionError`, `isAbortError(e)` in `src/shared/api/ApiError.ts` (data-model §2)
- [X] T007 [P] [US4] 타입 — `ApiResponse<T>`, `RequestOptions`(params·body·signal·auth·responseType·retryOnAuthFailure), `ResponseType`, `AuthMode`, `ApiClientDeps`(configureApiClient 인자) in `src/shared/api/types.ts`
- [X] T008 [US4] 응답 파서 — `parseResponse(res, responseType)`: 204/`content-length: 0`/빈 텍스트 → undefined, `blob` 2xx → Blob, 비-2xx는 텍스트→JSON 시도 후 `ApiError(status, message, {code, body})`, `json`은 Content-Type에 json 포함 시만 파싱(아니면 body 텍스트 보존·data undefined), envelope `success === false` → `ApiError` in `src/shared/api/parseResponse.ts` (depends on T006, T007; research R-7)
- [X] T009 [US4] 전송·인터셉터 — `createHttpClient()`: deps 슬롯(`configureApiClient`), URL 조합(baseUrl + path + `URLSearchParams`, undefined 생략), JSON body 직렬화(FormData 예외), `auth:'bearer'`면 `Authorization` 주입, 요청 시 `sessionId` 캡처 → 응답 후 불일치 시 `StaleSessionError`, fetch reject → `ApiError(0)`, AbortError 재throw, **인증 실패 재시도**: `auth:'bearer'` && (401 || (403 && 토큰 없음)) && `retryOnAuthFailure`(기본 GET만) && 미재시도 → `deps.refreshAccessToken()` 후 1회 재요청, 실패 시 `deps.onAuthFailure(err)` 후 throw. `auth:'none'`은 재시도 단계 미진입. console 출력 0 in `src/shared/api/httpClient.ts` (depends on T008; plan §2, contracts/api-client-contract §2)
- [X] T010 [US4] 공개 API — `apiClient.{get,post,put,patch,delete,getRaw}`, `configureApiClient`, 타입·오류 re-export in `src/shared/api/index.ts`. `src/shared/api/**`에 `features/` import 0건 확인 (depends on T009)

**Checkpoint**: `npm run build` 통과. shared/api 단독으로 타입 완결(아직 주입 전 — 토큰 getter는 null 반환 기본값)

## Phase 3: 인증 API adapter (순서 3 — US1·US2·US5)

- [X] T011 [US1] 인증 상태 store — zustand `create` + `persist(name:'aims-auth', storage: createJSONStorage(() => sessionStorage), partialize: accessToken·refreshToken·user)`, `status`(비영속, 초기 'checking')·`sessionId`(비영속 카운터), `setSession/setAccessToken/setStatus/clearSession`, `merge`에서 타입 검증 실패 시 세션 필드 null in `src/features/auth/model/authStore.ts` (data-model §1, research R-5)
- [X] T012 [P] [US1] 인증 API adapter — `login(email, password)`·`validate(token)`·`refresh(token)`을 `apiClient.getRaw/post`로 `auth:'none'`, `retryOnAuthFailure:false` 호출. `parseLoginData(data: unknown): AuthSession`는 **T001 확정 키만** 검증(누락 → `ApiError(200, '로그인 응답 형식을 확인할 수 없습니다')`) in `src/features/auth/api/authApi.ts` (depends on T001, T010; contracts/auth-api-contract §1·§2)
- [X] T013 [P] [US2] 인증 실패 분류 — `classifyAuthFailure(err, hadToken)`: 401 → expired, 403&!hadToken → expired, 403&hadToken → forbidden, 0 → network, 기타 ApiError → server, 그 외 → not-auth. T002 결과에 따라 validate 판정 분기 추가 in `src/features/auth/model/authErrors.ts` (depends on T002, T006)
- [X] T014 [US2] 복귀 경로 유틸 — `isInternalPath(p)`(`/`로 시작, `//`·`/login` 제외), `resolveReturnTo(search)`, `buildLoginPath(pathname, search)` in `src/features/auth/model/returnTo.ts` (data-model §6)

## Phase 4: 인증 상태 복원 (순서 4 — US2)

- [X] T015 [US2] 세션 서비스 — `restoreSession()`: 토큰 없음 → unauthenticated; `validate(token)` 200 → authenticated; 401 → refreshToken 있으면 `refreshAccessToken()` 1회 → 성공 authenticated / 실패 clearSession·unauthenticated; status 0·5xx → check-failed. `refreshAccessToken()` 골격(모듈 `inFlight` single-flight, 결과 적용 전 sessionId 비교) in `src/features/auth/model/authSession.ts` (depends on T011, T012, T013)
- [X] T016 [US2] 부트스트랩 배선 — `configureApiClient({ baseUrl: import.meta.env.VITE_API_BASE_URL ?? '', getAccessToken: () => store.accessToken, getSessionId, refreshAccessToken, onAuthFailure })`를 app 계층에서 1회 호출 in `src/app/apiClientSetup.ts`; `src/app/providers.tsx`에서 `queryClient` export + `apiClientSetup` import + `<AuthBootstrap>`(마운트 시 `restoreSession()` 1회) 배선. `onAuthFailure`는 `logout(queryClient)` 후 `window.location` 대신 store 상태 변경 → RequireAuth가 Navigate 처리 (depends on T015)
- [X] T017 [US2] `useAuth()` 셀렉터 훅(status·user·isAuthenticated — 토큰 미노출) in `src/features/auth/hooks/useAuth.ts` (depends on T011)

**Checkpoint**: 앱 기동 시 `/auth/validate` 1건 또는 즉시 unauthenticated. 아직 라우트 보호 없음

## Phase 5: 로그인 화면과 로그인 처리 (순서 5 — US1) 🎯 MVP

**Goal**: 로그인 성공 시 세션 저장·복귀, 실패 시 서버 메시지 표시

**Independent Test**: quickstart US1 1~6

- [X] T018 [US1] `useLogin()` — `useMutation(login)` → 성공 `store.setSession` → `navigate(resolveReturnTo(search), {replace:true})`; 실패 `ApiError.message` 노출; 비밀번호는 mutation 인자로만 전달 in `src/features/auth/hooks/useLogin.ts` (depends on T012, T014)
- [X] T019 [US1] `Label` props 확인(innogrid MCP `get_component_props Label`) 후 LoginForm — `Input type="email" autoComplete="email" errMessage`·`Password errMessage autoComplete="current-password"`·`Button type="submit" size="large" isLoading disabled`, 빈 필드 제출 차단(요청 없음), `isPending` 중 disabled, 실패 시 서버 message 표시 + password state 비움 in `src/features/auth/components/LoginForm.tsx` (depends on T018; research R-6)
- [X] T020 [US1] 로그인 페이지 — AppLayout 밖 중앙 카드(Tailwind flex, innogrid 카드 컴포넌트 부재 명시), 이미 `authenticated`면 `/`로 Navigate in `src/pages/LoginPage.tsx`; `src/app/router.tsx`에 `{ path: '/login', element: <LoginPage/> }` 추가(기존 children 무수정) (depends on T019)
- [ ] T021 [US1] 브라우저 검증 quickstart US1 — 빈 폼 요청 없음, 잘못된 계정 401 메시지·이동 없음·비밀번호 비움, 더블클릭 요청 1건, 성공 시 `returnTo` 이동, `returnTo=https://…`·`//…`·`/login` → `/`, sessionStorage에 password 없음

**Checkpoint**: MVP — 로그인·세션 저장 동작

## Phase 6: 보호 라우트와 복귀 경로 (순서 6 — US2)

**Independent Test**: quickstart US2 1~6

- [X] T022 [US2] `RequireAuth` — status 분기: checking → `<Loading size="large">` 전면 / unauthenticated → `<Navigate to={buildLoginPath(pathname, search)} replace/>` / check-failed → "인증 상태를 확인할 수 없습니다." + `Button`(다시 시도 → restoreSession) / authenticated → children in `src/features/auth/components/RequireAuth.tsx` (depends on T015, T017)
- [X] T023 [US2] 라우터 통합 — `src/app/router.tsx` 루트 `/` element를 `<RequireAuth><AppLayout/></RequireAuth>`로 래핑. `/login`은 바깥 유지. 기존 children·handle 무수정 (depends on T020, T022)
- [ ] T024 [US2] 브라우저 검증 quickstart US2 — 상세 URL 새로고침 시 Loading→동일 화면(로그인 화면 미노출, validate 1건), sessionStorage 삭제→`/login`, 토큰 변조→401→`/login`, 백엔드 중단→check-failed+재시도(로그인 화면 아님), 인증 상태 `/login`→`/`, 새 탭 재로그인

## Phase 7: 로그아웃 및 사용자 cache 정리 (순서 7 — US3)

**Independent Test**: quickstart US3 1~3

- [X] T025 [US3] `logout(queryClient)` 순서 구현 — ① `store.clearSession()`(sessionId+1, 토큰·user null, unauthenticated, persist 항목 제거) ② `await queryClient.cancelQueries()` ③ `queryClient.clear()`. 서버 호출 없음(endpoint 부재) in `src/features/auth/model/authSession.ts` (data-model §4)
- [X] T026 [US3] `useLogout()` — `logout(queryClient)` 후 `navigate('/login', {replace:true})` in `src/features/auth/hooks/useLogout.ts`; `src/shared/components/layout/Header.tsx` 로그아웃 아이콘 버튼에 onClick 연결(레이아웃 무수정) (depends on T025)
- [ ] T027 [US3] 브라우저 검증 quickstart US3 — 로그아웃 시 `/login`·sessionStorage 제거·서버 요청 없음, throttling 중 로그아웃 후 응답 미반영(StaleSessionError·clear), B 로그인 시 A 데이터 미표시(목록 재로딩)

## Phase 8: 계약이 지원하는 인증 갱신 (순서 8 — US5)

**Goal**: 리프레시 발급 확정 시 single-flight 갱신·재시도 1회. 미발급 시 만료 → 로그인 안내만

- [X] T028 [US5] `refreshAccessToken()` 완성 — `inFlight` 재사용, `refresh(refreshToken)` (auth:'none') 성공 시 `store.setAccessToken`(응답에 새 리프레시가 있으면 함께 갱신 — T001 확정 키 기준), 실패 시 throw, `finally inFlight=null`, sessionId 변경 시 결과 폐기, `refreshToken === null`이면 즉시 reject in `src/features/auth/model/authSession.ts` (depends on T001, T015). **리프레시 미발급 확정 시 이 task는 "즉시 reject 경로만" 구현으로 체크**
- [X] T029 [US5] `onAuthFailure` 처리 — 갱신 실패·미인증 시 `logout(queryClient)` 후 store 상태로 RequireAuth가 `/login?returnTo=현재경로` Navigate. 403&토큰 보유는 호출하지 않음(httpClient 분기 확인) in `src/app/apiClientSetup.ts`·`src/shared/api/httpClient.ts` (depends on T009, T025)
- [X] T030 [US5] 변경 요청 재시도 정책 확인 — `retryOnAuthFailure` 기본이 GET만 true인지 코드 경로 확인, POST/PUT/PATCH/DELETE는 401 시 재시도 없이 오류 전달. 서버 미처리 확인 전 기본 유지를 `src/shared/api/httpClient.ts` 주석에 근거(FR-024)로 기록
- [ ] T031 [US5] 브라우저 검증 quickstart US5 — (리프레시 발급 시) 변조 액세스+유효 리프레시로 동시 요청 ≥2 → `/auth/refresh` 1건·각 요청 재시도 1회, 리프레시도 무효 → `/login?returnTo`, 재시도 후 401에서 추가 갱신 없음(Network에 refresh 2건 이상 없음). (미발급 시) 만료 → 로그인 안내만. **실측(T001) 전 미체크**

## Phase 9: 환경 설정 예시와 후속 feature 사용 문서 (순서 9)

- [X] T032 [P] `specs/023-common-api-auth/contracts/usage-guide.md`를 구현된 실제 시그니처(`apiClient.get<T>`가 data 반환, `getRaw`, `useAuth`)와 대조해 갱신. 011 예시 3개가 컴파일 가능한 형태인지 타입만 확인(011 파일 생성은 하지 않음)
- [X] T033 [P] `specs/011-log-management/contracts/shared-api-client-dependency.md` 상태를 "구현됨(023)"으로 갱신하고 `get<T>`의 T가 data임을 명시. `specs/011-log-management/tasks.md` T025 선행 조건 문구에 023 완료를 연결(011 task 체크는 하지 않음)
- [X] T034 [P] `deploy/README.md`에 `.env.example` 변수 설명·nginx `/api` 치환 절차·"비밀값은 VITE_ 변수에 넣지 않음" 추가

## Phase 10: 기능 검증·build·lint (순서 10)

- [ ] T035 [US4] 빈 응답·파일 응답 검증 — 토큰 없이 보호 API 403 빈 body → `ApiError(403)`(콘솔 SyntaxError 없음); 존재하지 않는 경로 404 → `ApiError(404)`; `responseType:'blob'` 경로는 코드 리뷰로 "비-2xx는 ApiError·2xx만 Blob" 확인(현재 파일 endpoint 부재 — 브라우저 실측은 API 생길 때) (quickstart US4)
- [ ] T036 [US5] 403 권한 오류 검증 — 토큰 보유 상태 403이 로그아웃·갱신을 유발하지 않고 `ApiError(403)`로 호출자에 전달됨을 코드 경로 + (권한 없는 자원이 있으면) 브라우저로 확인
- [ ] T037 [US2] 인증 만료 vs 네트워크 오류 구분 검증 — 복원 시 401→`/login`, 백엔드 중단→check-failed(재시도), 보호 API 중 네트워크 오류→화면 오류(로그아웃 없음)
- [X] T038 게이트 — `npm run lint` 0오류, `npm run build` 성공; `grep -rn "features/" src/shared/api` 0건; `grep -rn "sessionStorage" src` → authStore 1곳; `grep -rn "console\." src/shared/api src/features/auth` 0건; `grep -rn "Authorization" src` → httpClient 1곳; `grep -rn "101.79\|8080" src` 0건; 실제 계정·토큰 문자열이 `src/`·`specs/`·diff에 없음
- [X] T039 UI 회귀 — 기존 22개 리프 라우트·상세 라우트가 인증 후 그대로 렌더, LNB 활성·breadcrumb 무변화, Header 레이아웃 무변화(로그아웃 동작만 추가)

## Dependencies & Execution Order

- Phase 1: T001 → T002. T003∥T004∥T005 독립(계정 불필요).
- Phase 2(US4 기반): T006∥T007 → T008 → T009 → T010. Phase 1 실측과 무관하게 진행 가능.
- Phase 3: T011(T010 불필요), T012(T001·T010), T013(T002·T006), T014 독립 → T012∥T013∥T014 병렬.
- Phase 4: T015(T011·T012·T013) → T016 → T017∥.
- Phase 5(US1 MVP): T018 → T019 → T020 → T021. **T012의 `parseLoginData`가 T001 확정에 종속 → 계정 미제공 시 US1 완료 불가**.
- Phase 6(US2): T022(T015·T017) → T023(T020) → T024.
- Phase 7(US3): T025 → T026 → T027.
- Phase 8(US5): T028(T001) → T029(T025) → T030 → T031.
- Phase 9: T032∥T033∥T034 (Phase 8 후).
- Phase 10: 전부 마지막.

## Parallel Example: Phase 2·3

```text
T006 ApiError ∥ T007 types → T008 parseResponse → T009 httpClient → T010 index
T011 authStore ∥ T014 returnTo   (T001·T002 대기 중에도 진행)
T001 실측 → T012 authApi ∥ T002 → T013 authErrors
```

## Implementation Strategy

- 계정 제공 전 진행 가능: Phase 1(T003~T005), Phase 2 전체, T011·T014·T017, T022 골격, T025~T026 골격, T030, T034.
- 계정 제공 후: T001·T002 실측 → T012·T013 확정 → US1 MVP(Phase 5) → US2 → US3 → US5 → 문서 → 게이트.
- MVP = Phase 1~5(로그인·세션 저장·복귀). 이후 보호 라우트(6) → 로그아웃(7) → 갱신(8).
- 완료 처리 규칙: T001·T002·T012·T028·T031은 실측 결과가 문서에 기록된 뒤에만 체크한다. fixture·문서에 실제 계정·토큰을 넣지 않는다.
