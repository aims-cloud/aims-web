/**
 * 자원 탐색기 화면 모델 (specs/008-resource-explorer/data-model.md Phase 2).
 * 서버 DTO는 `api/resourceExplorerApi.ts`에 두고 이 파일은 컴포넌트가 소비하는 형태만 정의한다.
 * 값이 없는 필드는 `null`로 보존한다(0으로 바꾸지 않음 — FR-034).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-028: Figma 상태 3종(Running/Stop/Error) ↔ API `RUNNING|PENDING|STOP|ERROR` → pending 추가.
 */

export type NodeStatus = 'running' | 'pending' | 'stop' | 'error'

/** GPU 상태 요약 단계 — 정상·일부 이상(WARNING)·이상(CRITICAL) */
export type HealthLevel = 'normal' | 'partial' | 'critical'

/** 노드 Top 5 지표 탭 */
export type TopMetricKey = 'cpu' | 'memory' | 'fileSystem'

/** 트리 노드 `type` — OpenAPI enum 32종(계약 §1-A). 화면 매핑에 없는 값은 그대로 보존한다. */
export type ExplorerTreeType = string

/**
 * 좌측 트리 항목 — `GET /tree` 응답을 평면화한 것(innogrid Tree parentId 방식).
 * RESOURCE-EXPLORER-API-UI-DIFF-002: Figma "(배포영역: X)" 병기 없음 — 라벨은 서버 `name`.
 * RESOURCE-EXPLORER-API-UI-DIFF-004: `status`·`monitoringStatus`는 보존만(Figma 표현 없음).
 * 식별자는 `resourceId`·`roleName`·`mdcId` 필드만 사용한다 — `id`·`name` 문자열을 파싱하지 않는다.
 */
export interface ExplorerTreeItem {
  id: string
  parentId: string | null
  name: string
  type: ExplorerTreeType
  resourceId: string | null
  roleName: string | null
  mdcId: string | null
  /**
   * RESOURCE-EXPLORER-API-UI-DIFF-048(←031): 2026-09-17 계약에서 `ResourceTreeNodeResponse`에 4 필드가 **추가**됐다(B-1 충족).
   * `vmId`는 `vm/*` API에 그대로 넘기는 **순수 id**로 기대하지만 **값 형식이 문서에 없다**(A-12) —
   * 확인 전까지 `explorerIdentity.parseTreeId` fallback을 남긴다(DESIGN-030).
   */
  nsId: string | null
  infraId: string | null
  nodeGroupId: string | null
  vmId: string | null
  provider: string | null
  status: string | null
  monitoringStatus: string | null
  leaf: boolean
  childCount: number | null
}

/**
 * 트리 `id`에서 파싱한 가상머신 계열 식별자 — RESOURCE-EXPLORER-UI-DESIGN-019 / api-contract §12.
 * 파싱 실패는 `null`(부분 값 금지). 레벨에 없는 식별자는 `null`.
 */
export interface VmTreeIdentity {
  roleName: string
  nsId: string
  infraId: string | null
  nodeGroupId: string | null
  vmId: string | null
}

/**
 * 식별자를 어디서 얻었는지 — 조회 파라미터에는 넣지 않는다(진단·전환 판정용).
 * `'field'` = 서버 응답 필드(B-1 반영 후 기대값) / `'parsed'` = 트리 `id` 파싱(현재 대체 경로).
 */
export type IdentitySource = 'field' | 'parsed'

/** Running/Error/Pending/Stop 스택바 데이터 (`StatusSummary`) */
export interface StatusSummaryVM {
  total: number | null
  running: number | null
  error: number | null
  pending: number | null
  stop: number | null
}

/** 노드 요약 — 노드 목록 행·Top 5 행 공용. 사용률 null = 미수집(계약 설명 "null 이면 미수집('-')"). */
export interface NodeSummaryViewModel {
  id: string
  name: string | null
  alias: string | null
  status: NodeStatus | null
  /** 미지 enum은 원값 보존(표시용) */
  statusRaw: string | null
  ipAddresses: string[]
  cpuPercent: number | null
  memoryPercent: number | null
  fileSystemPercent: number | null
  /** Top 5 응답에만 존재 — 요청 metric 기준 값 */
  value: number | null
  fileSystemFreeGb: number | null
  fileSystemTotalGb: number | null
}

/** 시계열 1개(LineChart 입력 소재). points는 timestamp 오름차순, value null = 결측(끊김). */
export interface TrendSeriesVM {
  name: string | null
  points: { timestamp: number; value: number | null }[]
}

export interface MetricSeriesViewModel {
  /** 응답 `metric` 코드 */
  metric: string | null
  /** 카드 제목(표시 라벨) */
  name: string
  /** 서버 `unit` 원값 */
  unit: string | null
  series: TrendSeriesVM[]
}

/** 개별 노드 주요 지표 카드 (D1) — RESOURCE-EXPLORER-API-UI-DIFF-013: network는 B/s 원값, 코어·GPU 수·VRAM Free/Total 추가 */
export interface NodeSummaryCardsViewModel {
  lastUpdatedAt: string | null
  cpuPercent: number | null
  cpuCoreCount: number | null
  memoryPercent: number | null
  memoryFreeGb: number | null
  memoryTotalGb: number | null
  fsPercent: number | null
  fsFreeGb: number | null
  fsTotalGb: number | null
  networkReceiveBytesPerSec: number | null
  networkTransmitBytesPerSec: number | null
  gpuPercent: number | null
  gpuCount: number | null
  vramPercent: number | null
  vramFreeGb: number | null
  vramTotalGb: number | null
}

/** 노드 정보 (D3) — RESOURCE-EXPLORER-API-UI-DIFF-015: provider·platformType = 우상단 배지 */
export interface NodeInfoViewModel {
  nodeId: string | null
  name: string | null
  ip: string | null
  uptimeDays: number | null
  type: string | null
  vmCount: number | null
  cpuAllocatedCores: number | null
  memoryAllocatedGb: number | null
  storage: string | null
  provider: string | null
  platformType: string | null
}

/** 수집 서비스 목록 행 (F `GET services`, FR-039) — status(수집 상태)·logStatus 구분 */
export interface ServiceItemViewModel {
  serviceId: string
  serviceName: string | null
  status: string | null
  logStatus: string | null
  port: number | null
  pid: number | null
  description: string | null
  capabilities: string[]
}

/** CPU 목록 행 (E2) */
export interface CpuItemViewModel {
  cpuId: string
  socket: number | null
  vendor: string | null
  model: string | null
  coreCount: number | null
  threadCount: number | null
  baseClockGhz: number | null
  collectStatus: string | null
  lastCollectedAt: string | null
}

export interface CpuSummaryViewModel {
  usedPercent: number | null
  ioWaitPercent: number | null
  systemPercent: number | null
  stealPercent: number | null
}

/** File system 목록 행 (E7) — 트리 마운트 leaf의 `resourceId`와 mountPath로 매칭(FR-020) */
export interface FileSystemItemViewModel {
  mountPath: string
  fsType: string | null
  totalGb: number | null
  usedPercent: number | null
  usedGb: number | null
  freeGb: number | null
  inodeUsagePercent: number | null
}

export interface FileSystemGroupSummaryViewModel {
  totalMountCount: number | null
  nearFullCount: number | null
  maxUsedPercent: number | null
  maxUsedPercentMountPath: string | null
  maxUsedGb: number | null
  maxUsedGbMountPath: string | null
  totalSizeGb: number | null
  totalUsedGb: number | null
  totalFreeGb: number | null
  maxInodeUsagePercent: number | null
}

export interface FileSystemMountSummaryViewModel {
  totalGb: number | null
  usedPercent: number | null
  usedGb: number | null
  freeGb: number | null
  growth24hGb: number | null
  inodeUsagePercent: number | null
}

export interface FileSystemMountInfoViewModel {
  mountPath: string | null
  fsType: string | null
  collectStatus: string | null
  lastCollectedAt: string | null
}

/**
 * GPU 상태 요약 (E13·E18).
 * RESOURCE-EXPLORER-API-UI-DIFF-022: 단계 = `anomalyLevel`, 문구 = `anomalyMessage`(서버), 카드 = `HealthCard{level,count}`.
 * cards는 009 `HealthCardViewModel` — status `stopped`는 계약에 없어 mapper가 만들지 않는다.
 */
export interface GpuHealthSummaryViewModel {
  level: HealthLevel
  message: string | null
  anomalyGpuCount: number | null
  cards: HealthCardViewModel[]
}

/** GPU 목록 행 (E14) — 트리 GPU_DEVICE의 `resourceId`와 gpuId로 매칭 */
export interface GpuItemViewModel {
  gpuId: string
  model: string | null
  utilCurrent: number | null
  utilAvg: number | null
  vramUtilCurrent: number | null
  vramUtilAvg: number | null
  vramUsedGb: number | null
  vramTotalGb: number | null
  temperatureC: number | null
  powerW: number | null
  recentAlarmCount: number | null
}

export interface GpuGroupSummaryViewModel {
  totalGpuCount: number | null
  vramPercent: number | null
  vramUsedGb: number | null
  vramTotalGb: number | null
  totalPowerW: number | null
  peakPowerW: number | null
  maxTemperatureC: number | null
}

export interface GpuDeviceSummaryViewModel {
  utilizationPercent: number | null
  vramPercent: number | null
  vramUsedGb: number | null
  vramTotalGb: number | null
  powerW: number | null
  temperatureC: number | null
  fanSpeedPercent: number | null
}

export interface GpuDeviceInfoViewModel {
  model: string | null
  uuid: string | null
  pciBusId: string | null
  cudaVersion: string | null
  driverVersion: string | null
  nvmlVersion: string | null
  vbiosVersion: string | null
  pState: string | null
  collectStatus: string | null
  lastCollectedAt: string | null
}

/** 상태 분포 버킷 enum (계약 `StatusCount.status`) */
export type ResourceStatusKind = 'RUNNING' | 'ERROR' | 'PENDING' | 'STOP'

/**
 * 노드·가상머신 상태 도넛 (B7·B8) — RESOURCE-EXPLORER-API-UI-DIFF-040 / RESOURCE-EXPLORER-UI-DESIGN-016.
 * 서버가 내려준 버킷만 담는다 — 누락 상태를 0으로 만들지 않는다(없는 데이터 생성 금지).
 */
export interface ResourceStatusDistributionViewModel {
  /** 서버 원값(노드/가상머신 구분) — 표시에는 쓰지 않고 진단용 */
  resourceKind: string | null
  totalCount: number | null
  statusCounts: { status: ResourceStatusKind; count: number | null }[]
}

/** VM CPU 목록 행 — RESOURCE-EXPLORER-API-UI-DIFF-039 / RESOURCE-EXPLORER-UI-DESIGN-015.
 * 노드 CPU(E2)와 달리 `cpuId`·`baseClockGhz`·`lastCollectedAt`이 응답에 없다 → 필드를 만들지 않는다. */
export interface VmCpuItemViewModel {
  /** 행 key 전용 합성값(서버 필드 아님) */
  rowId: string
  socket: number | null
  vendor: string | null
  model: string | null
  coreCount: number | null
  threadCount: number | null
  collectStatus: string | null
}

/** 그룹(MDC) 상태 카드 (C1) — RESOURCE-EXPLORER-API-UI-DIFF-010: Pending 포함 5장 */
export interface GroupStatusSummaryViewModel {
  totalCount: number | null
  runningCount: number | null
  pendingCount: number | null
  stopCount: number | null
  errorCount: number | null
}

/** 역할 카드 (B5) — RESOURCE-EXPLORER-API-UI-DIFF-007: 배포영역 수 → MDC 수·Namespace 수 분리 */
export interface RoleSummaryViewModel {
  memberCount: number | null
  mdcCount: number | null
  namespaceCount: number | null
  nodeCount: number | null
  vmCount: number | null
  runningCount: number | null
  pendingCount: number | null
  stopCount: number | null
  errorCount: number | null
}

/** 전체 자원 카드 (B1) — RESOURCE-EXPLORER-API-UI-DIFF-006 */
export interface RootSummaryViewModel {
  roleCount: number | null
  mdcCount: number | null
  nodeCount: number | null
  vmCount: number | null
  runningCount: number | null
  pendingCount: number | null
  stopCount: number | null
  errorCount: number | null
}

/** 역할 "자원 영역" 목록 행 (B6) — RESOURCE-EXPLORER-API-UI-DIFF-008 */
export interface RoleAreaItemViewModel {
  areaId: string
  kind: string | null
  name: string | null
  nodeCount: number | null
  nodeStatus: StatusSummaryVM | null
  vmCount: number | null
  vmStatus: StatusSummaryVM | null
}

/** 전체 자원 "역할" 목록 행 (B2) */
export interface RoleListItemViewModel {
  roleName: string
  name: string | null
  managerName: string | null
  memberCount: number | null
  mdcCount: number | null
  nodeCount: number | null
  nodeStatus: StatusSummaryVM | null
  vmCount: number | null
  vmStatus: StatusSummaryVM | null
}

/** 서버 페이지 응답의 화면 형태 */
export interface PagedResult<T> {
  items: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/* ── Phase 3: 가상머신 계열·노드 탭·수집 서비스 변경 (ui-design-decisions.md DESIGN-002~013) ──
   RESOURCE-EXPLORER-API-UI-DIFF-031: 가상머신 계열 식별자는 트리 필드(nsId·infraId·nodeGroupId)에서만 얻는다(필드 제공 전제). */

/** Namespace 카드 6 (C4) — `tumblebugUnavailable` = 이번 갱신 Tumblebug 조회 실패(이전 값) */
export interface NamespaceSummaryViewModel extends GroupStatusSummaryViewModel {
  nsId: string | null
  name: string | null
  infraCount: number | null
  tumblebugUnavailable: boolean
}

/** Infra 카드 7 (C6) — `tumblebugStatus`는 서버 원문(예 "Running:1 (R:1/1)") */
export interface InfraSummaryViewModel extends GroupStatusSummaryViewModel {
  infraId: string | null
  name: string | null
  tumblebugStatus: string | null
  nodeGroupCount: number | null
  unclassifiedCount: number | null
}

/** Infra 목록 행 (C5) */
export interface InfraListItemViewModel {
  infraId: string
  name: string | null
  tumblebugStatus: string | null
  vmCount: number | null
  vmStatus: StatusSummaryVM | null
}

/** NodeGroup 목록 행 (C7, 배열 응답) — 미분류 행 `nodeGroupId='@unclassified'` */
export interface NodeGroupListItemViewModel {
  nodeGroupId: string
  name: string | null
  unclassified: boolean
  vmCount: number | null
  vmStatus: StatusSummaryVM | null
}

/** VM 목록·Top 5 행 (C9·C10) — NodeSummaryViewModel + Tumblebug 원문·CSP */
export interface VmListItemViewModel extends NodeSummaryViewModel {
  tumblebugStatus: string | null
  provider: string | null
}

/** VM 정보 (G `vm/info` 19필드 → 업무 요약, DESIGN-005) */
export interface VmInfoViewModel {
  vmId: string | null
  name: string | null
  nsId: string | null
  infraId: string | null
  nodeGroupId: string | null
  tumblebugStatus: string | null
  provider: string | null
  connectionName: string | null
  region: string | null
  zone: string | null
  cspResourceId: string | null
  ipAddresses: string[]
  specName: string | null
  vCpu: number | null
  memoryGiB: number | null
  rootDiskGb: number | null
  rootDiskType: string | null
  osType: string | null
  createdTime: string | null
}

/** 노드 "가상머신" 탭 행 (D4) — RESOURCE-EXPLORER-API-UI-DIFF-035: `diskUtilization`(FS 아님) */
export interface NodeVmListItemViewModel {
  vmId: string
  name: string | null
  alias: string | null
  status: NodeStatus | null
  statusRaw: string | null
  ipAddresses: string[]
  cpuPercent: number | null
  memoryPercent: number | null
  diskPercent: number | null
}

/** 노드 "자원 사용 현황" 탭 행 (D5) — 일자별 일간 최대값, null = 해당 일자 미수집 */
export interface DailyUsageViewModel {
  date: string
  maxCpuPercent: number | null
  maxMemoryPercent: number | null
  maxFsPercent: number | null
  maxVmCount: number | null
}

/** 탐지 서비스(위저드 1단계 옵션, F `discovered`) */
export interface DiscoveredServiceViewModel {
  serviceName: string
  description: string | null
  pid: number | null
  port: number | null
  capabilities: string[]
}

/** 수집 설정 유효성 검증 결과(F `validate`) — `field`는 서버 원문(입력 매핑은 model/collectServiceDraft) */
export interface ValidationIssueViewModel {
  field: string | null
  message: string
}

export interface CollectServiceValidationViewModel {
  valid: boolean
  issues: ValidationIssueViewModel[]
}

/** 수집 서비스 상세(목록 행 + 편집 프리필용 설정) */
export interface ServiceDetailViewModel extends ServiceItemViewModel {
  logEnabled: boolean
  syslogEnabled: boolean
  logPaths: string[]
  traceEnabled: boolean
  tracePorts: number[]
}

/* ── 상태 요약 카드 (Figma 10:83962 — 상태 5종, 009 FR-009) ── */

export type HealthCardKind = 'collect' | 'ecc' | 'pcie' | 'clocks'
/** `stopped`는 009 가이드 변형이나 API 계약에 없어 서버 데이터에서는 생성되지 않는다(DIFF-022) */
export type HealthCardStatus = 'normal' | 'count' | 'warning' | 'critical' | 'stopped'

export interface HealthCardViewModel {
  /** 클릭 → 패널 매핑. 'ecc'는 XID 패널로 연결(009 spec Clarifications Q1) */
  kind: HealthCardKind
  label: string
  status: HealthCardStatus
  /** "정상"·"1개"·"이상"·"중지" 표시 값 */
  value: string
}

/* ── 사이드패널 (Figma 10:77078) ── */

/** 인스턴스 스코프는 해당 GPU만 필터(009 spec Clarifications) */
export type PanelScope = { type: 'category' } | { type: 'instance'; gpuId: string }

export type OpenPanel = { kind: 'collect' | 'pcie' | 'clocks' | 'xid'; scope: PanelScope } | null

export type GpuCollectHealth = 'healthy' | 'failed' | 'no-data'

/** 수집 상태 패널(카테고리) 상단 요약 표 (10:81578) */
export interface CollectOverviewViewModel {
  targetGpuCount: number
  healthyGpuCount: number
  failedGpuCount: number
  /** 최근 수집 시각 표시 문자열(서버 lastCollectedAt 포맷) */
  lastCollectedAt: string
  intervalText: string
}

/** GPU별 수집 상태 — 카테고리 카드 + 단일 변형 본문 (10:81578·10:81986) */
export interface GpuCollectStatusViewModel {
  gpuId: string
  gpuName: string
  model: string
  health: GpuCollectHealth
  /** 단일 변형 수집 상태 칩 라벨 — "성공,완료" */
  statusChipLabel: string
  lastCollectedText: string
  collectedCount: number | null
  totalCount: number | null
  /** 단일 변형 "수집 지표 상세" 체크리스트 */
  metrics: { name: string; collected: boolean }[]
}

/** PCIe Replay Counter 패널 (10:82148) */
export interface PcieReplayViewModel {
  perGpu: {
    gpuId: string
    gpuLabel: string
    cumulative: number
    /** "+12" 표시 문자열 */
    lastHourDelta: string
    lastDayDelta: string
  }[]
  trendSeries: { gpuId: string; gpuLabel: string; points: { time: string; value: number }[] }[]
}

/** Clocks Event Reasons 패널 (10:82512·10:82856) */
export interface ClocksEventViewModel {
  /** Figma 순서 고정 9종 */
  eventNames: string[]
  perGpu: { gpuId: string; gpuLabel: string; activeEvents: string[] }[]
  guides: { gpuId: string; gpuLabel: string; model: string; reasons: string[]; guideText: string }[]
}

/* ── XID Errors (10:82936·10:83559 — 해석 2변형 판별 유니언, FR-017) ── */

export type XidInterpretation =
  | {
      kind: 'candidates'
      noticeText: string
      candidates: { title: string; subtitle: string; causeTags: string[] }[]
    }
  | {
      kind: 'single'
      reason: string
      immediateAction: string
      investigation: string
      precisionGuide: string
    }

export interface XidErrorEntryViewModel {
  id: string
  xidCode: string
  gpuId: string
  gpuLabel: string
  occurredText: string
  recurrence24hText: string
  workloadUtilPercent: number
  workloadVramPercent: number
  interpretation: XidInterpretation
}

export interface XidSummaryViewModel {
  totalCount: number
  lastOccurredText: string
  entries: XidErrorEntryViewModel[]
}


// ── Phase 6 — 신규 카테고리 ViewModel (RESOURCE-EXPLORER-API-UI-DIFF-051·052·055) ──
//
// 노드·VM이 **같은 모델을 공유**한다. `null`은 미수집이며 표시 계층에서 `-`로 보인다(FR-066).
// 값 0과 null을 섞지 않는다 — mapper가 null을 0으로 바꾸지 않는다.

export interface DiskIoSummaryViewModel {
  deviceCount: number | null
  readBytesPerSec: number | null
  writeBytesPerSec: number | null
  readIops: number | null
  writeIops: number | null
  readLatencyMs: number | null
  writeLatencyMs: number | null
  utilizationPercent: number | null
}

export interface DiskIoDeviceViewModel {
  id: string
  device: string
  readBytesPerSec: number | null
  writeBytesPerSec: number | null
  readIops: number | null
  writeIops: number | null
  readLatencyMs: number | null
  writeLatencyMs: number | null
  utilizationPercent: number | null
}

export interface ProcessStateCountViewModel {
  /** 서버 코드 원값(R/S/D/Z/T…) — 한글 라벨 매핑을 만들지 않는다(research D-67) */
  state: string
  count: number | null
}

export interface ProcessSummaryViewModel {
  runningCount: number | null
  blockedCount: number | null
  processCount: number | null
  threadCount: number | null
  forksPerSec: number | null
  byState: ProcessStateCountViewModel[]
  /** `--collector.processes` 미탑재 추정 — 전체·스레드·상태별이 모두 비어 있을 때(계약 설명) */
  processCollectorMissing: boolean
}

export interface ServiceStatusSummaryViewModel {
  totalCount: number | null
  activeCount: number | null
  inactiveCount: number | null
  failedCount: number | null
  activatingCount: number | null
  deactivatingCount: number | null
  /** `--collector.systemd` 미탑재 — 계약상 전 필드 null */
  systemdMissing: boolean
}

export interface ServiceUnitViewModel {
  id: string
  name: string
  type: string
  /** systemd 표준 용어 원값 — 번역하지 않는다 */
  state: string
}

export interface SwapSummaryViewModel {
  totalGb: number | null
  usedGb: number | null
  freeGb: number | null
  usedPercent: number | null
  swapInPerSec: number | null
  swapOutPerSec: number | null
  /** 스왈 미구성 — 용량 0 + 사용률 null(계약 설명). 미수집과 구분한다 */
  swapAbsent: boolean
}

export interface SystemSummaryViewModel {
  uptimeSeconds: number | null
  load1: number | null
  load5: number | null
  load15: number | null
  coreCount: number | null
  contextSwitchesPerSec: number | null
  interruptsPerSec: number | null
}

export interface SystemInfoViewModel {
  hostname: string | null
  osName: string | null
  osVersion: string | null
  kernelRelease: string | null
  architecture: string | null
  bootTime: string | null
  collectStatus: string | null
  lastCollectedAt: string | null
}

// ── Phase 6 — 그룹 루트 ViewModel (RESOURCE-EXPLORER-API-UI-DIFF-056·057) ──

export interface ResourceStatusSummaryViewModel {
  total: number | null
  running: number | null
  error: number | null
  pending: number | null
  stop: number | null
}

export interface PhysicalRootSummaryViewModel {
  mdcCount: number | null
  nodeCount: number | null
  /** 호스트 위 1세부 **가상자원** 수 — Tumblebug VM과 모수가 다르다(D-72) */
  vmCount: number | null
  runningCount: number | null
  pendingCount: number | null
  stopCount: number | null
  errorCount: number | null
}

export interface PhysicalRootMdcViewModel {
  id: string
  mdcId: string
  name: string
  nodeCount: number | null
  nodeStatus: ResourceStatusSummaryViewModel
  vmCount: number | null
  vmStatus: ResourceStatusSummaryViewModel
}

export interface VmRootSummaryViewModel {
  namespaceCount: number | null
  infraCount: number | null
  /** **Tumblebug VM** 수 */
  vmCount: number | null
  runningCount: number | null
  pendingCount: number | null
  stopCount: number | null
  errorCount: number | null
  /** RESOURCE-EXPLORER-API-UI-DIFF-058: 부분 최신성 경고(오류 아님) */
  tumblebugUnavailable: boolean
}

export interface VmRootNamespaceViewModel {
  id: string
  nsId: string
  name: string
  infraCount: number | null
  vmCount: number | null
  vmStatus: ResourceStatusSummaryViewModel
  tumblebugUnavailable: boolean
}
