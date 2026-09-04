/**
 * 물리 자산 도메인 타입 (specs/020-physical-assets data-model.md).
 * 자산·자식 관계는 flat 목록의 parentId로 표현한다(top-level = parentId null).
 */

export interface PhysicalAssetClassification {
  major: string
  middle: string
  minor: string
  detail: string
}

export interface PhysicalAssetLocation {
  dataCenter: string
  rackLocation: string
  mountPoint: string
  /** 단위 크기 — min 0, unit 'U' */
  unitSize: number
}

export interface PhysicalAssetBusinessInfo {
  system: string
  businessName: string
  hostName: string
  serverName: string
}

export interface PhysicalAssetEquipmentInfo {
  dependency: string
  manufacturer: string
  modelName: string
  equipmentType: string
  serialNumber: string
  /** 전력량 — min 0 */
  power: number
  /** 설치일 'YYYY-MM-DD' — 유효 날짜만 저장(FR-016) */
  installedAt: string | null
}

export interface PhysicalAssetResourceInfo {
  modelName: string
  /** 클럭(GHz) — Select 옵션 값(스펙 명시 — research R-1c) */
  clockGhz: string
  sockets: number
  cores: number
  /** 총 코어 — 자동 계산 금지, 입력값 유지(Clarifications 17) */
  totalCores: number
  /** 메모리(GB) — Select 옵션 값 */
  memoryGb: string
}

export interface PhysicalAssetOsInfo {
  osVersion: string
  installedAt: string | null
}

export interface PhysicalAssetIp {
  ipType: string
  ipAddress: string
}

export interface PhysicalAssetRemark {
  item: string
  value: string
}

export interface PhysicalAssetStatusInfo {
  status: string
  remaining: string
  operationStartedAt: string | null
}

export interface PhysicalAsset {
  id: string
  /** 자산명(명칭) */
  name: string
  /** 상위자산 — null이면 top-level 행 */
  parentId: string | null
  /** 목록 '시스템 유형' 컬럼 — 폼에는 없어 편집 시 기존 값 유지 */
  systemType: string
  classification: PhysicalAssetClassification
  location: PhysicalAssetLocation
  business: PhysicalAssetBusinessInfo
  equipment: PhysicalAssetEquipmentInfo
  resource: PhysicalAssetResourceInfo
  os: PhysicalAssetOsInfo
  ips: PhysicalAssetIp[]
  status: PhysicalAssetStatusInfo
  remarks: PhysicalAssetRemark[]
}

/** 반복 행은 안정적인 client id를 가진다 — 배열 index key 금지(접근성·재정렬 안전). */
export interface IpDraftRow extends PhysicalAssetIp {
  clientId: string
}

export interface RemarkDraftRow extends PhysicalAssetRemark {
  clientId: string
}

/** 모달 폼 상태 — 추가/편집 공유(FR-012). */
export interface PhysicalAssetDraft {
  name: string
  parentId: string | null
  classification: PhysicalAssetClassification
  location: PhysicalAssetLocation
  business: PhysicalAssetBusinessInfo
  equipment: PhysicalAssetEquipmentInfo
  resource: PhysicalAssetResourceInfo
  os: PhysicalAssetOsInfo
  ips: IpDraftRow[]
  status: PhysicalAssetStatusInfo
  remarks: RemarkDraftRow[]
}
