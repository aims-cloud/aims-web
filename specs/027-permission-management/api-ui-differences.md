# API ↔ UI 차이 기록: 권한 관리 (027)

**Feature**: 027-permission-management | **작성일**: 2026-09-30 | **기준**: `/v3/api-docs` v0.1.0, 무인증 실측, spec.md(clarify 2026-09-30 반영)

**처리 원칙**: 계약에 없는 기능은 화면으로 만들지 않는다. 미문서 항목은 실측 후 확정하며 실측 전 코드에 추측 값을 두지 않는다. 결정 상태: `판단 확정` / `유지` / `미확정(백엔드)` / `차단(백엔드)`.

| ID | FR / 화면 | API 근거 | 차이 | 판단 결과 | UI 영향 | 관련 코드 위치 |
|---|---|---|---|---|---|---|
| ACCESS-API-UI-DIFF-001 | 전 화면 | 무인증 `/users`·`/roles`·`/roles/1/permissions` 403 빈 body. 인증 표본 없음 | 역할별 허용 범위·신규 컨트롤러 403 이력(010·011) | 미확정(백엔드) — 계정 확보 후 R-05 실측 | 403 → 목록 isError·상세 안내·변경 토스트(FR-041) | `accessQueries.ts classifyAccessError` |
| DIFF-002 | FR-011·020 목록 검색·정렬·페이징 | `GET /users`·`/roles` 파라미터 없음 | 서버 검색·페이징 부재 | 판단 확정 — 클라이언트 처리(R-07) | `useClientPagination`, 필터는 페이지에서 | `UserPage.tsx`, `model/userSearch.ts` |
| DIFF-003 | FR-018 역할 부여·해제 | 사용자 `roles: string[]`(이름), 부여·해제 path `roleId` | 이름↔ID 불일치 | 판단 확정 — `roleLookup`, 미존재·중복은 해제 불가 표시(R-08) | Tooltip 사유 | `model/roleLookup.ts`, `UserRolePanel.tsx` |
| DIFF-004 | FR-031 권한 표시 모델 | `GET /roles/{id}/permissions` → `ApiResponseObject`(data: object) | 항목 구조 미문서 | 미확정(백엔드) — R-01 실측. mapper는 객체 배열·`리소스:액션` 문자열 두 형태만 허용, 그 외 contract 오류 | 설명 열 유무 실측 후 확정 | `accessMapper.ts mapPermissions` |
| DIFF-005 | FR-033 권한 수정·삭제·전체 목록 | 해당 endpoint 없음(경로 검색 결과 P1·P2뿐) | 사용자 기대 기능 부재 | 판단 확정 — UI 미제공 | 권한 페이지는 조회+추가만 | `PermissionPage.tsx` |
| DIFF-006 | FR-016 상태 변경 | `PATCH ?status=` string, 허용값·전이 미문서. `UserResponse.status` enum 3종 | 전이 규칙 없음 | 미확정(백엔드) — R-02 실측. 화면은 현재 제외 2개 제시, 서버 거부 message 표시 | Dialog 내 Select | `UserStatusDialog.tsx` |
| DIFF-007 | FR-015 사용자 수정 | `UpdateUserRequest{name, organization}` | 이메일·비밀번호·상태·역할 수정 불가 | 판단 확정 — 이메일 disabled, 비밀번호 UI 없음 | 편집 Modal 2필드 | `UserFormModal.tsx` |
| DIFF-008 | FR-014 비밀번호 규칙 | `CreateUserRequest.password` 제약 없음(회원가입 "8자 이상"은 다른 endpoint) | 클라이언트 규칙 근거 없음 | 판단 확정 — 빈 값 검사만 | Password 입력, 오류는 서버 message | `UserFormModal.tsx` |
| DIFF-009 | FR-044 본인 대상 작업 | 서버 정책 미문서 | 허용 여부 불명 | 미확정(백엔드) — R-03 실측. 화면은 clarify Q4(허용+경고, 본인 삭제 시 logout) | 확인창 경고 | `UserDeleteDialog.tsx`, `useUserMutations.ts` |
| DIFF-010 | FR-047 본인 역할·상태 변경 후 세션 | `/me` 없음, `validate`가 roles 반환 | 토큰 claim 갱신 여부 불명 | 판단 확정 — `restoreSession()`은 status `checking`으로 RequireAuth 전면 Loading(화면 언마운트)을 유발해 채택 불가(analyze I1). 023에 `revalidateUser()`(validate 만 호출, status 불변) 1개 추가해 본인 역할 부여·해제·상태 변경 성공 시 호출(U1) | 표시 역할 갱신, 세션 유지 | `features/auth/model/authSession.ts revalidateUser`, `useUserMutations.ts` |
| DIFF-011 | FR-023 역할 삭제 영향 | 미문서 | 배정 사용자 처리 불명 | 미확정(백엔드) — R-04 실측. 확인창 안내 + users 캐시 invalidate | 확인창 문구 | `RoleDeleteDialog.tsx`, `useRoleMutations.ts` |
| DIFF-012 | FR-032 권한 중복·허용값 | `CreatePermissionRequest` 자유 문자열, 후보 API 없음 | 중복·값 검증 근거 없음 | 판단 확정 — 필수값만 검사, 409·4xx는 서버 message | Modal 유지 | `PermissionAddModal.tsx` |
| DIFF-013 | FR-045 상세 오류 분기 | 403 빈 body(권한·미존재 구분 불가), 404 `{success:false,message}` | 비숫자 id 403 | 판단 확정 — `ACCESS_ID_PATTERN` 미충족 시 요청 없이 not-found(005 DIFF-011 동일) | 상세 5분기 | `accessQueries.ts` |
| DIFF-014 | FR-001 메뉴 아이콘 | Figma LNB에 권한 관리 없음 | 확정 자산 없음 | 판단 확정 — 신규 `access.svg`(R-13), 디자인 확정 시 교체 | 아이콘 1개 | `shared/assets/icons/menu/access.svg` |
| DIFF-015 | 기존 옵션 재사용 | 알람 `role-candidates`(인프라 역할), `recipient-candidates`(수신자) | RBAC 역할과 다른 자원 | 판단 확정 — 재사용 안 함(R-06) | 신규 `useRolesQuery` | `useRoleQueries.ts` |
| DIFF-016 | FR-022 역할 수정 | PUT body `CreateRoleRequest` 전체 교체 | 부분 수정 불가 | 판단 확정 — 폼이 name·description 모두 보유해 유실 없음 | — | `RoleFormModal.tsx` |
| DIFF-017 | 409 구분(사용자 요청) | 계약에 409 미문서 | 충돌 응답 형식 불명 | 판단 확정 — `conflict` 분류 추가, 서버 message 우선, 무메시지 기본 문구 | 토스트 | `accessQueries.ts` |

## 실측 기록 (계정 확보 후 갱신)

| 일자 | 항목 | 결과 |
|---|---|---|
| 2026-09-30 | 무인증 3 endpoint | 403 빈 body |
| 2026-09-30 | Swagger 재대조(구현 착수) | 15 endpoint·6 스키마 변경 없음(v0.1.0) |
| 2026-09-30 | 브라우저 검증 | 실서버 계정 미제공 → `window.fetch` fixture stub(로그인·validate·15 endpoint·403/400/409 시나리오)으로 quickstart S1~S13 수행. 실서버 데이터 변경 없음 |
| — | R-01 permissions data 원문 | 미실측 |
| — | R-02 상태 전이 | 미실측 |
| — | R-03 본인 삭제·해제 | 미실측 |
| — | R-04 배정 역할 삭제 | 미실측 |
| — | R-05 인증 토큰 15 endpoint | 미실측 |
