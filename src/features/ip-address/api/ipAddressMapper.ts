import { formatHistoryDateTime, type HistoryResponse } from '../../../shared/api/historyMapper'
import type { ActivityLogViewModel, IpAddressViewModel, ReserveIpInput } from '../types/ipAddress'
import type { IpRowResponse, ReserveIpRequest } from './ipAddressApi'

/**
 * IpRow → IpAddressViewModel (specs/007-ip-address/contracts/api-query-contract.md §4).
 * SUBNET-API-UI-DIFF-015: status `ALLOCATED→allocated`·`RESERVED→reserved`·그 외 `unknown`(원문 보존, 할당됨/예약됨 위장 금지);
 *   resourceType은 서버 값이 있으면 플랫폼 아이콘 키 'openstack' + 원문 종류(resourceKind), null → null;
 *   alias·portGroup·macAddress·description·resourceName·resourceId null → null("-").
 * IP-ADDRESS-API-UI-DIFF-003: createdBy/updatedBy 원문('openstack-sync' 포함), 일시 ISO → 로컬 `YYYY-MM-DD HH:mm:ss`.
 * IP-ADDRESS-API-UI-DIFF-004: portGroupId는 계약 없음 → null(이름만 표시).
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

/** 단건 매핑 — get_5·update_5 응답, 목록 항목 공용 */
export function mapIpRow(r: IpRowResponse | undefined, field = 'ip'): IpAddressViewModel {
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
}

export function mapIpRows(raw: IpRowResponse[] | undefined): IpAddressViewModel[] {
  if (!Array.isArray(raw)) throw new MappingError('ips', '배열 아님')
  return raw.map((r, i) => mapIpRow(r, `ips[${i}]`))
}

/**
 * 폼 → ReserveIpRequest.
 * IP-ADDRESS-API-UI-DIFF-009·010: 단일은 `ipEnd` 생략, 범위는 둘 다(계약 "단일 또는 범위(ipStart~ipEnd)"). `zoneId`는 요청에 없다.
 * IP-ADDRESS-API-UI-DIFF-014: 주소는 옥텟을 "."로 결합한 문자열 그대로 — 0~255·순서·상한·중복·서브넷 포함 검증은 서버 판정.
 *   범위를 IP 배열로 전개하지 않는다(요청은 시작·끝 2문자열).
 */
export function toReserveIpRequest(input: ReserveIpInput): ReserveIpRequest {
  const base = { subnetId: Number(input.subnetId), ipStart: input.ipStart.trim(), description: input.description }
  return input.kind === 'range' ? { ...base, ipEnd: input.ipEnd.trim() } : base
}

/**
 * HistoryRow → ActivityLogViewModel(Figma 8컬럼).
 * IP-ADDRESS-API-UI-DIFF-016: 사용자=performedBy, 접속 IP=clientIp, 작업=action, 내용=detail, 결과=result(원문·일반 텍스트),
 *   설명=대응 필드 없음(null → "-"), 시작/완료=startedAt/completedAt. 서브넷 단위 응답이라 ipAddressId는 ''. target은 비표시(원문 보존 안 함).
 */
export function mapIpHistories(raw: HistoryResponse[] | undefined): ActivityLogViewModel[] {
  if (!Array.isArray(raw)) throw new MappingError('histories', '배열 아님')
  return raw.map((r, i) => {
    const field = `histories[${i}]`
    if (typeof r !== 'object' || r === null) throw new MappingError(field, '객체 아님')
    return {
      id: requireId(r.id, `${field}.id`),
      ipAddressId: '',
      user: nullableText(r.performedBy, `${field}.performedBy`) ?? '',
      accessIp: nullableText(r.clientIp, `${field}.clientIp`),
      action: nullableText(r.action, `${field}.action`) ?? '',
      content: nullableText(r.detail, `${field}.detail`),
      result: nullableText(r.result, `${field}.result`),
      description: null,
      startedAt: formatHistoryDateTime(nullableText(r.startedAt, `${field}.startedAt`) ?? ''),
      finishedAt: formatHistoryDateTime(nullableText(r.completedAt, `${field}.completedAt`) ?? ''),
    }
  })
}
