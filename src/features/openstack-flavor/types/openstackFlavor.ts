/**
 * Openstack 컴퓨트 > 사양(flavor) 도메인 타입 (specs/029-openstack-flavor/data-model.md §1).
 * 접두어 `OsFlavor`로 028 `OsServer*`·CMP 타입과 구분한다. 다른 feature를 import하지 않는다(FR-004).
 * 숫자는 원시 단위로 저장하고(Memory MB·디스크 GB) 표시 규칙은 openstackFlavorPresentation.ts가 담당한다(R-08).
 */

export interface OsFlavor {
  /** 결정적 UUID — 상세 경로 파라미터 그대로 사용(R-13) */
  id: string
  deploymentZone: string
  /** 검색 대상(R-05) */
  name: string
  vcpus: number
  /** MB 정수. 1024 배수면 "N GB", 아니면 "N MB"로 표시 */
  memoryMb: number
  /** 디스크 총계 = 루트 디스크(GB). Ephemeral·Swap과의 합이 아니다(R-09) */
  rootDiskGb: number
  ephemeralDiskGb: number
  swapDiskGb: number
  rxTxFactor: number
  isPublic: boolean
}

/** 행위 이력 행 — 이 단계에서는 타입만 정의하고 fixture 값은 두지 않는다(FR-041, R-04). */
export interface OsFlavorHistory {
  id: string
  flavorId: string
  user: string
  clientIp: string
  operation: string
  content: string
  /** 값 집합은 API 연동 시 Swagger 기준으로 확정 */
  result: string
  description: string | null
  createdAt: string
  completedAt: string | null
}

export type OsFlavorDetailTabId = 'detail' | 'history'

/** defined: 데이터까지 그려짐 / headerOnly: 컬럼 헤더만(행 없음) */
export type OsFlavorDetailTabDefinition = 'defined' | 'headerOnly'
