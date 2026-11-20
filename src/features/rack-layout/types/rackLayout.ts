/**
 * 랙실장도 도메인 타입 (specs/019-rack-layout data-model.md §10).
 * 값은 전부 백엔드 `랙실장도` API 응답에서 온다 — 이름·위치·높이를 파생·가공하지 않는다.
 */

/**
 * 색은 rackPresentation 의 매핑 1곳에서만 해석한다 — 데이터에 raw color 금지(Clarifications 18).
 * RACK-LAYOUT-API-UI-DIFF-011: 서버는 색을 주지 않고 `assetType` 만 준다. 매핑 밖 유형은 중립 'gray'.
 */
export type RackDeviceColorKey = 'green' | 'blue' | 'purple' | 'gray'

export interface RackDevice {
  /**
   * layout `units[].unitId` — 하드웨어 상세 경로 파라미터(자산 id 아님).
   * RACK-LAYOUT-API-UI-DIFF-003: 서버 식별자는 number 다.
   */
  unitId: number
  /** assetName 원문 — 한글 값이 올 수 있다(실측 "방화벽"). */
  name: string
  /** assetType 원문 — 의미 전달용이며 색상에 의존하지 않는다(FR-013). */
  type: string
  /**
   * 점유 시작 U — 1 = 랙 최하단(전 화면 단일 규칙).
   * RACK-LAYOUT-API-UI-DIFF-024: API 는 방향 정보를 주지 않으므로 데이터에서 추론하지 않고 이 규칙으로 고정한다.
   */
  startUnit: number
  /**
   * 점유 U 수(>= 1).
   * RACK-LAYOUT-API-UI-DIFF-010: 서버에 unitSize 가 없어 "연속 U + 동일 unitId" 병합으로 파생한다.
   * 다중 U 실측 데이터가 없어 이 규칙은 **미확정(백엔드 확인)** 이다.
   */
  unitSize: number
  colorKey: RackDeviceColorKey
  /** null 이면 BMC 미연동 — 상세는 200 + data 없음(DIFF-014). */
  bmcEndpointId: string | null
}

/** GET /api/v1/racks 의 랙 메타 — 필드명은 API 파라미터명과 1:1(RACK-LAYOUT-API-UI-DIFF-005). */
export interface RackSummary {
  id: number
  /** RACK-LAYOUT-API-UI-DIFF-002: 서버 name 그대로 표시한다(형식 가정·파싱 없음). */
  name: string
  /** 분류 — 독립 필터 */
  category: string
  /** 장소 — 종속 계층 1 */
  location: string
  floorNo: string
  zoneName: string
  rowNo: string
  positionNo: string
  /** RACK-LAYOUT-API-UI-DIFF-004: 42 하드코딩 대신 서버 값을 쓴다. */
  totalUnits: number
  /**
   * RACK-LAYOUT-API-UI-DIFF-032: 정격 전력 용량(kW, 서버 값). 0 은 0 으로 표시하고 소비 전력로 해석하지 않는다.
   * 누락은 null("미제공").
   */
  powerCapacityKw: number | null
}

export interface RackLayout {
  rack: RackSummary
  /** layout 응답 기준. units[] 길이와 다르면 units[] 길이가 권위값(DIFF-004). */
  totalUnits: number
  /** 범위·겹침 검증(sanitize)을 통과한 장비만 */
  devices: RackDevice[]
  /**
   * RACK-LAYOUT-API-UI-DIFF-023: 검증에서 제외된 이상 슬롯 수.
   * 0 초과면 랙에 경고를 표시한다 — 조용히 버리지 않는다.
   */
  excludedUnitCount: number
  /**
   * RACK-LAYOUT-API-UI-DIFF-031: layout 응답의 usedUnits/freeUnits 를 대조용으로 보존한다.
   * 표시 권위값은 슬롯 집계(rackOperationsSummary)이며 다르면 불일치로 표기한다. 누락은 null.
   */
  serverUsedUnits: number | null
  serverFreeUnits: number | null
  /** layout 응답의 powerCapacityKw(정격 용량) — 목록 값과 같은 의미, 누락은 null(DIFF-032). */
  powerCapacityKw: number | null
}

export interface RackUnitHardwareDetail {
  endpointId: string | null
  manufacturer: string | null
  model: string | null
  serialNumber: string | null
  hostName: string | null
  powerState: string | null
  health: string | null
  cpuModel: string | null
  cpuCount: number | null
  coreCount: number | null
  threadCount: number | null
  memoryGiB: number | null
}

export interface RackUnitHardware {
  /** true = BMC 실시간 조회 성공, false = 마지막 저장 스냅샷(DIFF-015). */
  live: boolean
  /** 스냅샷 수집 시각. 없으면 null — "수집 시각 미상"으로 표기한다. */
  collectedAt: string | null
  hardware: RackUnitHardwareDetail
}

/** 상세 Modal 이 여는 대상 — layout 원본 식별자를 그대로 전달한다. */
export interface SelectedRackUnit {
  rackId: number
  rackName: string
  unitId: number
  unit: number
  assetName: string
  /** assetType 원문 — 색만으로 의미를 전달하지 않도록 상세에 그대로 표기한다(DIFF-011). */
  assetType: string
}
