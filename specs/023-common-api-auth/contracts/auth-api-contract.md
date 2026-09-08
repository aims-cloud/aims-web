# Contract: 실제 인증 API (Swagger + 미인증 실측, 2026-09-08)

출처: `GET /v3/api-docs`(OpenAPI 3.1.0, AIMS Cloud Backend API v0.1.0, server `http://101.79.72.52:8080`), 태그 `인증`. 전역 security `Bearer Token`(http bearer, JWT — "POST /api/v1/auth/login으로 발급받은 accessToken"). 쿠키 인증 없음. **인증정보·토큰 값은 이 문서에 기록하지 않는다.**

## 1. 사용하는 endpoint

| 용도 | method/path | operationId | request body | response 200 | 클라이언트 옵션 |
|------|-------------|-------------|--------------|--------------|-----------------|
| 로그인 | `POST /api/v1/auth/login` | `login` | `LoginRequest { email: string(req), password: string(req) }` | `ApiResponseObject { success, data: object, message }` | `auth:'none'`, 재시도 없음 |
| 토큰 검증(복원) | `POST /api/v1/auth/validate` | `validateToken` | `TokenRequest { token: string(req) }` (JWT — **body 전달**) | `ApiResponseObject` | `auth:'none'` |
| 토큰 갱신 | `POST /api/v1/auth/refresh` | `refreshToken` | `TokenRequest { token: string(req) }` (리프레시 토큰) | `ApiResponseObject` | `auth:'none'`, single-flight |

## 2. 인증 응답 `data` (실측 완료 2026-09-08 — 사용자 제공 계정으로 1회 호출, 값은 기록하지 않음)

| endpoint | 키 | 타입 | 용도 |
|----------|----|------|------|
| login | `accessToken` | string(JWT) | Bearer 토큰. payload claim: `sub`(email)·`userId`·`name`·`roles`·`organization`·`iat`·`exp` |
| login | `refreshToken` | string(JWT) | `/auth/refresh` body `token` 에 전달 |
| validate | `valid` | boolean | 유효 여부(200 이면 true) |
| validate | `userId` | number | 사용자 id |
| validate | `email` · `name` · `organization` | string | 표시 정보(organization 은 빈 문자열 가능) |
| validate | `roles` | **string(콤마 구분, 예 형식 `A,B`)** | 사용자 API(`/users`)의 `roles: string[]` 와 형식이 다르다 — 파서가 둘 다 처리 |
| refresh | `accessToken` | string | 새 액세스 토큰. **리프레시 토큰은 재발급되지 않음**. 액세스 토큰을 body 로 보내도 200(서버가 구분하지 않음) |

- 로그인 응답에는 사용자 정보가 없다 → 클라이언트는 로그인 직후 `validate` 를 1회 호출해 사용자 정보를 채운다(`authApi.login`).
- 구현(2026-09-08, `src/features/auth/api/authApi.ts` `parseLoginData`): 보안 스킴 설명에 명시된 `accessToken` 만 필수 키로 검증하고, `refreshToken`·사용자 정보(`user` 또는 최상위 `id/email/name/roles`)는 있으면 채우고 없으면 null 로 둔다(자동 갱신 비활성). **실측(T001) 전이므로 실제 로그인 성공은 미검증** — 키가 다르면 이 함수와 이 표만 수정한다.

## 3. 실측된 오류 응답 (미인증 curl, 2026-09-08)

| 호출 | status | body |
|------|--------|------|
| `POST /auth/login` 잘못된 계정 | 401 | `{"success":false,"message":"이메일 또는 비밀번호가 올바르지 않습니다"}` |
| `POST /auth/validate` 무효 토큰(`{}`) | 401 | `{"success":false,"message":"유효하지 않은 토큰입니다"}` |
| `POST /auth/refresh` 무효 토큰(`{}`) | 401 | `{"success":false,"message":"유효하지 않은 리프레시 토큰입니다"}` |
| 보호 API 토큰 없음 (`/users`·`/audit-logs`) | **403** | **빈 body(0바이트)**, Content-Type 없음 |
| 보호 API 변조·형식 오류 토큰 (`/users`) | **403** | 빈 body — **만료/변조도 401 이 아니라 403** |
| 보호 API 존재하지 않는 id (`GET /users/999999`, 유효 토큰) | 404 | `{"success":false,"message":"사용자를 찾을 수 없습니다"}` |
| `GET /monitoring/portal-logs` **유효 ADMIN 토큰** | **403** | 빈 body — 같은 토큰으로 `/users`·`/vm-groups`·`/monitoring/events`·`/alarms/history` 는 200. **감사 로그 endpoint 의 서버 측 권한 설정 문제로 판단(백엔드 확인 필요)** |
| 보호 API preflight(Origin localhost:5173) | 403 | CORS 헤더 없음 → 프록시 필수 |

결론: 보호 API 는 미인증·변조·권한 부족을 모두 403 빈 body 로 응답한다(401 은 인증 endpoint 전용). 클라이언트는 토큰 보유 403 에서 갱신 1회 후 재시도로 만료/권한을 판정한다(`httpClient.request`). 미확인: 5xx 형태, 실제 시간 만료 토큰(변조 토큰과 같은 403 으로 추정).

## 4. 사용하지 않는 endpoint (범위 밖)

- `POST /api/v1/auth/register`(회원가입), `POST /api/v1/auth/validate-key`(API 키). `GET /api/v1/users/{userId}`(사용자 관리 — `/me` 대체로 쓰지 않음: 자기 id 확보 경로가 로그인 응답에 있는지 R-1 종속이며, 있어도 이 feature에서는 호출하지 않는다).
- 서버 로그아웃 endpoint: **없음** → 클라이언트 정리만.

## 5. 클라이언트 의무

- 로그인·검증·갱신 요청에 `Authorization` 헤더를 붙이지 않는다(`auth:'none'`).
- 비밀번호는 요청 body 직렬화 시에만 메모리에 존재하고 어디에도 저장·로그하지 않는다.
- 401 응답의 `message`를 사용자 오류 문구로 표시한다(FR-004). 없으면 일반 문구.
