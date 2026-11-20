/**
 * 3D 운영 정보 패널 모델 (specs/019 Phase 3, data-model.md §22~28).
 * 3D 장면 모델(rack3d.ts)과 분리된 계층 — three/R3F 를 알지 못한다.
 * 값은 전부 서버 응답에서 오며 추정·보간·기본값 생성을 하지 않는다(FR-063).
 */

/** 패널 3단계 선택 (FR-051·052). 3D 전용 — 2D 슬롯 클릭(Modal)과 독립이다. */
export type SelectedTarget =
  | { kind: 'none' }
  | { kind: 'rack'; rackId: number }
  | { kind: 'device'; rackId: number; unitId: number }

/** 장비 상태 4단계 — unknown = "미수집"(FR-055). 정상으로 간주하지 않는다. */
export type HealthLevel = 'normal' | 'warning' | 'critical' | 'unknown'

/**
 * 데이터 신선도 (data-model §23, research R-24).
 * fresh = 실시간(live=true) / stale = 서버 스냅샷(live=false) / unavailable = 값 없음 /
 * unknown = 값은 있으나 수집 시각을 서버가 주지 않음(권장 3값에 추가 — 없는 시각을 fresh 로 꾸미지 않는다).
 */
export type DataFreshness = 'fresh' | 'stale' | 'unavailable' | 'unknown'

/**
 * 값이 없는 이유 — 서버 응답으로 판정 가능한 것만 쓴다(RACK-LAYOUT-API-UI-DIFF-037, contract §2.4).
 * "센서 미지원"·"수집 전" 은 판정 원천이 없어 두지 않는다.
 */
export type UnavailableReason =
  | 'bmc-not-linked'
  | 'fetch-failed'
  | 'contract-error'
  | 'not-linked'
  | 'not-provided'

export type SectionStatus = 'idle' | 'loading' | 'success' | 'error' | 'unavailable'

export interface DeviceHealthReading {
  rackId: number
  unitId: number
  health: HealthLevel
  /** 서버 원문(unknown 일 때 병기) */
  rawHealth: string | null
  /** 전원 상태 원문 — health 판정에 쓰지 않는다 */
  powerState: string | null
  freshness: DataFreshness
  /** ISO 문자열. stale 이면 서버 스냅샷 시각 */
  collectedAt: string | null
  unavailableReason: UnavailableReason | null
}

export interface RackCapacitySummary {
  totalUnits: number
  /** 슬롯 집계(권위값) — RACK-LAYOUT-API-UI-DIFF-031 */
  usedUnits: number
  freeUnits: number
  /** totalUnits 0 → null("—") */
  occupancyPercent: number | null
  serverUsedUnits: number | null
  serverFreeUnits: number | null
  capacityMismatch: boolean
  /** Rack.powerCapacityKw(정격 용량, 서버 값). 0 은 0 — RACK-LAYOUT-API-UI-DIFF-032 */
  powerCapacityKw: number | null
  powerCapacityInvalid: boolean
}

export interface RackCompositionEntry {
  type: string
  label: string
  count: number
}

export interface RackCompositionSummary {
  deviceCount: number
  byType: RackCompositionEntry[]
  excludedUnitCount: number
}

export interface HealthCounts {
  normal: number
  warning: number
  critical: number
  unknown: number
  /** 조회 중 — 집계에 넣지 않고 별도 표기 */
  pending: number
}

/** 섹션 단위 결과 — 한 섹션의 실패가 다른 섹션·장면에 전파되지 않는다(FR-061). */
export interface SectionResult<T> {
  status: SectionStatus
  /** error 시 이전 성공값 유지(gpu-dashboard useWidgetQuery 선례) */
  data: T | null
  errorMessage: string | null
  unavailableReason: UnavailableReason | null
  lastSuccessAt: Date | null
  retry: () => void
}
