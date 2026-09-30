# API Query Contract: 권한 관리 (027)

`features/access-management/api/accessQueries.ts` · `hooks/*` 의 계약. 패턴 출처: `specs/005-network-zone/contracts/api-query-contract.md`.

## 1. Query Keys

```ts
export const accessKeys = {
  all:             ['access'] as const,
  users:           ['access', 'users'] as const,
  usersList:       ['access', 'users', 'list'] as const,
  user:  (id: string) => ['access', 'users', 'detail', id] as const,
  roles:           ['access', 'roles'] as const,
  rolesList:       ['access', 'roles', 'list'] as const,
  role:  (id: string) => ['access', 'roles', 'detail', id] as const,
  rolePermissions: (id: string) => ['access', 'roles', 'permissions', id] as const,
}
export const ACCESS_ID_PATTERN = /^\d+$/   // 비숫자 id → 요청 없이 not-found
```

## 2. Query 옵션

| 훅 | 호출 | select/mapper | 옵션 |
|---|---|---|---|
| `useUsersQuery()` | `GET /api/v1/users` | `mapUsers` | `retry: shouldRetry`, `refetchOnWindowFocus:false`, `refetchOnReconnect:false` |
| `useUserQuery(id)` | `GET /users/{id}` | `mapUser` | `enabled: ACCESS_ID_PATTERN.test(id)`, `initialData`: usersList 캐시의 동일 id, `staleTime:0` |
| `useRolesQuery(enabled=true)` | `GET /roles` | `mapRoles` | 위와 동일. `staleTime: 60_000`(옵션 용도로 사용자 상세·권한 페이지에서 공유) |
| `useRoleQuery(id)` | `GET /roles/{id}` | `mapRole` | `initialData` rolesList 캐시, `staleTime:0` |
| `useRolePermissionsQuery(id)` | `GET /roles/{id}/permissions` | `mapPermissions`(R-01 두 형태) | `enabled: id !== null && ACCESS_ID_PATTERN.test(id)` |

## 3. 재시도·오류 분류

```ts
NO_RETRY = {401, 403, 404, 409}; MappingError → no retry; 그 외 failureCount < 1
type AccessErrorKind = 'not-found' | 'forbidden' | 'network' | 'contract' | 'conflict' | 'server'
classifyAccessError: MappingError→contract; 404→not-found; 403→forbidden; 409→conflict; 0→network; else server
accessErrorMessage(err, fallback?): contract → "응답 형식을 해석할 수 없습니다 (field)";
  conflict/server 4xx with message → 서버 message; conflict 무메시지 → "이미 존재하거나 충돌하는 요청입니다."
```

기본 문구: not-found "존재하지 않는 {사용자|역할}입니다." / forbidden "권한이 없어 조회할 수 없습니다." / network "네트워크 연결을 확인해 주세요." / server "{대상}을(를) 불러오지 못했습니다."

변경(mutation) 오류 문구는 025 `toUserErrorMessage`가 담당(403 → "권한이 없어 요청을 처리할 수 없습니다.", 4xx message 우선). 401·Abort·StaleSession은 무음.

## 4. Mutation 계약

| 훅 | 호출 | meta.toast (success / failure) | onSuccess 캐시 처리 | 호출부 후속 |
|---|---|---|---|---|
| `useCreateUser()` | `POST /users` | created('사용자') / failed('사용자 생성') | `setQueryData(user(id))`, invalidate `usersList` | Modal 닫기 → `navigate(/access/users/{id})`. 폼 password 상태 초기화 |
| `useUpdateUser(id)` | `PUT /users/{id}` | updated('사용자') / failed('사용자 수정') | setQueryData(user), invalidate usersList | Modal 닫기 |
| `useChangeUserStatus(id)` | `PATCH /users/{id}/status?status=` | success fn: `"상태가 {라벨}(으)로 변경되었습니다."` / failed('상태 변경') | invalidate user(id), usersList | Dialog 닫기 |
| `useDeleteUser()` | `DELETE /users/{id}` | deleted('사용자') / failed('사용자 삭제') | removeQueries user(id), invalidate usersList | 본인이면 `logout(queryClient)`, 아니면 `navigate(/access/users)` |
| `useAssignRole(userId)` | `POST /users/{u}/roles/{r}` | "역할이 부여되었습니다." / failed('역할 부여') | invalidate user(userId), usersList | 본인이면 `restoreSession()` |
| `useRemoveRole(userId)` | `DELETE /users/{u}/roles/{r}` | "역할이 해제되었습니다." / failed('역할 해제') | 동일 | Dialog 닫기, 본인이면 `restoreSession()` |
| `useCreateRole()` | `POST /roles` | created('역할') / failed('역할 생성') | setQueryData(role), invalidate rolesList | Modal 닫기 |
| `useUpdateRole(id)` | `PUT /roles/{id}` | updated('역할') / failed('역할 수정') | setQueryData(role), invalidate rolesList, invalidate `users`(역할명 변경 반영) | Modal 닫기 |
| `useDeleteRole()` | `DELETE /roles/{id}` | deleted('역할') / failed('역할 삭제') | removeQueries role(id)·rolePermissions(id), invalidate rolesList, invalidate `users` | `navigate(/access/roles)` |
| `useAddPermission(roleId)` | `POST /roles/{id}/permissions` | "권한이 추가되었습니다." / failed('권한 추가') | invalidate rolePermissions(id), role(id), rolesList | Modal 닫기 |

공통: `retryOnAuthFailure` 기본(false) 유지. 낙관적 갱신 없음. `isPending` 동안 호출부가 확인 버튼 비활성·로딩 표시로 중복 제출 차단. 실패 시 Modal·Dialog·입력 유지(025).

## 5. 본인 판정·세션

```ts
const { user } = useAuth()
const isSelf = user?.id !== null && user?.id === target.id
```
- 본인 역할 부여·해제 성공: `await restoreSession()`(023 `features/auth/model/authSession.ts`). 023 코드 수정 없음.
- 본인 삭제 성공: `await logout(queryClient)` → RequireAuth가 `/login`으로 이동.
