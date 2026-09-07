/** 분류 — 툴바 분류 Select 옵션 값. 라벨은 CATEGORY_LABELS 참조(specs/021 data-model §1). */
export type VirtualizationAssetCategory = 'server' | 'desktop'

/** 하위 가상서버 시스템 상태 — Badge 색 매핑 대상(research D-5). */
export type VirtualServerSystemStatus = 'active' | 'inactive' | 'error'

/** 펼침 영역 한 행 (specs/021 data-model §2). */
export interface VirtualServer {
  id: string
  name: string
  alias: string
  systemStatus: VirtualServerSystemStatus
  /** 셀에서는 쉼표 구분으로 표시한다(FR-017). */
  ipAddresses: string[]
  cluster: string
  /** 셀에서는 쉼표 구분으로 표시한다(FR-017). */
  datastores: string[]
}

/** 상위 테이블 한 행 (specs/021 data-model §3). */
export interface VirtualizationAsset {
  id: string
  category: VirtualizationAssetCategory
  deploymentDomain: string
  hostName: string
  alias: string
  serialNumber: string
  /** 항상 virtualServers.length와 같다(FR-022) — fixture에서 파생 생성. */
  virtualServerCount: number
  datastoreCount: number
  vCore: number
  allocatedCore: number
  /** 길이 0이면 확장 버튼이 표시되지 않는다(FR-014). */
  virtualServers: VirtualServer[]
}
