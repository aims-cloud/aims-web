/**
 * Openstack 컴퓨트 > 이미지 도메인 타입 (specs/030-openstack-image/data-model.md §1).
 * 접두어 `OsImage`로 028 `OsServer*`·029 `OsFlavor*`·CMP 타입과 구분한다. 다른 feature를 import하지 않는다(FR-004).
 * 값 집합은 clarify 세션(2026-10-02)에서 확정한 범위다 — 상태 4종·가시성 2종(spec DIFF-006·007).
 * 크기는 MB 정수로 저장하고 표시 규칙은 openstackImagePresentation.ts가 담당한다(R-08).
 * 행위 이력 타입은 Figma에 없으므로 정의하지 않는다(plan D-6).
 */

export type OsImageStatus = 'Active' | 'Queued' | 'Saving' | 'Deactivated'

export type OsImageVisibility = 'public' | 'private'

/** Figma에는 qcow2만 있다. 나머지는 정렬 검증용 [제안](R-09) — API 연동 시 Swagger enum으로 재확정 */
export type OsImageDiskFormat = 'qcow2' | 'raw' | 'iso' | 'vmdk'

export interface OsImage {
  /** 결정적 UUID — 상세 경로 파라미터 그대로 사용(R-13). 029와 구분하기 위해 `-8001-` 세그먼트 */
  id: string
  deploymentZone: string
  /** 검색 대상(R-03). 60자를 넘을 수 있다(R-10) */
  name: string
  status: OsImageStatus
  diskFormat: OsImageDiskFormat
  /** MB 정수. 1024 배수면 "N GB", 아니면 "N MB"로 표시 */
  sizeMb: number
  visibility: OsImageVisibility
  isProtected: boolean
}

export type OsImageDetailTabId = 'detail'
