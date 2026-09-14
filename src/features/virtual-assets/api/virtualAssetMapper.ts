import type { VirtualServer, VirtualizationAsset } from '../types/virtualAsset'
import type { HostSummaryDto, HostVmDto } from './virtualAssetApi'

/**
 * 서버 DTO → 도메인 모델 (specs/021-virtual-assets/contracts/api-query-contract.md §4).
 * 값 없음은 `null`로 보존하고 기본값·추정값을 채우지 않는다(FR-028). 숫자 0은 0으로 유지한다.
 */

/** 응답 형식이 계약과 다를 때 — 빈 목록으로 감추지 않고 오류로 올린다(DIFF-015 contract 분류). */
export class MappingError extends Error {
  readonly field: string

  constructor(field: string) {
    super(`응답 형식을 해석할 수 없습니다: ${field}`)
    this.name = 'MappingError'
    this.field = field
  }
}

function asText(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

/** 숫자는 그대로(0 포함), 숫자가 아니면 null — 0을 null/'-'로 바꾸지 않는다. */
function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/**
 * VIRTUAL-ASSET-API-UI-DIFF-005: 배열 필드는 `null`(미지원)과 `[]`(값 없음)을 구분해 보존한다.
 * 배열이 아닌 값이 오면 계약 위반이므로 null이 아니라 MappingError.
 */
function asTextList(value: unknown, field: string): string[] | null {
  if (value === null || value === undefined) return null
  if (!Array.isArray(value)) throw new MappingError(field)
  return value.map((item) => (typeof item === 'string' ? item : String(item)))
}

function assertArray(raw: unknown, field: string): unknown[] {
  if (!Array.isArray(raw)) throw new MappingError(field)
  return raw
}

/**
 * VIRTUAL-ASSET-API-UI-DIFF-002: `hostId`만 필수 — 행 키·하위 조회 키라 없으면 펼침·조회가 불가능하다.
 * VIRTUAL-ASSET-API-UI-DIFF-004·006: `deployZone` 동명 유지, `vcore` → `vCore`.
 * VIRTUAL-ASSET-API-UI-DIFF-007: 메모리 3필드는 매핑하지 않는다.
 */
export function mapHost(dto: HostSummaryDto): VirtualizationAsset {
  const hostId = asText(dto.hostId)
  if (hostId === null || hostId.trim() === '') throw new MappingError('hostId')
  return {
    hostId,
    provider: asText(dto.provider),
    deployZone: asText(dto.deployZone),
    hostName: asText(dto.hostName),
    alias: asText(dto.alias),
    serialNumber: asText(dto.serialNumber),
    vmCount: asNumber(dto.vmCount),
    datastoreCount: asNumber(dto.datastoreCount),
    vCore: asNumber(dto.vcore),
    allocatedCore: asNumber(dto.allocatedCore),
  }
}

export function mapHosts(raw: unknown): VirtualizationAsset[] {
  return assertArray(raw, 'data').map((item) => mapHost(item as HostSummaryDto))
}

/**
 * VIRTUAL-ASSET-API-UI-DIFF-002: 행 키는 `vmId`, 없을 때만 `${hostId}#${index}`(호스트 범위 + 응답 순서). `vmName`으로 합치지 않는다.
 * VIRTUAL-ASSET-API-UI-DIFF-011: `status`는 원값 보존 — 라벨·색은 표시 계층(statusTone)이 정한다.
 */
export function mapVm(dto: HostVmDto, hostId: string, index: number): VirtualServer {
  const vmId = asText(dto.vmId)
  return {
    rowKey: vmId !== null && vmId !== '' ? vmId : `${hostId}#${index}`,
    vmId,
    name: asText(dto.vmName),
    alias: asText(dto.alias),
    statusRaw: asText(dto.status),
    ipAddresses: asTextList(dto.ipAddresses, 'ipAddresses'),
    cluster: asText(dto.cluster),
    datastores: asTextList(dto.datastores, 'datastores'),
  }
}

export function mapVms(raw: unknown, hostId: string): VirtualServer[] {
  return assertArray(raw, 'data').map((item, index) => mapVm(item as HostVmDto, hostId, index))
}
