import { apiClient } from '../../../shared/api'

/**
 * 랙실장도 API DTO + fetch (specs/019-rack-layout/contracts/api-contract.md).
 * Swagger 태그 `랙실장도`(2026-09-17 실측). 태그의 전체 endpoint 는 아래 GET 3종뿐이며
 * 쓰기·PDF·옵션 조회·일괄 layout endpoint 는 존재하지 않는다.
 *
 * Swagger 에 required 표기가 없어 DTO 필드는 전부 optional 로 두고 검증은 mapper 가 한다.
 * 인증 헤더·base URL·envelope 언래핑·401/403 갱신 재시도는 023 공통 apiClient 담당이다.
 */

const BASE = '/api/v1/racks'

/** GET /api/v1/racks 의 Rack (api-contract §1). */
export interface RackResponse {
  id?: number
  name?: string
  /** RACK-LAYOUT-API-UI-DIFF-007: 화면 요소·MDC 목록 API 가 없어 필터·표시에 사용하지 않는다. */
  mdcId?: string
  totalUnits?: number
  /** RACK-LAYOUT-API-UI-DIFF-012 → 032 개정: 정격 전력 용량(kW). Phase 3 운영 패널에 "서버 값" 으로 표시한다. */
  powerCapacityKw?: number
  category?: string
  location?: string
  floorNo?: string
  zoneName?: string
  rowNo?: string
  positionNo?: string
  /** RACK-LAYOUT-API-UI-DIFF-012: 미렌더. */
  createdAt?: string
}

/**
 * RACK-LAYOUT-API-UI-DIFF-009: Swagger 응답이 `ApiResponseMapStringObject`(무형식)라
 * 문서만으로 계약을 확정할 수 없다. 2026-09-17 실측 형태를 계약으로 채택하고
 * mapper 에 런타임 검증을 둔다(불일치는 MappingError 로 노출, 빈 데이터 위장 금지).
 */
export interface RackLayoutUnitResponse {
  unit?: number
  occupied?: boolean
  /** 실장 슬롯 식별자 — 하드웨어 상세 경로 파라미터. 자산 id 가 아니다. 미점유 시 없음. */
  unitId?: number
  assetName?: string
  /**
   * RACK-LAYOUT-API-UI-DIFF-011: 자유 문자열로 다룬다.
   * 실측값(SERVER·GPU_SERVER·STORAGE·NAS·FIREWALL)이 `Asset.type` enum 을 벗어난다.
   */
  assetType?: string
  /** null 이면 BMC 미연동 — 하드웨어 상세가 data 없이 200 으로 온다(DIFF-014). */
  bmcEndpointId?: string | null
}

export interface RackLayoutResponse {
  rackId?: number
  name?: string
  totalUnits?: number
  /** RACK-LAYOUT-API-UI-DIFF-012 → 031 개정: 운영 패널 용량 대조용으로 보존(권위값은 슬롯 집계). */
  usedUnits?: number
  freeUnits?: number
  /** RACK-LAYOUT-API-UI-DIFF-032: 정격 용량(kW) — 실측(09-17) 0.0. */
  powerCapacityKw?: number
  /**
   * RACK-LAYOUT-API-UI-DIFF-012/021: 목록 응답의 위치 필드와 중복이고 3D 좌표가 아니다.
   * 이 값으로 3D 배치를 만들지 않는다.
   */
  placement?: Record<string, unknown>
  units?: RackLayoutUnitResponse[]
}

/** RACK-LAYOUT-API-UI-DIFF-016: 수치 필드 null 실측(coreCount) — 전부 nullable 로 다룬다. */
export interface RedfishSystemResponse {
  endpointId?: string | null
  manufacturer?: string | null
  model?: string | null
  serialNumber?: string | null
  hostName?: string | null
  powerState?: string | null
  health?: string | null
  cpuModel?: string | null
  cpuCount?: number | null
  coreCount?: number | null
  threadCount?: number | null
  memoryGiB?: number | null
}

export interface UnitHardwareResponse {
  live?: boolean
  collectedAt?: string | null
  hardware?: RedfishSystemResponse
}

/**
 * RACK-LAYOUT-API-UI-DIFF-006: 이번 단계는 서버 필터 파라미터
 * (category·location·floorNo·zoneName·rowNo·positionNo·mdcId)를 사용하지 않는다.
 * 옵션·계층 조회 endpoint 가 없어 옵션을 만들려면 무필터 전체 목록이 필요하고,
 * 장비명 검색도 클라이언트 처리라 두 경로가 갈리지 않게 한다.
 * 전환 조건(랙 수 증가·서버 옵션/keyword API 제공)은 api-ui-differences.md 참조.
 */
export function fetchRacks(signal?: AbortSignal) {
  return apiClient.get<RackResponse[]>(BASE, { signal })
}

export function fetchRackLayout(rackId: number, signal?: AbortSignal) {
  return apiClient.get<RackLayoutResponse>(`${BASE}/${rackId}/layout`, { signal })
}

/**
 * RACK-LAYOUT-API-UI-DIFF-014: BMC 미연동 장비는 200 + data 없음 → `undefined` 를 반환한다.
 * 이는 오류가 아니라 정상 상태다. 404 는 ApiError 로 throw 된다.
 */
export function fetchUnitHardware(rackId: number, unitId: number, signal?: AbortSignal) {
  return apiClient.get<UnitHardwareResponse | undefined>(`${BASE}/${rackId}/units/${unitId}/hardware`, { signal })
}
