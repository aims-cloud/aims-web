import { apiClient } from '../../../shared/api'

/**
 * 사용자·역할·권한 API (specs/027-permission-management/contracts/api-contract.md, /v3/api-docs v0.1.0 — 2026-09-30 재대조 동일).
 *
 * ACCESS-API-UI-DIFF-002: GET /users·/roles 는 파라미터가 없다 → 검색·정렬·페이징은 클라이언트.
 * ACCESS-API-UI-DIFF-005: 권한은 역할별 GET·POST 만 존재. 독립 권한 목록·수정·삭제 API 는 없으므로 함수를 두지 않는다.
 * ACCESS-API-UI-DIFF-007: 사용자 수정은 name·organization 만. 이메일·비밀번호·상태·역할 변경 API 는 이 경로에 없다.
 * ACCESS-API-UI-DIFF-006: 상태 변경은 query `status`(string). 허용값·전이 규칙 미문서.
 * 인증 헤더·403 처리·갱신 재시도는 공통 apiClient 가 담당한다. 비밀번호는 요청 body 직렬화 시에만 존재하며 저장·로그하지 않는다.
 */
const USERS = '/api/v1/users'
const ROLES = '/api/v1/roles'

/** UserResponse — 전 필드 optional(required 미기재). mapper 가 검증한다 */
export interface UserResponse {
  id?: number
  email?: string
  name?: string
  organization?: string | null
  status?: string
  roles?: string[]
  createdAt?: string
}

export interface CreateUserRequest {
  email: string
  password: string
  name: string
  organization?: string
}

/** UpdateUserRequest — PUT. 폼이 두 필드를 모두 보유해 유실 없음 */
export interface UpdateUserRequest {
  name: string
  organization: string
}

export interface RoleResponse {
  id?: number
  name?: string
  description?: string | null
  permissions?: string[]
}

/** CreateRoleRequest — 생성·수정(PUT 전체 교체) 공용(DIFF-016) */
export interface RoleRequest {
  name: string
  description: string
}

export interface CreatePermissionRequest {
  resource: string
  action: string
  description?: string
}

const id = (value: string) => encodeURIComponent(value)

export function fetchUsers(signal?: AbortSignal) {
  return apiClient.get<UserResponse[]>(USERS, { signal })
}

export function fetchUser(userId: string, signal?: AbortSignal) {
  return apiClient.get<UserResponse>(`${USERS}/${id(userId)}`, { signal })
}

export function createUser(body: CreateUserRequest) {
  return apiClient.post<UserResponse>(USERS, { body })
}

export function updateUser(userId: string, body: UpdateUserRequest) {
  return apiClient.put<UserResponse>(`${USERS}/${id(userId)}`, { body })
}

export function changeUserStatus(userId: string, status: string) {
  return apiClient.patch<unknown>(`${USERS}/${id(userId)}/status`, { params: { status } })
}

export function deleteUser(userId: string) {
  return apiClient.delete<unknown>(`${USERS}/${id(userId)}`)
}

export function assignRole(userId: string, roleId: string) {
  return apiClient.post<unknown>(`${USERS}/${id(userId)}/roles/${id(roleId)}`)
}

export function removeRole(userId: string, roleId: string) {
  return apiClient.delete<unknown>(`${USERS}/${id(userId)}/roles/${id(roleId)}`)
}

export function fetchRoles(signal?: AbortSignal) {
  return apiClient.get<RoleResponse[]>(ROLES, { signal })
}

export function fetchRole(roleId: string, signal?: AbortSignal) {
  return apiClient.get<RoleResponse>(`${ROLES}/${id(roleId)}`, { signal })
}

export function createRole(body: RoleRequest) {
  return apiClient.post<RoleResponse>(ROLES, { body })
}

export function updateRole(roleId: string, body: RoleRequest) {
  return apiClient.put<RoleResponse>(`${ROLES}/${id(roleId)}`, { body })
}

export function deleteRole(roleId: string) {
  return apiClient.delete<unknown>(`${ROLES}/${id(roleId)}`)
}

/** ACCESS-API-UI-DIFF-004: 응답 data 가 `object` 로만 문서화 — unknown 으로 받아 mapper 가 허용 형태를 판정한다 */
export function fetchRolePermissions(roleId: string, signal?: AbortSignal) {
  return apiClient.get<unknown>(`${ROLES}/${id(roleId)}/permissions`, { signal })
}

export function addPermission(roleId: string, body: CreatePermissionRequest) {
  return apiClient.post<unknown>(`${ROLES}/${id(roleId)}/permissions`, { body })
}
