import type { PermissionViewModel, RoleViewModel, UserStatus, UserViewModel } from '../types/access'
import type { RoleResponse, UserResponse } from './accessApi'

/**
 * DTO → ViewModel (specs/027-permission-management/data-model.md).
 * 필수 구조(배열·id·email/name)만 검증하고 선택 필드는 관용한다. 메시지에 값은 넣지 않는다.
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

function requireArray<T>(value: unknown, field: string): T[] {
  if (!Array.isArray(value)) throw new MappingError(field, '배열 아님')
  return value as T[]
}

function requireObject<T extends object>(value: unknown, field: string): T {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new MappingError(field, '객체 아님')
  return value as T
}

function requireId(value: unknown, field: string): string {
  if (typeof value !== 'number' || !Number.isInteger(value)) throw new MappingError(field, '정수 아님')
  return String(value)
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value === '') throw new MappingError(field, '문자열 아님')
  return value
}

function nullableText(value: unknown, field: string): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value === '' ? null : value
}

function stringArray(value: unknown, field: string): string[] {
  if (value === undefined || value === null) return []
  return requireArray<unknown>(value, field).map((item, i) => {
    if (typeof item !== 'string') throw new MappingError(`${field}[${i}]`, '문자열 아님')
    return item
  })
}

const STATUS_VALUES = new Set<string>(['ACTIVE', 'INACTIVE', 'PENDING'])

/** ACCESS-API-UI-DIFF-006: enum 외 값은 'unknown' + 원문 보존(ACTIVE 위장 금지) */
function toStatus(value: unknown, field: string): { status: UserStatus; statusRaw: string } {
  if (value === undefined || value === null) return { status: 'unknown', statusRaw: '' }
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  const upper = value.toUpperCase()
  return STATUS_VALUES.has(upper) ? { status: upper as UserStatus, statusRaw: value } : { status: 'unknown', statusRaw: value }
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** ISO date-time → 로컬 `YYYY-MM-DD HH:mm`. 파싱 불가 시 원문, 누락 시 null */
export function formatDateTime(value: unknown, field: string): string | null {
  const text = nullableText(value, field)
  if (text === null) return null
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) return text
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function mapUser(raw: unknown, field = 'user'): UserViewModel {
  const u = requireObject<UserResponse>(raw, field)
  const { status, statusRaw } = toStatus(u.status, `${field}.status`)
  return {
    id: requireId(u.id, `${field}.id`),
    email: requireString(u.email, `${field}.email`),
    name: requireString(u.name, `${field}.name`),
    organization: nullableText(u.organization, `${field}.organization`),
    status,
    statusRaw,
    roles: stringArray(u.roles, `${field}.roles`),
    createdAt: formatDateTime(u.createdAt, `${field}.createdAt`),
  }
}

export function mapUsers(raw: unknown): UserViewModel[] {
  return requireArray<unknown>(raw, 'users').map((u, i) => mapUser(u, `users[${i}]`))
}

export function mapRole(raw: unknown, field = 'role'): RoleViewModel {
  const r = requireObject<RoleResponse>(raw, field)
  const permissions = stringArray(r.permissions, `${field}.permissions`)
  return {
    id: requireId(r.id, `${field}.id`),
    name: requireString(r.name, `${field}.name`),
    description: nullableText(r.description, `${field}.description`),
    permissions,
    permissionCount: permissions.length,
  }
}

export function mapRoles(raw: unknown): RoleViewModel[] {
  return requireArray<unknown>(raw, 'roles').map((r, i) => mapRole(r, `roles[${i}]`))
}

/**
 * 역할 상세 `permissions` 문자열(`리소스:액션` — Swagger example) → 표시 행.
 * 형식은 example 일 뿐 보장이 없으므로 관대하게 분해한다(analyze U2): `:` 없으면 resource=원문, action='-'.
 */
export function parsePermissionKey(value: string): PermissionViewModel {
  const idx = value.indexOf(':')
  const resource = idx === -1 ? value : value.slice(0, idx)
  const action = idx === -1 ? '-' : value.slice(idx + 1)
  return { key: value, resource, action, description: null, id: null }
}

/**
 * ACCESS-API-UI-DIFF-004: GET /roles/{id}/permissions 의 data 는 미문서(object).
 * 허용 형태 ① `{resource, action, description?, id?}` 객체 배열 ② `리소스:액션` 문자열 배열. 그 외 → MappingError(추측 표시 금지).
 * 실측 후 실제 형태 하나만 남긴다(research R-01).
 */
export function mapPermissions(raw: unknown): PermissionViewModel[] {
  const items = requireArray<unknown>(raw, 'permissions')
  return items.map((item, i) => {
    const field = `permissions[${i}]`
    if (typeof item === 'string') return parsePermissionKey(item)
    const p = requireObject<Record<string, unknown>>(item, field)
    const resource = requireString(p.resource, `${field}.resource`)
    const action = requireString(p.action, `${field}.action`)
    const id = typeof p.id === 'number' && Number.isInteger(p.id) ? String(p.id) : null
    return { key: `${resource}:${action}`, resource, action, description: nullableText(p.description, `${field}.description`), id }
  })
}
