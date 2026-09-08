# Quickstart: 공통 API Client와 인증 검증

## 사전 준비

```powershell
# .env.example을 복사해 .env.local 작성 (비밀값 금지 — 프록시 대상 호스트만)
# VITE_API_BASE_URL=            (비움 = 동일 출처 /api)
# VITE_DEV_PROXY_TARGET=http://<backend-host>:8080
npm run dev
npm run lint
npm run build
```

- 서비스 계정은 검증 시 브라우저에만 입력한다. 명세·코드·커밋에 기록하지 않는다.
- DevTools Network에서 `/api/v1/auth/*`와 보호 API 요청을 관찰한다. Console에 토큰·body가 출력되면 실패다.

## 0. 실측 (2026-09-08 완료 — 결과는 contracts/auth-api-contract.md §2·§3)

1. 로그인 1회 → 응답 `data`의 **키 이름·타입**만 `contracts/auth-api-contract.md` §2에 기록.
2. 변조/만료 토큰으로 보호 API 1회 → status·body 형태를 §3에 기록. 403 빈 body면 research R-2 분기 적용.
3. 리프레시 토큰 유무 확정 → R-3 반영.

## US1 로그인

1. 미인증으로 `/observability/log` 접근 → `/login?returnTo=%2Fobservability%2Flog`.
2. 빈 폼 제출 → 요청 없음, 필수 안내 문구(Input/Password `errMessage`).
3. 잘못된 계정 → Network 401, 폼 아래 "이메일 또는 비밀번호가 올바르지 않습니다", 이동 없음, 비밀번호 입력 비워짐.
4. 제출 중 버튼 `isLoading`·비활성, 더블클릭해도 요청 1건.
5. 올바른 계정 → `/observability/log`로 이동. `returnTo=https://evil.example` 또는 `//evil`은 `/`로 이동.
6. sessionStorage `aims-auth`에 password 키가 없음.

## US2 복원·보호 라우트

1. 로그인 후 상세 URL에서 새로고침 → `Loading` → 동일 화면. 로그인 화면 미노출(Network에 `/auth/validate` 1건).
2. sessionStorage 항목 삭제 후 새로고침 → `/login`.
3. 토큰 값 변조 후 새로고침 → validate 401 → (리프레시 있으면 refresh 1회) → `/login`.
4. 백엔드 중단 후 새로고침 → "인증 상태를 확인할 수 없습니다" + 다시 시도 버튼(로그인 화면 아님).
5. 인증 상태에서 `/login` 접근 → `/`.
6. 새 탭에서 앱 열기 → sessionStorage 탭 분리로 재로그인 요구(확정 정책).

## US3 로그아웃

1. A로 로그인해 목록 조회 → Header 로그아웃 클릭 → `/login`, sessionStorage 제거, Network에 서버 로그아웃 요청 없음.
2. 느린 응답 유도(DevTools throttling) 중 로그아웃 → 응답 도착 후 화면·캐시 미반영(React Query Devtools 없이: 재로그인 후 목록이 다시 로딩 상태로 시작).
3. B로 로그인 → 같은 화면이 새로 조회되고 A 데이터가 한순간도 표시되지 않음.

## US4 공통 API Client

1. 011 예시 호출(개발 콘솔에서 `apiClient.get` 임시 호출은 금지 — 대신 011 Phase 2 목록 화면 또는 임시 dev 페이지 없이 US1~US3 흐름으로 확인): 로그인 상태에서 보호 API 요청 헤더에 `Authorization: Bearer …` 존재, 코드에 헤더 구성 없음(grep `Authorization` → shared/api 1곳).
2. 토큰 없이 보호 API 403 빈 body → `ApiError(403)` throw, JSON 파싱 오류 없음.
3. 존재하지 않는 경로 → `ApiError(404)`.
4. `.env`의 `VITE_API_BASE_URL` 변경 시 요청 prefix 변경, 소스에 호스트 문자열 없음(grep `101.79`·`8080` → 0건, `.env*`·deploy 제외).

## US5 만료 처리 (리프레시 발급 확정 시)

1. 액세스 토큰 만료(변조) + 유효 리프레시 상태에서 화면 진입(동시 요청 ≥2) → `/auth/refresh` **1건**, 원 요청 각 1회 재시도 성공.
2. 리프레시도 무효 → 정리 후 `/login?returnTo=현재경로`.
3. 권한 없는 자원(있다면) 403 → 로그아웃 없음, 화면 권한 오류 문구.
4. 변경 요청(POST) 401 → 자동 재시도 없음, 오류 표시.
5. 리프레시 미발급 확정 시: 1·2 대신 "만료 → 로그인 안내"만 확인.

## 최종 게이트

1. `npm run lint` 0오류, `npm run build` 성공.
2. `grep -rn "features/" src/shared/api` → 0건(순환 없음). `grep -rn "sessionStorage" src` → `features/auth/model/authStore.ts` 1곳.
3. `grep -rn "console\." src/shared/api src/features/auth` → 0건.
4. `src/`·`specs/`·커밋 diff에 실제 계정·토큰 문자열 없음.
5. 011 `contracts/shared-api-client-dependency.md` 6항목이 `contracts/api-client-contract.md` §3 대조표로 충족.
