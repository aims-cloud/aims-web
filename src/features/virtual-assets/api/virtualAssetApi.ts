import { apiClient } from '../../../shared/api'

/**
 * 가상화 자산 API (태그 `자산 관리`, specs/021-virtual-assets/contracts/api-contract.md).
 *
 * VIRTUAL-ASSET-API-UI-DIFF-001: fixture repository ↔ 실서버 2단 조회(호스트 목록 → 호스트별 VM) → 공통 apiClient만 사용.
 *   API 실패 시 fixture fallback 없음.
 * VIRTUAL-ASSET-API-UI-DIFF-012: 두 endpoint 모두 query parameter가 없고 응답이 평탄 배열(Page 아님) → 검색·정렬·페이지
 *   파라미터를 추가하지 않는다(클라이언트 처리).
 * VIRTUAL-ASSET-API-UI-DIFF-019: Bearer 주입·envelope 해제·인증 실패 재시도는 공통 client 책임 — 여기서 토큰·헤더를 다루지 않는다.
 */

/** HostSummary — Swagger에 required·nullable 표기가 없어 전 필드 optional. 서버 키 그대로. */
export interface HostSummaryDto {
  deployZone?: string | null
  provider?: string | null
  hostId?: string | null
  hostName?: string | null
  alias?: string | null
  serialNumber?: string | null
  vmCount?: number | null
  datastoreCount?: number | null
  /** VIRTUAL-ASSET-API-UI-DIFF-006: 서버 키는 소문자 `vcore` — UI 필드 `vCore`로 mapper가 변환 */
  vcore?: number | null
  allocatedCore?: number | null
  // VIRTUAL-ASSET-API-UI-DIFF-007: 메모리 3필드는 응답에 있으나 Figma 컬럼이 없어 매핑하지 않는다(선언만 유지, 다른 값 추정 금지).
  memoryTotalMb?: number | null
  memoryUsedMb?: number | null
  memoryFreeMb?: number | null
}

/** HostVm — 전 필드 optional. `status`는 OpenStack 원값. */
export interface HostVmDto {
  vmId?: string | null
  vmName?: string | null
  alias?: string | null
  status?: string | null
  ipAddresses?: string[] | null
  cluster?: string | null
  datastores?: string[] | null
}

const BASE = '/api/v1/assets/virtual/hosts'

/** GET /assets/virtual/hosts — 전체 호스트 목록(파라미터 없음). */
export function fetchVirtualHosts(signal?: AbortSignal) {
  return apiClient.get<HostSummaryDto[]>(BASE, { signal })
}

/**
 * GET /assets/virtual/hosts/{hostId}/vms — 해당 호스트의 VM 목록.
 * VIRTUAL-ASSET-API-UI-DIFF-016: path segment 인코딩 규칙이 계약에 없어 encodeURIComponent를 적용한다. `/`가 포함된 hostId는
 *   서버가 400(HTML)을 반환하며(실측) 현재 provider에서는 발생하지 않는다 — 우회를 구현하지 않고 조회 오류로 표시한다.
 * hostName·행 index를 대신 전달하지 않는다(DIFF-002).
 */
export function fetchHostVms(hostId: string, signal?: AbortSignal) {
  return apiClient.get<HostVmDto[]>(`${BASE}/${encodeURIComponent(hostId)}/vms`, { signal })
}
