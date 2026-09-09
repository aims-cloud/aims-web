import type { SubnetViewModel } from '../types/subnet'
import type { SubnetResponse } from './subnetApi'

/**
 * SubnetResponse → SubnetViewModel (specs/005-network-zone/data-model.md §Phase 2, 006 Phase 2에서 재사용).
 * 필수 구조(배열·id·zoneId·cidr·usedCount·totalHosts)만 검증하고 선택 필드는 관용한다.
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`서브넷 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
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

function stringOrEmpty(value: unknown, field: string): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

function requireNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || Number.isNaN(value)) throw new MappingError(field, '숫자 아님')
  return value
}

function optionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null) return undefined
  return requireNumber(value, field)
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** 005 DIFF-013과 동일 규칙: ISO → 로컬 `YYYY-MM-DD HH:mm:ss`, 파싱 불가 원문, 빈 값 '' */
function formatServerDateTime(value: string): string {
  if (value === '') return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/**
 * @param networkId 요청한 구역 id. 응답 zoneId가 다르면 그 행은 제외한다
 *   (NETWORK-ZONE-API-UI-DIFF-005·021: 서버가 알 수 없는 파라미터를 무시하고 전체를 줄 수 있어 교차 검증).
 */
export function mapSubnets(raw: SubnetResponse[] | undefined, networkId?: string): SubnetViewModel[] {
  if (!Array.isArray(raw)) throw new MappingError('subnets', '배열 아님')
  const mapped = raw.map((s, i) => {
    const field = `subnets[${i}]`
    if (typeof s !== 'object' || s === null) throw new MappingError(field, '객체 아님')
    const first = stringOrEmpty(s.ipRangeFirst, `${field}.ipRangeFirst`)
    const last = stringOrEmpty(s.ipRangeLast, `${field}.ipRangeLast`)
    const gateway = stringOrEmpty(s.gateway, `${field}.gateway`)
    const description = stringOrEmpty(s.description, `${field}.description`)
    return {
      id: requireId(s.id, `${field}.id`),
      zoneId: requireId(s.zoneId, `${field}.zoneId`),
      zoneName: stringOrEmpty(s.zoneName, `${field}.zoneName`),
      cidr: requireString(s.cidr, `${field}.cidr`),
      // NETWORK-ZONE-API-UI-DIFF-006: ViewModel ipRange 단일 문자열 ↔ ipRangeFirst/ipRangeLast → "first ~ last", 하나라도 없으면 '' ("-")
      ipRange: first !== '' && last !== '' ? `${first} ~ ${last}` : '',
      // NETWORK-ZONE-API-UI-DIFF-006: 사용/전체는 서버 usedCount/totalHosts만 사용(CIDR로 계산하지 않음). usagePercent는 서버 값 보존
      ipUsed: requireNumber(s.usedCount, `${field}.usedCount`),
      ipTotal: requireNumber(s.totalHosts, `${field}.totalHosts`),
      usagePercent: optionalNumber(s.usagePercent, `${field}.usagePercent`),
      gateway: gateway === '' ? null : gateway,
      description: description === '' ? null : description,
      creator: stringOrEmpty(s.createdBy, `${field}.createdBy`),
      updater: stringOrEmpty(s.updatedBy, `${field}.updatedBy`),
      createdAt: formatServerDateTime(stringOrEmpty(s.createdAt, `${field}.createdAt`)),
      updatedAt: formatServerDateTime(stringOrEmpty(s.updatedAt, `${field}.updatedAt`)),
    } satisfies SubnetViewModel
  })
  return networkId === undefined ? mapped : mapped.filter((subnet) => subnet.zoneId === networkId)
}
