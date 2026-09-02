/**
 * 자원 탐색기 표시용 ViewModel (specs/008-resource-explorer/data-model.md).
 * 실제 API 계약이 아니며 서버 스키마를 암시하지 않는다(FR-030).
 */

/** 트리 노드 유형 — 아이콘과 우측 화면을 결정한다. */
export type ExplorerNodeKind =
  | 'role'
  | 'resource-group'
  | 'resource'
  | 'metric-category'
  | 'metric-item'

export type NodeStatus = 'running' | 'stop' | 'error'

/** 알람 레벨 — 심각·주의·정보 */
export type AlarmLevel = 'critical' | 'warning' | 'info'

/** GPU 상태 요약 단계 — 정상·일부 이상·이상 */
export type HealthLevel = 'normal' | 'partial' | 'critical'

/** 노드 Top 5 지표 탭 */
export type TopMetricKey = 'cpu' | 'memory' | 'fileSystem'

export type NodeSearchColumn = 'name' | 'ip' | null
export type AlarmHistorySearchColumn = 'nodeName' | 'policyName' | null
export type AlarmPolicySearchColumn = 'name' | 'creator' | null

/** 좌측 트리 항목 (innogrid-ui Tree parentId 평면 배열 입력) */
export interface ExplorerTreeItem {
  id: string
  label: string
  parentId: string | null
  kind: ExplorerNodeKind
  /** assets 아이콘 매핑 키 (research R-10) */
  iconKey: string
  /** false면 선택 시 준비 중 빈 상태를 표시한다(FR-029) */
  defined: boolean
  /** 자원 유형 그룹의 배포영역 이름 — label 병기·헤더 경로에 사용(FR-008) */
  deploymentZone?: string
  /** 우측 헤더 제목이 label과 다를 때(그룹: "노드 (배포영역: …)" → "노드") */
  headerTitle?: string
}

/** 게이지 지표 — "used / total"과 백분율 (Figma 10:44212 테이블_게이지) */
export interface UsageGauge {
  usedCount: number
  totalCount: number
  percent: number
}

/** 노드 요약 — 트리·노드 목록·Top 5·상태 카드의 공통 근원 (spec Clarifications) */
export interface NodeSummaryViewModel {
  id: string
  name: string
  alias: string | null
  status: NodeStatus
  ip: string
  /** null = 미수집 (spec Q4 — 지표별 수집 차등) */
  cpuPercent: number | null
  memory: UsageGauge | null
  fileSystem: UsageGauge | null
}

/** 시계열 차트 1개 (LineChart 입력 소재) */
export interface MetricSeriesViewModel {
  name: string
  unit: '%' | 'GB'
  points: { time: string; value: number }[]
}

/** 개별 노드 개요 (Figma 10:44796) */
export interface NodeDetailViewModel {
  nodeId: string
  lastUpdatedAt: string
  metrics: {
    cpuPercent: number
    memoryPercent: number
    memoryFreeGb: number
    memoryTotalGb: number
    fsPercent: number
    fsFreeGb: number
    fsTotalGb: number
    networkRxGb: number
    networkTxGb: number
    gpuPercent: number
    vramPercent: number
  }
  summarySeries: MetricSeriesViewModel[]
  info: {
    name: string
    id: string
    ip: string
    uptimeDays: string
    type: string
    vmCount: string
    cpuAllocation: string
    memoryAllocation: string
    storage: string
  }
}

/** CPU 목록 행 (Figma 10:44963) */
export interface CpuItemViewModel {
  cpuId: string
  socket: number
  vendor: string
  model: string
  coreCount: number
  threadCount: number
  baseClock: string
  collectStatus: string
  lastCollectedAt: string
}

/** File system 목록 행 (Figma 10:45214) */
export interface FileSystemItemViewModel {
  /** 트리 metric-item id와 일치 — 링크 전환 근거(FR-020) */
  id: string
  mountPath: string
  fsType: string
  totalGb: number
  usedPercent: number
  usedGb: number
  freeGb: number
  inodePercent: number
}

/** 개별 File system 개요 (Figma 10:45849) */
export interface FileSystemDetailViewModel {
  id: string
  totalGb: number
  usedPercent: number
  usedGb: number
  freeGb: number
  /** 24시간 증감 — 부호 포함 표시 문자열 (예: "+45 GB") */
  growth24h: string
  inodePercent: number
  info: {
    mountPath: string
    fsType: string
    collectStatus: string
    lastCollectedAt: string
  }
}

/**
 * GPU 상태 요약 (Figma 10:45444·10:45695).
 * cards는 009에서 상태 5종 유니언(HealthCardViewModel)으로 이관 —
 * kind가 클릭 시 열 사이드패널을 결정한다(009 FR-009·010).
 */
export interface GpuHealthSummaryViewModel {
  level: HealthLevel
  message: string
  cards: HealthCardViewModel[]
}

/** GPU 목록 행 (Figma 10:45444) */
export interface GpuItemViewModel {
  /** 트리 metric-item id와 일치 */
  id: string
  gpuId: string
  model: string
  utilCurrent: number
  utilAvg: number
  vramUtilCurrent: number
  vramUtilAvg: number
  vramUsedGb: number
  vramTotalGb: number
  temperatureC: number
  powerW: number
  recentAlarmCount: number
}

/** GPU 카테고리 개요 (Figma 10:45444) */
export interface GpuOverviewViewModel {
  totalCount: number
  vramPercent: number
  vramUsedGb: number
  vramTotalGb: number
  powerUsageW: number
  powerPeakW: number
  maxTemperatureC: number
  health: GpuHealthSummaryViewModel
  items: GpuItemViewModel[]
}

/** 개별 GPU 개요 (Figma 10:45695) */
export interface GpuDetailViewModel {
  id: string
  utilizationPercent: number
  vramPercent: number
  vramUsedGb: number
  vramTotalGb: number
  powerW: number
  temperatureC: number
  fanSpeedPercent: number
  health: GpuHealthSummaryViewModel
  info: {
    model: string
    uuid: string
    pciBusId: string
    cudaVersion: string
    driverVersion: string
    nvmlVersion: string
    vbiosVersion: string
    pState: string
    collectStatus: string
    lastCollectedAt: string
  }
}

/** 알람 발생 이력 행 (Figma 10:46097) — nodeId는 노드 fixture 참조 */
export interface AlarmHistoryViewModel {
  id: string
  occurredAt: string
  level: AlarmLevel
  nodeId: string
  nodeName: string
  criterion: string
  observedValue: string
  policyName: string
  transmissionCount: number
  /** true="확인 완료" false="미확인" — 표시만, 클릭해도 불변(FR-023) */
  acknowledged: boolean
}

/** 정책 대상 자원 (모달 10:46565) */
export interface PolicyTargetViewModel {
  name: string
  alias: string
  resourceId: string
}

/** 알람 정책 행 (Figma 10:46335) — 대상 자원 수 = targets.length */
export interface AlarmPolicyViewModel {
  id: string
  name: string
  targets: PolicyTargetViewModel[]
  criterion: string
  level: AlarmLevel
  creator: string
  createdAt: string
}

/** 역할 요약 (Figma 10:44313) */
export interface RoleSummaryViewModel {
  roleId: string
  memberCount: number
  zoneCount: number
  nodeCount: number
  vmCount: number
  runningCount: number
  pendingCount: number
  stopCount: number
  errorCount: number
}

/* ── 009 확장: 가상머신 계열 · GPU 관측/진단 (specs/009-gpu-observability/data-model.md) ── */

/** 가상머신 요약 — 노드 요약과 완전 동형(목록·Top5 컴포넌트 재사용, plan R-02) */
export type VmSummaryViewModel = NodeSummaryViewModel

/** 개별 가상머신 개요 (Figma 10:46612) — VRAM 카드 없음(노드와 차이) */
export interface VmDetailViewModel {
  vmId: string
  lastUpdatedAt: string
  metrics: {
    cpuPercent: number
    memoryPercent: number
    memoryFreeGb: number
    memoryTotalGb: number
    fsPercent: number
    fsFreeGb: number
    fsTotalGb: number
    networkRxGb: number
    networkTxGb: number
    gpuPercent: number
  }
  summarySeries: MetricSeriesViewModel[]
  info: {
    id: string
    deploymentZone: string
    ip: string
    network: string
    image: string
    /** 시스템 상태 칩 라벨 — "미수집" 등 표시 문자열 */
    systemStatus: string
    /** 가상 시스템명 — 링크 시각만(이동 없음) */
    vmSystemName: string
    project: string
    specification: string
    nodeName: string
    catalog: string
  }
}

export type GpuInstanceType = 'PassThrough' | 'MIG'

/** GPU 인스턴스 목록 행 (Figma 10:46787) — id는 트리 vm GPU metric-item과 일치 */
export interface GpuInstanceItemViewModel {
  id: string
  instanceName: string
  gpuType: GpuInstanceType
  utilCurrent: number
  utilAvg: number
  memUtilCurrent: number
  memUtilAvg: number
  vramUsedGb: number
  vramAllocGb: number
  collectStatus: GpuCollectHealth
  recentAlarmCount: number
}

/** 가상머신 GPU 그룹 개요 (Figma 10:46787) */
export interface VmGpuGroupViewModel {
  totalCount: number
  maxUtilPercent: number
  avgUtilPercent: number
  avgMemUtil: number
  maxMemUtil: number
  recentAlarmCount: number
  items: GpuInstanceItemViewModel[]
}

/** vm GPU 인스턴스 개요 (Figma 10:46948) */
export interface GpuInstanceDetailViewModel {
  id: string
  utilizationPercent: number
  memUtilPercent: number
  ramUsedGb: number
  ramTotalGb: number
  powerW: number
  temperatureC: number
  fanSpeedPercent: number
  allocation: {
    instanceName: string
    /** 링크 시각만 */
    vmName: string
    gpuType: GpuInstanceType
    mappedPhysicalGpu: string
    vramAllocGb: number
    /** "68.2 GB (85%)" 표시 문자열 */
    vramUsedText: string
    /** 라이선스 상태 칩 라벨 — "활성화" */
    licenseStatus: string
  }
  info: {
    model: string
    uuid: string
    cudaVersion: string
    driverVersion: string
    collectStatus: string
    lastCollectedAt: string
  }
}

/* ── 상태 요약 카드 (Figma 10:83962 — 상태 5종, FR-009) ── */

export type HealthCardKind = 'collect' | 'ecc' | 'pcie' | 'clocks'
export type HealthCardStatus = 'normal' | 'count' | 'warning' | 'critical' | 'stopped'

export interface HealthCardViewModel {
  /** 클릭 → 패널 매핑. 'ecc'는 XID 패널로 연결(spec Clarifications Q1) */
  kind: HealthCardKind
  label: string
  status: HealthCardStatus
  /** "정상"·"1개"·"이상"·"중지" 표시 값 */
  value: string
}

/* ── 사이드패널 (Figma 10:77078) ── */

/** 인스턴스 스코프는 해당 GPU만 필터(spec Clarifications) */
export type PanelScope = { type: 'category' } | { type: 'instance'; gpuId: string }

export type OpenPanel = { kind: 'collect' | 'pcie' | 'clocks' | 'xid'; scope: PanelScope } | null

export type GpuCollectHealth = 'healthy' | 'failed' | 'no-data'

/** 수집 상태 패널(카테고리) 상단 요약 표 (10:81578) */
export interface CollectOverviewViewModel {
  targetGpuCount: number
  healthyGpuCount: number
  failedGpuCount: number
  /** "5초 전" — 고정 fixture 문자열(FR-019) */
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
