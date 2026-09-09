import type { IpAddressViewModel } from '../types/ipAddress'
import type { IpRowResponse } from './ipAddressApi'

/**
 * IpRow → IpAddressViewModel (specs/006-subnet/contracts/api-query-contract.md §4, 007 Phase 2에서 재사용).
 * SUBNET-API-UI-DIFF-015: status `ALLOCATED→allocated`·`RESERVED→reserved`·그 외 `unknown`(원문 보존, 위장 금지);
 *   resourceType은 서버 값이 있으면 플랫폼 아이콘 키 'openstack' + 원문 종류(resourceKind), null → null;
 *   alias·portGroup·macAddress·description·resourceName·resourceId null → null("-"); portGroupId는 계약 없음 → null.
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`IP 주소 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

function requireId(value: unknown, field: string): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new MappingError(field, '정수 아님')
  return String(value)
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value === '') throw new MappingError(field, '문자열 아님')
  return value
}

function nullableText(value: unknown, field: string): string | null {
  if (value === undefined || value === null || value === '') return null
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function formatServerDateTime(value: string | null): string {
  if (value === null) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function toStatus(raw: string): IpAddressViewModel['status'] {
  switch (raw.toUpperCase()) {
    case 'ALLOCATED':
      return 'allocated'
    case 'RESERVED':
      return 'reserved'
    default:
      return 'unknown'
  }
}

export function mapIpRows(raw: IpRowResponse[] | undefined): IpAddressViewModel[] {
  if (!Array.isArray(raw)) throw new MappingError('ips', '배열 아님')
  return raw.map((r, i) => {
    const field = `ips[${i}]`
    if (typeof r !== 'object' || r === null) throw new MappingError(field, '객체 아님')
    const statusRaw = nullableText(r.status, `${field}.status`) ?? ''
    const resourceKind = nullableText(r.resourceType, `${field}.resourceType`)
    return {
      id: requireId(r.id, `${field}.id`),
      subnetId: requireId(r.subnetId, `${field}.subnetId`),
      subnetCidr: nullableText(r.cidr, `${field}.cidr`) ?? '',
      zoneId: requireId(r.zoneId, `${field}.zoneId`),
      zoneName: nullableText(r.zoneName, `${field}.zoneName`) ?? '',
      ip: requireString(r.ipAddress, `${field}.ipAddress`),
      status: toStatus(statusRaw),
      statusRaw,
      macAddress: nullableText(r.macAddress, `${field}.macAddress`),
      resourceType: resourceKind === null ? null : 'openstack',
      resourceKind,
      resourceName: nullableText(r.resourceName, `${field}.resourceName`),
      resourceId: nullableText(r.resourceId, `${field}.resourceId`),
      alias: nullableText(r.alias, `${field}.alias`),
      portGroup: nullableText(r.portGroup, `${field}.portGroup`),
      portGroupId: null,
      description: nullableText(r.description, `${field}.description`),
      creator: nullableText(r.createdBy, `${field}.createdBy`) ?? '',
      updater: nullableText(r.updatedBy, `${field}.updatedBy`) ?? '',
      createdAt: formatServerDateTime(nullableText(r.createdAt, `${field}.createdAt`)),
      updatedAt: formatServerDateTime(nullableText(r.updatedAt, `${field}.updatedAt`)),
    }
  })
}
