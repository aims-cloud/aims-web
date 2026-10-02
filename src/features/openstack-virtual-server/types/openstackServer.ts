/**
 * Openstack 컴퓨트 > 가상서버 도메인 타입 (specs/028-openstack-virtual-server/data-model.md §1·§2).
 * 접두어 `Os`로 CMP `VirtualServer`(021)·`Vm*`(024)·`VirtualServerStatus`(022)와 구분한다(FR-004).
 * 상태 값은 Figma 606:179133 Badge 원문만 포함한다(FR-012) — 다른 Nova 상태는 API 연동 단계에서 추가.
 */

export type OsServerStatus = 'Active' | 'Shutoff'
export type OsPowerState = 'Running' | 'Shutdown'
export type OsVolumeStatus = 'In Use' | 'Available'
export type OsAlarmLevel = 'Critical' | 'Warning' | 'Info'
export type OsHistoryResult = '성공' | '실패' | '진행 중'

export type OsDetailTabId =
  | 'detail'
  | 'volume'
  | 'partition'
  | 'log'
  | 'actionLog'
  | 'alarm'
  | 'tag'
  | 'history'
  | 'console'

/** Figma 인벤토리의 화면 정의 여부 — defined: 데이터까지 / headerOnly: 컬럼만 / noticeOnly: 프레임 없음 */
export type OsDetailTabDefinition = 'defined' | 'headerOnly' | 'noticeOnly'

export interface OsServer {
  id: string
  deploymentZone: string
  name: string
  alias: string | null
  ipAddress: string
  status: OsServerStatus
  powerState: OsPowerState
  locked: boolean
  imageId: string
  imageName: string
  flavorId: string
  flavorName: string
  availabilityZone: string
  /** `YYYY-MM-DD HH:mm:ss` 고정 형식 — 문자열 비교 정렬 가능 */
  createdAt: string
  updatedAt: string
  openstackProjectId: string | null
  openstackProjectName: string | null
  physicalServer: string
  vcore: number
  memoryGb: number
  diskGb: number
  keypairName: string | null
  securityGroups: string[]
  /** 볼륨 fixture `id`와 양방향 일치(FR-061) */
  volumeIds: string[]
  description: string | null
  /** 태그 탭 fixture `name`과 일치(FR-061) */
  tags: string[]
}

export interface OsServerVolume {
  id: string
  serverId: string
  projectName: string
  name: string
  description: string | null
  sizeGb: number
  status: OsVolumeStatus
  availabilityZone: string
  bootable: boolean
}

export interface OsServerPartition {
  id: string
  serverId: string
  mountPoint: string
  device: string
  fileSystem: string
  totalGb: number
  usedGb: number
  availableGb: number
  /** `round(usedGb / totalGb × 100)` — 무결성 테스트가 재계산 검증 */
  usagePercent: number
}

export interface OsServerActionLog {
  id: string
  serverId: string
  requestId: string
  action: string
  startedAt: string
}

export interface OsServerAlarmPolicy {
  id: string
  serverId: string
  policyName: string
  role: string
  deploymentZone: string
  targetResourceType: string
  criterion: string
  level: OsAlarmLevel
  notify: boolean
  createdBy: string
  createdAt: string
}

export interface OsServerTag {
  id: string
  serverId: string
  name: string
  description: string | null
}

export interface OsServerHistory {
  id: string
  serverId: string
  user: string
  clientIp: string
  operation: string
  content: string
  result: OsHistoryResult
  description: string | null
  createdAt: string
  completedAt: string | null
}

/** 하단 패널·상세 페이지가 공유하는 선택 가상서버 데이터 묶음 (data-model §5, plan D-2) */
export interface OsDetailPanelData {
  server: OsServer
  volumes: readonly OsServerVolume[]
  partitions: readonly OsServerPartition[]
  actionLogs: readonly OsServerActionLog[]
  alarmPolicies: readonly OsServerAlarmPolicy[]
  tags: readonly OsServerTag[]
  histories: readonly OsServerHistory[]
}
