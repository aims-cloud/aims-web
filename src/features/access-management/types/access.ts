/**
 * 권한 관리 화면 모델 (specs/027-permission-management/data-model.md §2~§4).
 * 서버 DTO는 api/accessApi.ts, 변환은 api/accessMapper.ts.
 */

/** UserResponse.status enum(ACTIVE·INACTIVE·PENDING). 그 외 값은 'unknown' + statusRaw 원문(DIFF-006). */
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'unknown'

export const USER_STATUS_VALUES: readonly Exclude<UserStatus, 'unknown'>[] = ['ACTIVE', 'INACTIVE', 'PENDING']

export interface UserViewModel {
  /** 정수 id의 문자열 — Table rowId·라우트 param·query key */
  id: string
  email: string
  name: string
  organization: string | null
  status: UserStatus
  statusRaw: string
  /** 역할명 배열(서버는 이름만 준다 — DIFF-003) */
  roles: string[]
  /** `YYYY-MM-DD HH:mm` 로컬 표기. 누락 시 null */
  createdAt: string | null
}

export interface RoleViewModel {
  id: string
  name: string
  description: string | null
  /** `리소스:액션` 문자열 원문 */
  permissions: string[]
  permissionCount: number
}

export interface PermissionViewModel {
  /** `resource:action` — 행 key */
  key: string
  resource: string
  action: string
  description: string | null
  id: string | null
}

/** 사용자 보유 역할명 ↔ 역할 목록 대응 결과(model/roleLookup.ts) */
export interface RoleAssignment {
  name: string
  role: RoleViewModel | null
  reason: 'missing' | 'duplicate' | null
}

export interface UserCreateFormValue {
  email: string
  password: string
  name: string
  organization: string
}

export interface UserEditFormValue {
  name: string
  organization: string
}

export interface RoleFormValue {
  name: string
  description: string
}

export interface PermissionFormValue {
  resource: string
  action: string
  description: string
}

/** null = 전체 컬럼 검색 */
export type UserSearchColumn = 'email' | 'name' | 'organization' | null
export type RoleSearchColumn = 'name' | 'description' | null
