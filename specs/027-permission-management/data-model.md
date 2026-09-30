# Data Model: 권한 관리 (027)

DTO는 Swagger 스키마를 전 필드 optional로 옮기고, mapper가 필수 구조를 검증해 ViewModel을 만든다(005 패턴). 계약: `contracts/api-contract.md`.

## 1. DTO (`features/access-management/api/accessApi.ts`)

```ts
interface UserResponse { id?: number; email?: string; name?: string; organization?: string | null;
  status?: string; roles?: string[]; createdAt?: string }
interface CreateUserRequest { email: string; password: string; name: string; organization?: string }
interface UpdateUserRequest { name: string; organization: string }        // PUT — 폼이 둘 다 보유
interface RoleResponse { id?: number; name?: string; description?: string | null; permissions?: string[] }
interface RoleRequest { name: string; description: string }               // 생성·수정 공용(PUT 전체 교체)
interface CreatePermissionRequest { resource: string; action: string; description?: string }
type PermissionsResponse = unknown                                         // R-01 실측 전: mapper가 두 형태만 허용
```

## 2. ViewModel (`types/access.ts`)

| 타입 | 필드 | 규칙 |
|---|---|---|
| `UserViewModel` | `id: string`(숫자 문자열, Table rowId·라우트 param), `email: string`, `name: string`, `organization: string | null`, `status: UserStatus`, `statusRaw: string`, `roles: string[]`, `createdAt: string | null` | `id` 없거나 정수 아님 → `MappingError('id')`. `email`·`name` 없으면 `''`가 아닌 MappingError(식별 표시 필수). `status`는 `'ACTIVE'|'INACTIVE'|'PENDING'|'unknown'`, 원문은 `statusRaw` |
| `RoleViewModel` | `id: string`, `name: string`, `description: string | null`, `permissions: string[]`, `permissionCount: number` | `id`·`name` 필수. `permissions` 누락 → `[]` |
| `PermissionViewModel` | `key: string`(`resource:action`), `resource: string`, `action: string`, `description: string | null`, `id: string | null` | R-01 형태 ①(객체) 또는 ②(문자열 분해). 문자열에 `:` 없으면 `resource`=원문, `action`=`''` 대신 MappingError |
| `RoleAssignment` | `name: string`, `role: RoleViewModel | null`, `reason: 'missing' | 'duplicate' | null` | `roleLookup` 결과. `role`이 null이면 해제 불가 |

## 3. Form 값

| 타입 | 필드 | 검증(클라이언트) |
|---|---|---|
| `UserCreateFormValue` | `email`, `password`, `name`, `organization` | email·password·name 비어 있지 않음(trim). 형식·길이 규칙 없음(계약 미기재). password는 제출 후 상태 초기화 |
| `UserEditFormValue` | `name`, `organization` | name 비어 있지 않음 |
| `UserStatusChange` | `status: UserStatus`(현재 제외) | 3 enum 중 선택 |
| `RoleFormValue` | `name`, `description` | name 비어 있지 않음 |
| `PermissionFormValue` | `resource`, `action`, `description` | resource·action 비어 있지 않음. 후보 없음(자유 입력) |

## 4. 검색 모델

- `UserSearchColumn = 'email' | 'name' | 'organization' | null`(null=전체). `matchesUserSearch(user, keyword, column)` — 대소문자 무시 부분 일치, 빈 keyword는 true.
- `RoleSearchColumn = 'name' | 'description' | null`.

## 5. 관계·상태

- 사용자 ↔ 역할: 다대다. 사용자 측은 이름 배열, 변경은 `(userId, roleId)`.
- 역할 → 권한: 1:N, 권한은 역할 안에서만 존재. 독립 식별·수정·삭제 없음.
- 사용자 상태: `ACTIVE`·`INACTIVE`·`PENDING`. 전이 규칙은 서버 소관(R-02). 화면은 현재 상태 외 2개를 제시.
- 현재 사용자: `useAuth().user`(`id: string | null`). 본인 판정 `user?.id === target.id`.

## 6. Query 캐시 항목 (`contracts/api-query-contract.md`)

- `['access','users','list']` → `UserViewModel[]`
- `['access','users','detail', userId]` → `UserViewModel`
- `['access','roles','list']` → `RoleViewModel[]`
- `['access','roles','detail', roleId]` → `RoleViewModel`
- `['access','roles','permissions', roleId]` → `PermissionViewModel[]`
