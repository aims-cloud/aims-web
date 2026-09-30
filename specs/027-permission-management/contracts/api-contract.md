# API Contract: 권한 관리 (사용자·역할·권한)

**Feature**: 027-permission-management | **작성일**: 2026-09-30 | **기준**: `http://101.79.72.52:8080/v3/api-docs` v0.1.0 (직접 조회·추출). 전역 security `Bearer Token`(JWT).

## 0. 사용 endpoint (태그 `사용자 관리` 8 · `역할/권한` 7)

| # | Method | Path | operationId | 요청 | 응답 `data` |
|---|---|---|---|---|---|
| U1 | GET | `/api/v1/users` | listUsers | 파라미터 없음 | `UserResponse[]` |
| U2 | POST | `/api/v1/users` | createUser | body `CreateUserRequest` | `UserResponse` |
| U3 | GET | `/api/v1/users/{userId}` | getUser | path `userId` int64 | `UserResponse` |
| U4 | PUT | `/api/v1/users/{userId}` | updateUser | body `UpdateUserRequest` | `UserResponse` |
| U5 | DELETE | `/api/v1/users/{userId}` | deleteUser | — | `Void`(object) |
| U6 | PATCH | `/api/v1/users/{userId}/status` | changeStatus | **query** `status` string 필수 | `Void` |
| U7 | POST | `/api/v1/users/{userId}/roles/{roleId}` | assignRole | path 둘 다 int64 | `Void` |
| U8 | DELETE | `/api/v1/users/{userId}/roles/{roleId}` | removeRole | — | `Void` |
| R1 | GET | `/api/v1/roles` | listRoles | 파라미터 없음 | `RoleResponse[]` |
| R2 | POST | `/api/v1/roles` | createRole | body `CreateRoleRequest` | `RoleResponse` |
| R3 | GET | `/api/v1/roles/{roleId}` | getRole | path `roleId` int64 | `RoleResponse` |
| R4 | PUT | `/api/v1/roles/{roleId}` | updateRole | body `CreateRoleRequest`(전체 교체) | `RoleResponse` |
| R5 | DELETE | `/api/v1/roles/{roleId}` | deleteRole | — | `Void` |
| P1 | GET | `/api/v1/roles/{roleId}/permissions` | getPermissions | — | **`object`(미문서화)** |
| P2 | POST | `/api/v1/roles/{roleId}/permissions` | addPermission | body `CreatePermissionRequest` | `Void` |

- 문서화된 응답은 모두 200 `ApiResponse*`(`success`, `data`, `message`)뿐. 오류 스키마 미문서화.
- 검색: `permission` 경로는 P1·P2뿐. 독립 권한 목록·수정·삭제 API 없음. `/me` 없음. `/auth/register`는 자기 등록(범위 외).

## 1. 스키마

```text
UserResponse { id: int64, email: string, name: string, organization: string,
               status: enum ACTIVE|INACTIVE|PENDING, roles: string[] (역할명), createdAt: date-time }
CreateUserRequest { email*, password*, name*, organization }
UpdateUserRequest { name, organization }            // 이메일·비밀번호·상태·역할 변경 불가
RoleResponse { id: int64, name: string, description: string, permissions: string[] ("리소스:액션") }
CreateRoleRequest { name*, description }             // 생성·수정 공용
CreatePermissionRequest { resource*, action*, description }
```

- `StatusChangeRequest`(RUNNING/COMPLETED/FAILED/PENDING)는 스케줄러 전용 스키마. U6과 무관.
- U6 `status` 허용 값·전이 규칙 미기재 → 화면은 `UserResponse.status` enum 3종만 제시.

## 2. 실측 (2026-09-30, 무인증)

| 요청 | 결과 |
|---|---|
| `GET /api/v1/users` | 403, 빈 body |
| `GET /api/v1/roles` | 403, 빈 body |
| `GET /api/v1/roles/1/permissions` | 403, 빈 body |

- 계정이 없어 인증 표본 미확인. 2026-09-08 실측 이력: ADMIN 토큰 `GET /users` 200(memory `backend-auth-contract-measured`).

## 3. 연구 단계 실측 항목 (구현 전 필수)

1. P1 `data` 실제 구조(배열 여부, 항목 필드 `resource`·`action`·`description`·`id`?) — 표시 모델 확정.
2. U6 허용 status 값·400 메시지 형태.
3. 본인 삭제(U5)·본인 역할 해제(U8) 허용 여부.
4. 배정된 역할 삭제(R5) 응답.
5. 15 endpoint의 ADMIN 토큰 200 여부(신규 컨트롤러 403 이슈 이력).
