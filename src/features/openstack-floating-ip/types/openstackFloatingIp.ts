/**
 * Openstack 네트워크 > 유동 IP 도메인 타입 (specs/032-openstack-floating-ip/data-model.md §1).
 * 접두어 `OsFloatingIp*`로 028 `OsServer*`·029 `OsFlavor*`·030 `OsImage*`·031 `OsSecurityGroup*`·CMP 타입과 구분한다.
 * 다른 feature를 import하지 않는다(FR-004, repository-contract C-6).
 * 상태 집합·Badge 색은 clarify 세션(2026-10-12)에서 확정했다(FIP-DIFF-004). API 연동 시 Swagger 기준으로 재확정한다.
 */

/** Figma에는 "Down"만 있다. Active·Error는 OpenStack 유동 IP 상태 집합에서 가져온 fixture 검증용(clarify 확정). */
export type OsFloatingIpStatus = 'Active' | 'Down' | 'Error'

export interface OsFloatingIp {
  /** 결정적 UUID(`-8003-`) — 상세 경로 파라미터 그대로 사용(R-14). IP 주소가 아닌 ID로 조회한다 */
  id: string
  deploymentZone: string
  /** 외부 네트워크 이름(소문자 원문). Figma "Pool" */
  pool: string
  /** fixture 내 유일. 목록 검색 대상(R-03). 목록·상세가 같은 값을 쓴다(FIP-DIFF-002) */
  ipAddress: string
  /** 포트에 연결된 경우에만 존재 — `status === 'Active'` ⇔ non-null (R-09, FR-063). null → "-" */
  fixedIpAddress: string | null
  status: OsFloatingIpStatus
  /** null → "-" */
  description: string | null
}

export type OsHistoryResult = '성공' | '실패' | '진행 중'

/** 행위 이력 — 유동 IP ID를 targetId로 갖는 샘플 행(R-07, FIP-DIFF-012). 과거 기록 샘플이며 현재 동작 실행을 뜻하지 않는다. */
export interface OsFloatingIpHistory {
  /** 결정적 UUID(`-8023-`) */
  id: string
  /** OsFloatingIp.id 참조 */
  targetId: string
  /** `fixture-user-NN` */
  user: string
  /** RFC 5737 문서용 대역 */
  clientIp: string
  operation: string
  content: string
  result: OsHistoryResult
  description: string | null
  /** `YYYY-MM-DD HH:mm:ss` 고정 문자열 */
  createdAt: string
  completedAt: string | null
}

export type OsFloatingIpDetailTabId = 'detail' | 'history'
