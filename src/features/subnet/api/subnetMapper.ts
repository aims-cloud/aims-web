import type { SubnetFormValue, SubnetViewModel } from '../types/subnet'
import type { SubnetRequest, SubnetResponse } from './subnetApi'

/**
 * SubnetResponse → SubnetViewModel (specs/006-subnet/contracts/api-query-contract.md §4).
 * 필수 구조(배열·id·zoneId·cidr)만 검증하고 선택 필드는 관용한다 — Swagger가 required·nullable을 정의하지 않는다.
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

/** SUBNET-API-UI-DIFF-019: 미제공(undefined·null)은 null로 보존한다 — 0으로 바꾸지 않음. 숫자가 아닌 값만 오류 */
function numberOrNull(value: unknown, field: string): number | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'number' || Number.isNaN(value)) throw new MappingError(field, '숫자 아님')
  return value
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

/** SUBNET-API-UI-DIFF-003(005 DIFF-013 동일): ISO → 로컬 `YYYY-MM-DD HH:mm:ss`, 파싱 불가 원문, 빈 값 '' */
function formatServerDateTime(value: string): string {
  if (value === '') return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

export function mapSubnet(s: SubnetResponse | undefined, field = 'subnet'): SubnetViewModel {
  if (typeof s !== 'object' || s === null) throw new MappingError(field, '객체 아님')
  const first = stringOrEmpty(s.ipRangeFirst, `${field}.ipRangeFirst`)
  const last = stringOrEmpty(s.ipRangeLast, `${field}.ipRangeLast`)
  // SUBNET-API-UI-DIFF-013: 게이트웨이 null·''·생략의 서버 의미 미기재 → 모두 "-"로 관용
  const gateway = stringOrEmpty(s.gateway, `${field}.gateway`)
  const description = stringOrEmpty(s.description, `${field}.description`)
  return {
    id: requireId(s.id, `${field}.id`),
    zoneId: requireId(s.zoneId, `${field}.zoneId`),
    zoneName: stringOrEmpty(s.zoneName, `${field}.zoneName`),
    cidr: requireString(s.cidr, `${field}.cidr`),
    // SUBNET-API-UI-DIFF-019: 범위·사용·전체·이용률은 전부 서버 값. CIDR로 계산하지 않고 IPv6 등 주소 공간을 배열로 전개하지 않는다
    ipRange: first !== '' && last !== '' ? `${first} ~ ${last}` : '',
    ipUsed: numberOrNull(s.usedCount, `${field}.usedCount`),
    ipTotal: numberOrNull(s.totalHosts, `${field}.totalHosts`),
    usagePercent: numberOrNull(s.usagePercent, `${field}.usagePercent`) ?? undefined,
    gateway: gateway === '' ? null : gateway,
    description: description === '' ? null : description,
    creator: stringOrEmpty(s.createdBy, `${field}.createdBy`),
    updater: stringOrEmpty(s.updatedBy, `${field}.updatedBy`),
    createdAt: formatServerDateTime(stringOrEmpty(s.createdAt, `${field}.createdAt`)),
    updatedAt: formatServerDateTime(stringOrEmpty(s.updatedAt, `${field}.updatedAt`)),
  }
}

/**
 * @param zoneId 요청한 구역 id. 응답 zoneId가 다르면 그 행은 제외한다
 *   (NETWORK-ZONE-API-UI-DIFF-005·021 / SUBNET-API-UI-DIFF-004: 서버가 알 수 없는 파라미터를 무시하고 전체를 줄 수 있어 교차 검증).
 */
export function mapSubnets(raw: SubnetResponse[] | undefined, zoneId?: string): SubnetViewModel[] {
  if (!Array.isArray(raw)) throw new MappingError('subnets', '배열 아님')
  const mapped = raw.map((s, i) => mapSubnet(s, `subnets[${i}]`))
  return zoneId === undefined ? mapped : mapped.filter((subnet) => subnet.zoneId === zoneId)
}

/**
 * SubnetFormValue → SubnetRequest.
 * SUBNET-API-UI-DIFF-009: 클라이언트 검증은 존재 검증만(FR-017 유지). CIDR/IP 형식·prefix·중복·게이트웨이 범위는 서버 판정.
 * SUBNET-API-UI-DIFF-010: 편집 시 폼이 구역·CIDR을 잠가 현재값이 그대로 들어간다(전체 교체 유실 방지).
 */
export function toSubnetRequest(form: SubnetFormValue): SubnetRequest {
  if (form.zoneId === null || !/^\d+$/.test(form.zoneId)) throw new MappingError('form.zoneId', '구역 미선택')
  return {
    zoneId: Number(form.zoneId),
    cidr: form.cidr.trim(),
    gateway: form.gateway.trim(),
    description: form.description,
  }
}
