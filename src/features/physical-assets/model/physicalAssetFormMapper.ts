import type {
  IpDraftRow,
  PhysicalAsset,
  PhysicalAssetDraft,
  RemarkDraftRow,
} from '../types/physicalAsset'

/**
 * 폼 Draft ↔ 자산 변환 (specs/020 data-model §5).
 * 반복 행 client id는 모듈 카운터로 발급한다 — Math.random 금지(FR-018),
 * React key로 배열 index를 쓰지 않기 위한 안정 식별자.
 */

/** 폼 Select 최소 fixture 옵션 (Clarifications — 전체 체계 임의 생성 금지) */
export const CLASSIFICATION_MAJOR_OPTIONS = ['서버', '네트워크', '스토리지'] as const
export const CLOCK_GHZ_OPTIONS = ['2.0', '2.4', '3.0'] as const
export const MEMORY_GB_OPTIONS = ['32', '64', '128'] as const

let rowCounter = 0

function nextClientId(prefix: string): string {
  rowCounter += 1
  return `${prefix}-${rowCounter}`
}

export function emptyIpRow(): IpDraftRow {
  return { clientId: nextClientId('ip'), ipType: '', ipAddress: '' }
}

export function emptyRemarkRow(): RemarkDraftRow {
  return { clientId: nextClientId('remark'), item: '', value: '' }
}

/** 'YYYY-MM-DD' ↔ DateField DateValue 변환 — 유효 날짜만 저장(FR-016). */
export function toDateValue(text: string | null): Date | null {
  if (text === null) return null
  const date = new Date(`${text}T00:00:00`)
  return Number.isNaN(date.getTime()) ? null : date
}

export function toDateText(date: Date | null): string | null {
  if (date === null) return null
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 빈 생성 폼 — IP·비고 각 1행(FR-015), 숫자 0, 날짜 null. */
export function emptyDraft(): PhysicalAssetDraft {
  return {
    name: '',
    parentId: null,
    classification: { major: '', middle: '', minor: '', detail: '' },
    location: { dataCenter: '', rackLocation: '', mountPoint: '', unitSize: 0 },
    business: { system: '', businessName: '', hostName: '', serverName: '' },
    equipment: {
      dependency: '',
      manufacturer: '',
      modelName: '',
      equipmentType: '',
      serialNumber: '',
      power: 0,
      installedAt: null,
    },
    resource: { modelName: '', clockGhz: '', sockets: 0, cores: 0, totalCores: 0, memoryGb: '' },
    os: { osVersion: '', installedAt: null },
    ips: [emptyIpRow()],
    status: { status: '', remaining: '', operationStartedAt: null },
    remarks: [emptyRemarkRow()],
  }
}

/** 편집 초기값 — 저장된 반복 행에 client id를 부여하고 행이 없으면 빈 1행. */
export function draftFromAsset(asset: PhysicalAsset): PhysicalAssetDraft {
  const ips = asset.ips.map((ip) => ({ ...ip, clientId: nextClientId('ip') }))
  const remarks = asset.remarks.map((remark) => ({ ...remark, clientId: nextClientId('remark') }))
  return {
    name: asset.name,
    parentId: asset.parentId,
    classification: { ...asset.classification },
    location: { ...asset.location },
    business: { ...asset.business },
    equipment: { ...asset.equipment },
    resource: { ...asset.resource },
    os: { ...asset.os },
    ips: ips.length > 0 ? ips : [emptyIpRow()],
    status: { ...asset.status },
    remarks: remarks.length > 0 ? remarks : [emptyRemarkRow()],
  }
}

function isIpRowEmpty(row: IpDraftRow): boolean {
  return row.ipType.trim() === '' && row.ipAddress.trim() === ''
}

function isRemarkRowEmpty(row: RemarkDraftRow): boolean {
  return row.item.trim() === '' && row.value.trim() === ''
}

/**
 * 저장 변환 — 완전히 빈 IP·비고 행은 저장 모델에서 제외한다(FR-015).
 * 편집(base 존재) 시 id·systemType을 유지하고, 생성 시 systemType은 기본값.
 */
export function assetFromDraft(
  draft: PhysicalAssetDraft,
  base?: Pick<PhysicalAsset, 'id' | 'systemType'>,
): Omit<PhysicalAsset, 'id'> & { id?: string } {
  return {
    ...(base !== undefined && { id: base.id }),
    name: draft.name.trim(),
    parentId: draft.parentId,
    systemType: base?.systemType ?? '정보계시스템',
    classification: { ...draft.classification },
    location: { ...draft.location },
    business: { ...draft.business },
    equipment: { ...draft.equipment },
    resource: { ...draft.resource },
    os: { ...draft.os },
    ips: draft.ips
      .filter((row) => !isIpRowEmpty(row))
      .map(({ ipType, ipAddress }) => ({ ipType, ipAddress })),
    status: { ...draft.status },
    remarks: draft.remarks
      .filter((row) => !isRemarkRowEmpty(row))
      .map(({ item, value }) => ({ item, value })),
  }
}
