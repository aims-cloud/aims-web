import type { NetworkZoneViewModel, ZoneHistoryViewModel, ZoneInterfaceViewModel } from '../types/networkZone'
import type { HistoryResponse, InterfaceResponse, ZoneResponse } from './networkZoneApi'

/**
 * DTO → ViewModel mapper (specs/005-network-zone/data-model.md §Phase 2).
 * 필수 구조(배열·id·name)만 검증하고 선택 필드는 관용한다 — Swagger가 키를 정의하지 않아
 * 실측에서 보지 못한 null·생략을 오류로 만들지 않는다. 메시지에 값은 넣지 않는다.
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`네트워크 구역 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

export function requireArray<T>(value: unknown, field: string): T[] {
  if (!Array.isArray(value)) throw new MappingError(field, '배열 아님')
  return value as T[]
}

function requireObject<T extends object>(value: unknown, field: string): T {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new MappingError(field, '객체 아님')
  return value as T
}

// NETWORK-ZONE-API-UI-DIFF-011: fixture `zone-01` ↔ 서버 정수 id → String(id)를 라우트·query key에 사용
export function requireId(value: unknown, field: string): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new MappingError(field, '정수 아님')
  return String(value)
}

export function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value === '') throw new MappingError(field, '문자열 아님')
  return value
}

export function stringOrEmpty(value: unknown, field: string): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

/** undefined · null · '' 모두 "-" 표시 대상(null)으로 정규화 — DIFF-001 관용 규칙 */
export function nullableText(value: unknown, field: string): string | null {
  const text = stringOrEmpty(value, field)
  return text === '' ? null : text
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** NETWORK-ZONE-API-UI-DIFF-013: ISO-8601 UTC ↔ FR-004 `YYYY-MM-DD HH:mm:ss` → 로컬 변환, 파싱 불가 시 원문, 빈 값 '' */
export function formatServerDateTime(value: string): string {
  if (value === '') return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function mapZone(raw: ZoneResponse | undefined, field = 'zone'): NetworkZoneViewModel {
  const z = requireObject<ZoneResponse>(raw, field)
  return {
    id: requireId(z.id, `${field}.id`),
    name: requireString(z.name, `${field}.name`),
    description: nullableText(z.description, `${field}.description`),
    creator: stringOrEmpty(z.createdBy, `${field}.createdBy`),
    updater: stringOrEmpty(z.updatedBy, `${field}.updatedBy`),
    createdAt: formatServerDateTime(stringOrEmpty(z.createdAt, `${field}.createdAt`)),
    updatedAt: formatServerDateTime(stringOrEmpty(z.updatedAt, `${field}.updatedAt`)),
    // NETWORK-ZONE-API-UI-DIFF-017: subnetCount·interfaceCount는 Figma에 없어 매핑하지 않는다
  }
}

export function mapZones(raw: ZoneResponse[] | undefined): NetworkZoneViewModel[] {
  return requireArray<ZoneResponse>(raw, 'zones').map((z, i) => mapZone(z, `zones[${i}]`))
}

// NETWORK-ZONE-API-UI-DIFF-009: 실측 키 {id,deployZone,networkName,openstackNetworkId,datacenter(null 가능)}
export function mapInterfaces(raw: InterfaceResponse[] | undefined): ZoneInterfaceViewModel[] {
  return requireArray<InterfaceResponse>(raw, 'interfaces').map((it, i) => {
    const field = `interfaces[${i}]`
    const item = requireObject<InterfaceResponse>(it, field)
    return {
      id: requireId(item.id, `${field}.id`),
      deploymentZone: stringOrEmpty(item.deployZone, `${field}.deployZone`),
      networkName: stringOrEmpty(item.networkName, `${field}.networkName`),
      openstackNetworkId: stringOrEmpty(item.openstackNetworkId, `${field}.openstackNetworkId`),
      datacenter: nullableText(item.datacenter, `${field}.datacenter`),
    }
  })
}

// NETWORK-ZONE-API-UI-DIFF-004: HistoryRow 8필드 → 임시 표. enum 미기재 필드는 원문 보존, 일시는 DIFF-013 규칙
export function mapHistories(raw: HistoryResponse[] | undefined): ZoneHistoryViewModel[] {
  return requireArray<HistoryResponse>(raw, 'histories').map((it, i) => {
    const field = `histories[${i}]`
    const h = requireObject<HistoryResponse>(it, field)
    return {
      id: requireId(h.id, `${field}.id`),
      performedBy: stringOrEmpty(h.performedBy, `${field}.performedBy`),
      clientIp: stringOrEmpty(h.clientIp, `${field}.clientIp`),
      target: stringOrEmpty(h.target, `${field}.target`),
      action: stringOrEmpty(h.action, `${field}.action`),
      result: stringOrEmpty(h.result, `${field}.result`),
      detail: stringOrEmpty(h.detail, `${field}.detail`),
      startedAt: formatServerDateTime(stringOrEmpty(h.startedAt, `${field}.startedAt`)),
      completedAt: formatServerDateTime(stringOrEmpty(h.completedAt, `${field}.completedAt`)),
    }
  })
}
