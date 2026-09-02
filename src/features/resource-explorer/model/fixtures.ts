import type {
  AlarmHistoryViewModel,
  AlarmPolicyViewModel,
  ClocksEventViewModel,
  CollectOverviewViewModel,
  CpuItemViewModel,
  GpuCollectStatusViewModel,
  GpuInstanceDetailViewModel,
  PcieReplayViewModel,
  VmDetailViewModel,
  VmGpuGroupViewModel,
  VmSummaryViewModel,
  XidSummaryViewModel,
  ExplorerTreeItem,
  FileSystemDetailViewModel,
  FileSystemItemViewModel,
  GpuDetailViewModel,
  GpuHealthSummaryViewModel,
  GpuOverviewViewModel,
  MetricSeriesViewModel,
  NodeDetailViewModel,
  NodeSummaryViewModel,
  RoleSummaryViewModel,
} from '../types/explorer'

/**
 * 자원 트리 fixture (Figma 10:44119 구조 확장 — spec Clarifications Q1:
 * 트리·노드 목록·Top 5·상태 카드가 같은 노드 집합을 공유한다).
 *
 * - defined=false 노드는 선택 시 준비 중 빈 상태를 표시한다(FR-029):
 *   전체 자원 루트, 가상머신 계열 전체, 노드의 Memory·Network 카테고리.
 * - node-01만 하위 메트릭 카테고리를 노출한다(Figma 예시 구조 준수).
 * - /data·/ 2건은 File system 카테고리 카드 "Total Mounts 2"와 정합.
 */
export const EXPLORER_TREE_ITEMS: ExplorerTreeItem[] = [
  { id: 'all', label: '전체 자원', parentId: null, kind: 'role', iconKey: 'all', defined: false },
  { id: 'role-admin', label: '관리자', parentId: 'all', kind: 'role', iconKey: 'role', defined: true },
  { id: 'role-a', label: '역할 A', parentId: 'all', kind: 'role', iconKey: 'role', defined: true },
  {
    id: 'group-node',
    label: '노드 (배포영역: Openstack-GPU)',
    parentId: 'role-a',
    kind: 'resource-group',
    iconKey: 'node-group',
    defined: true,
    deploymentZone: 'Openstack-GPU',
    headerTitle: '노드',
  },
  { id: 'node-01', label: 'node 01', parentId: 'group-node', kind: 'resource', iconKey: 'node', defined: true },
  { id: 'node-02', label: 'node 02', parentId: 'group-node', kind: 'resource', iconKey: 'node', defined: true },
  { id: 'node-03', label: 'node 03', parentId: 'group-node', kind: 'resource', iconKey: 'node', defined: true },
  { id: 'node-04', label: 'node 04', parentId: 'group-node', kind: 'resource', iconKey: 'node', defined: true },
  { id: 'node-05', label: 'node 05', parentId: 'group-node', kind: 'resource', iconKey: 'node', defined: true },
  { id: 'node-06', label: 'node 06', parentId: 'group-node', kind: 'resource', iconKey: 'node', defined: true },
  { id: 'node-07', label: 'node 07', parentId: 'group-node', kind: 'resource', iconKey: 'node', defined: true },
  { id: 'node-08', label: 'node 08', parentId: 'group-node', kind: 'resource', iconKey: 'node', defined: true },
  { id: 'cat-cpu', label: 'CPU', parentId: 'node-01', kind: 'metric-category', iconKey: 'cpu', defined: true },
  {
    id: 'cat-fs',
    label: 'File system',
    parentId: 'node-01',
    kind: 'metric-category',
    iconKey: 'file-system',
    defined: true,
  },
  // /data·/ 트리 아이콘은 Figma 10:45849에서 확보하지 못해 카테고리 아이콘을 재사용한다
  // (T001 구현 노트 — 실행 대조 R-12a에서 재확인).
  { id: 'fs-data', label: '/data', parentId: 'cat-fs', kind: 'metric-item', iconKey: 'file-system', defined: true },
  { id: 'fs-root', label: '/', parentId: 'cat-fs', kind: 'metric-item', iconKey: 'file-system', defined: true },
  { id: 'cat-memory', label: 'Memory', parentId: 'node-01', kind: 'metric-category', iconKey: 'memory', defined: false },
  {
    id: 'cat-network',
    label: 'Network',
    parentId: 'node-01',
    kind: 'metric-category',
    iconKey: 'network',
    defined: false,
  },
  { id: 'cat-gpu', label: 'GPU', parentId: 'node-01', kind: 'metric-category', iconKey: 'gpu-group', defined: true },
  { id: 'gpu-01', label: 'GPU 01', parentId: 'cat-gpu', kind: 'metric-item', iconKey: 'gpu', defined: true },
  { id: 'gpu-02', label: 'GPU 02', parentId: 'cat-gpu', kind: 'metric-item', iconKey: 'gpu', defined: true },
  {
    id: 'group-vm',
    label: '가상머신 (배포영역: Openstack-GPU)',
    parentId: 'role-a',
    kind: 'resource-group',
    iconKey: 'vm-group',
    // 009: 가상머신 계열 화면 활성화 (specs/009-gpu-observability FR-001)
    defined: true,
    deploymentZone: 'Openstack-GPU',
    headerTitle: '가상머신',
  },
  { id: 'vm-01', label: 'vm 01', parentId: 'group-vm', kind: 'resource', iconKey: 'vm', defined: true },
  { id: 'vm-cpu', label: 'CPU', parentId: 'vm-01', kind: 'metric-category', iconKey: 'cpu', defined: false },
  { id: 'vm-disk', label: 'Disk', parentId: 'vm-01', kind: 'metric-category', iconKey: 'disk', defined: false },
  { id: 'vm-disk-io', label: 'Disk I/O', parentId: 'vm-01', kind: 'metric-category', iconKey: 'disk-io', defined: false },
  { id: 'vm-memory', label: 'Memory', parentId: 'vm-01', kind: 'metric-category', iconKey: 'memory', defined: false },
  { id: 'vm-network', label: 'Network', parentId: 'vm-01', kind: 'metric-category', iconKey: 'network', defined: false },
  { id: 'vm-process', label: 'Process', parentId: 'vm-01', kind: 'metric-category', iconKey: 'process', defined: false },
  {
    id: 'vm-process-status',
    label: 'Process status',
    parentId: 'vm-01',
    kind: 'metric-category',
    iconKey: 'process-status',
    defined: false,
  },
  { id: 'vm-swap', label: 'Swap', parentId: 'vm-01', kind: 'metric-category', iconKey: 'swap', defined: false },
  { id: 'vm-system', label: 'System', parentId: 'vm-01', kind: 'metric-category', iconKey: 'system', defined: false },
  // 009: vm GPU 계열 활성화. 트리 유형 칩(PassThrough·MIG)은 Tree label이 string 전용이라
  // 미표시 — plan Complexity Tracking(R-08). 유형은 GPU 인스턴스 목록·상세에서 제공.
  { id: 'vm-gpu', label: 'GPU', parentId: 'vm-01', kind: 'metric-category', iconKey: 'gpu-group', defined: true },
  { id: 'vm-gpu-01', label: 'GPU 01', parentId: 'vm-gpu', kind: 'metric-item', iconKey: 'gpu', defined: true },
  { id: 'vm-gpu-02', label: 'GPU 02', parentId: 'vm-gpu', kind: 'metric-item', iconKey: 'gpu', defined: true },
  // 009: vm 목록·집계와의 정합을 위한 추가 vm (008 노드 확장과 동일 원칙 — FR-020)
  { id: 'vm-02', label: 'vm 02', parentId: 'group-vm', kind: 'resource', iconKey: 'vm', defined: true },
  { id: 'vm-03', label: 'vm 03', parentId: 'group-vm', kind: 'resource', iconKey: 'vm', defined: true },
  { id: 'vm-04', label: 'vm 04', parentId: 'group-vm', kind: 'resource', iconKey: 'vm', defined: true },
  { id: 'vm-05', label: 'vm 05', parentId: 'group-vm', kind: 'resource', iconKey: 'vm', defined: true },
  { id: 'vm-06', label: 'vm 06', parentId: 'group-vm', kind: 'resource', iconKey: 'vm', defined: true },
  { id: 'vm-07', label: 'vm 07', parentId: 'group-vm', kind: 'resource', iconKey: 'vm', defined: true },
  { id: 'vm-08', label: 'vm 08', parentId: 'group-vm', kind: 'resource', iconKey: 'vm', defined: true },
]

/** 초기 선택 — 노드 그룹 (spec Clarifications Q3, Figma 10:44082) */
export const INITIAL_SELECTED_ID = 'group-node'

/**
 * 노드 요약 fixture — 상태 카드·Top 5·노드 목록의 단일 근원.
 * fileSystem은 node-01·02만 수집(non-null) — Top 5 File system 탭에서
 * "미수집" 행 3개를 재현한다(spec Q4, Figma 10:44565).
 */
export const NODE_SUMMARY_FIXTURES: NodeSummaryViewModel[] = [
  {
    id: 'node-01',
    name: 'node 01',
    alias: 'A팀 노드',
    status: 'running',
    ip: '123.123.12.1',
    cpuPercent: 92,
    memory: { usedCount: 224, totalCount: 254, percent: 88 },
    fileSystem: { usedCount: 190, totalCount: 254, percent: 75 },
  },
  {
    id: 'node-02',
    name: 'node 02',
    alias: null,
    status: 'running',
    ip: '123.123.12.2',
    cpuPercent: 87,
    memory: { usedCount: 180, totalCount: 254, percent: 71 },
    fileSystem: { usedCount: 120, totalCount: 254, percent: 47 },
  },
  {
    id: 'node-03',
    name: 'node 03',
    alias: 'GPU 학습용',
    status: 'running',
    ip: '123.123.12.3',
    cpuPercent: 64,
    memory: { usedCount: 130, totalCount: 254, percent: 51 },
    fileSystem: null,
  },
  {
    id: 'node-04',
    name: 'node 04',
    alias: null,
    status: 'running',
    ip: '123.123.12.4',
    cpuPercent: 55,
    memory: { usedCount: 110, totalCount: 254, percent: 43 },
    fileSystem: null,
  },
  {
    id: 'node-05',
    name: 'node 05',
    alias: null,
    status: 'running',
    ip: '123.123.12.5',
    cpuPercent: 31,
    memory: { usedCount: 90, totalCount: 254, percent: 35 },
    fileSystem: null,
  },
  {
    id: 'node-06',
    name: 'node 06',
    alias: '백업 노드',
    status: 'stop',
    ip: '123.123.12.6',
    cpuPercent: 12,
    memory: { usedCount: 40, totalCount: 254, percent: 16 },
    fileSystem: null,
  },
  {
    id: 'node-07',
    name: 'node 07',
    alias: null,
    status: 'stop',
    ip: '123.123.12.7',
    cpuPercent: 8,
    memory: { usedCount: 30, totalCount: 254, percent: 12 },
    fileSystem: null,
  },
  {
    id: 'node-08',
    name: 'node 08',
    alias: null,
    status: 'error',
    ip: '123.123.12.8',
    cpuPercent: 14,
    memory: { usedCount: 36, totalCount: 254, percent: 14 },
    fileSystem: null,
  },
]

/** 시계열 fixture 생성 — 시각 라벨은 Figma 10:44796·10:45975 축 표기(HH.MM) 기준 */
const SERIES_TIMES = ['12.09', '12.10', '12.11', '12.12', '12.13']

function makeSeries(name: string, unit: '%' | 'GB', values: number[]): MetricSeriesViewModel {
  return { name, unit, points: SERIES_TIMES.map((time, index) => ({ time, value: values[index] ?? 0 })) }
}

/**
 * 개별 노드 개요 fixture (Figma 10:44796) — defined resource 노드 전부 제공해
 * 노드 목록의 모든 이름 링크가 상세 화면으로 이어진다(FR-030).
 */
export const NODE_DETAIL_FIXTURES: NodeDetailViewModel[] = NODE_SUMMARY_FIXTURES.map(
  (node, index) => ({
    nodeId: node.id,
    lastUpdatedAt: '2026. 03. 10 12:43:10',
    metrics: {
      cpuPercent: node.cpuPercent ?? 0,
      memoryPercent: node.memory?.percent ?? 0,
      memoryFreeGb: 120,
      memoryTotalGb: 500,
      fsPercent: node.fileSystem?.percent ?? 0,
      fsFreeGb: 120,
      fsTotalGb: 500,
      networkRxGb: 85,
      networkTxGb: 45,
      gpuPercent: 85 - index * 5,
      vramPercent: 58,
    },
    summarySeries: [
      makeSeries('CPU Utilization', '%', [40, 62, 55, 78, node.cpuPercent ?? 0]),
      makeSeries('Memory Utilization', '%', [35, 48, 52, 60, node.memory?.percent ?? 0]),
      makeSeries('File System Utilization', '%', [30, 33, 38, 42, node.fileSystem?.percent ?? 45]),
      makeSeries('Network Traffic', 'GB', [20, 45, 32, 66, 51]),
      makeSeries('GPU Utilization', '%', [55, 70, 64, 81, 85]),
      makeSeries('VRAM Utilization', '%', [42, 50, 47, 61, 58]),
    ],
    info: {
      name: node.name,
      id: `dsf09sd0f${index}`,
      ip: node.ip,
      uptimeDays: '10일',
      type: 'test',
      vmCount: '5개',
      cpuAllocation: '32 core',
      memoryAllocation: '32 GB',
      storage: 'test',
    },
  }),
)

/** CPU 목록 fixture (Figma 10:44963 — 표시 예시 값 기반 변형) */
export const CPU_ITEM_FIXTURES: CpuItemViewModel[] = Array.from({ length: 12 }, (_, index) => ({
  cpuId: `CPU ${String(index + 1).padStart(2, '0')}`,
  socket: index % 2,
  vendor: 'Intel',
  model: 'Xeon Gold 6338',
  coreCount: 32,
  threadCount: 64,
  baseClock: '2.0 GHz',
  collectStatus: '수집 중',
  lastCollectedAt: '2026. 03. 10 12:23:00',
}))

/**
 * File system 목록 fixture — 트리 metric-item(fs-data·fs-root)과 id 일치(FR-020),
 * 카테고리 카드 "Total Mounts 2"와 정합.
 */
export const FILE_SYSTEM_ITEM_FIXTURES: FileSystemItemViewModel[] = [
  { id: 'fs-data', mountPath: '/data', fsType: 'ext4', totalGb: 100, usedPercent: 95, usedGb: 95, freeGb: 5, inodePercent: 40 },
  { id: 'fs-root', mountPath: '/', fsType: 'ext4', totalGb: 100, usedPercent: 70, usedGb: 70, freeGb: 30, inodePercent: 25 },
]

export const FILE_SYSTEM_DETAIL_FIXTURES: FileSystemDetailViewModel[] = [
  {
    id: 'fs-data',
    totalGb: 100,
    usedPercent: 95,
    usedGb: 95,
    freeGb: 5,
    growth24h: '+45 GB',
    inodePercent: 40,
    info: { mountPath: '/data', fsType: 'ext4', collectStatus: '정상', lastCollectedAt: '2026. 03. 10 10:42:50' },
  },
  {
    id: 'fs-root',
    totalGb: 100,
    usedPercent: 70,
    usedGb: 70,
    freeGb: 30,
    growth24h: '+3 GB',
    inodePercent: 25,
    info: { mountPath: '/', fsType: 'ext4', collectStatus: '정상', lastCollectedAt: '2026. 03. 10 10:42:50' },
  },
]

/** GPU 상태 요약 3단계 fixture (FR-019 — normal·partial·critical 전부 재현) */
// 009: 카드 상태 5종 유니언으로 이관(FR-009). 카테고리=normal·count·warning 재현,
// GPU 01=critical, GPU 02=stopped 포함(research R-09 배치).
const GPU_HEALTH_PARTIAL: GpuHealthSummaryViewModel = {
  level: 'partial',
  message: '1개 GPU에서 이상 징후가 감지되었습니다.',
  cards: [
    { kind: 'collect', label: '수집 상태', status: 'normal', value: '정상' },
    { kind: 'ecc', label: 'ECC DBE Errors', status: 'count', value: '1개' },
    { kind: 'pcie', label: 'PCIe Replay Counter', status: 'warning', value: '1개' },
    { kind: 'clocks', label: 'Clocks Event Reasons', status: 'normal', value: '정상' },
  ],
}

const GPU_HEALTH_CRITICAL: GpuHealthSummaryViewModel = {
  level: 'critical',
  message: '다수의 GPU에서 이상 징후가 감지되었습니다.',
  cards: [
    { kind: 'collect', label: '수집 상태', status: 'normal', value: '정상' },
    { kind: 'ecc', label: 'ECC DBE Errors', status: 'count', value: '1개' },
    { kind: 'pcie', label: 'PCIe Replay Counter', status: 'critical', value: '1개' },
    { kind: 'clocks', label: 'Clocks Event Reasons', status: 'normal', value: '정상' },
  ],
}

const GPU_HEALTH_NORMAL: GpuHealthSummaryViewModel = {
  level: 'normal',
  message: '감지된 이상 징후가 없습니다.',
  cards: [
    { kind: 'collect', label: '수집 상태', status: 'normal', value: '정상' },
    { kind: 'ecc', label: 'ECC DBE Errors', status: 'count', value: '0개' },
    { kind: 'pcie', label: 'PCIe Replay Counter', status: 'count', value: '0개' },
    // 중지(stopped) 상태 재현 위치 — GPU 02 인스턴스(R-09, Figma 10:83962)
    { kind: 'clocks', label: 'Clocks Event Reasons', status: 'stopped', value: '중지' },
  ],
}

/** GPU 카테고리 개요 fixture (Figma 10:45444) — 트리 gpu-01·gpu-02와 id 일치 */
export const GPU_OVERVIEW_FIXTURE: GpuOverviewViewModel = {
  totalCount: 2,
  vramPercent: 53,
  vramUsedGb: 252.5,
  vramTotalGb: 480,
  powerUsageW: 1363,
  powerPeakW: 298,
  maxTemperatureC: 75,
  health: GPU_HEALTH_PARTIAL,
  items: [
    {
      id: 'gpu-01',
      gpuId: 'GPU-01',
      model: 'NVIDIA A100',
      utilCurrent: 75,
      utilAvg: 50,
      vramUtilCurrent: 40,
      vramUtilAvg: 20,
      vramUsedGb: 54.4,
      vramTotalGb: 80,
      temperatureC: 50,
      powerW: 254,
      recentAlarmCount: 8,
    },
    {
      id: 'gpu-02',
      gpuId: 'GPU-02',
      model: 'NVIDIA A100',
      utilCurrent: 62,
      utilAvg: 44,
      vramUtilCurrent: 35,
      vramUtilAvg: 18,
      vramUsedGb: 41.2,
      vramTotalGb: 80,
      temperatureC: 46,
      powerW: 231,
      recentAlarmCount: 0,
    },
  ],
}

/** 개별 GPU 개요 fixture (Figma 10:45695) — gpu-01=critical, gpu-02=normal(FR-019) */
export const GPU_DETAIL_FIXTURES: GpuDetailViewModel[] = [
  {
    id: 'gpu-01',
    utilizationPercent: 72,
    vramPercent: 68,
    vramUsedGb: 54.4,
    vramTotalGb: 80,
    powerW: 150,
    temperatureC: 50,
    fanSpeedPercent: 50,
    health: GPU_HEALTH_CRITICAL,
    info: {
      model: 'NVIDIA A100-SXM4-80GB',
      uuid: 'sa98f7s89d7f98a79f',
      pciBusId: '0000:07:00.0',
      cudaVersion: '12.2',
      driverVersion: '535.104.12',
      nvmlVersion: '1.2',
      vbiosVersion: '12.1',
      pState: '5',
      collectStatus: '정상',
      lastCollectedAt: '2026. 03. 10 10:42:50',
    },
  },
  {
    id: 'gpu-02',
    utilizationPercent: 55,
    vramPercent: 51,
    vramUsedGb: 41.2,
    vramTotalGb: 80,
    powerW: 128,
    temperatureC: 46,
    fanSpeedPercent: 44,
    health: GPU_HEALTH_NORMAL,
    info: {
      model: 'NVIDIA A100-SXM4-80GB',
      uuid: 'bb12c3d4e5f6a7b8c9',
      pciBusId: '0000:08:00.0',
      cudaVersion: '12.2',
      driverVersion: '535.104.12',
      nvmlVersion: '1.2',
      vbiosVersion: '12.1',
      pState: '3',
      collectStatus: '정상',
      lastCollectedAt: '2026. 03. 10 10:42:50',
    },
  },
]

/** CPU 모니터링 차트 fixture (Figma 10:45975 — 차트 9종) */
export const CPU_MONITORING_SERIES: MetricSeriesViewModel[] = [
  makeSeries('CPU Used', '%', [40, 62, 55, 78, 92]),
  makeSeries('CPU Idle', '%', [60, 38, 45, 22, 8]),
  makeSeries('CPU User', '%', [30, 44, 38, 55, 61]),
  makeSeries('CPU System', '%', [12, 18, 15, 22, 25]),
  makeSeries('CPU I/O Wait', '%', [5, 9, 7, 12, 10]),
  makeSeries('CPU Nice', '%', [2, 3, 2, 4, 3]),
  makeSeries('CPU IRQ', '%', [1, 2, 1, 3, 2]),
  makeSeries('CPU Soft IRQ', '%', [2, 4, 3, 5, 4]),
  makeSeries('CPU Steal', '%', [3, 5, 4, 7, 6]),
]

/**
 * 알람 발생 이력 fixture (Figma 10:46097) — nodeId는 대상 자원 id(노드·vm 공용)로,
 * 각 그룹 알람 탭이 소속 자원 id로 필터한다(컨텍스트 종속 — 008/009 Clarifications).
 */
export const ALARM_HISTORY_FIXTURES: AlarmHistoryViewModel[] = [
  { id: 'alarm-01', occurredAt: '2026. 01. 15 10:20:30', level: 'critical', nodeId: 'node-01', nodeName: 'node 01', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm A', transmissionCount: 3, acknowledged: false },
  { id: 'alarm-02', occurredAt: '2026. 01. 15 10:20:30', level: 'critical', nodeId: 'node-01', nodeName: 'node 01', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm A', transmissionCount: 3, acknowledged: false },
  { id: 'alarm-03', occurredAt: '2026. 01. 15 10:20:30', level: 'info', nodeId: 'node-02', nodeName: 'node 02', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm A', transmissionCount: 3, acknowledged: true },
  { id: 'alarm-04', occurredAt: '2026. 01. 15 10:20:30', level: 'critical', nodeId: 'node-03', nodeName: 'node 03', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm B', transmissionCount: 3, acknowledged: false },
  { id: 'alarm-05', occurredAt: '2026. 01. 15 10:20:30', level: 'critical', nodeId: 'node-01', nodeName: 'node 01', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm A', transmissionCount: 3, acknowledged: false },
  { id: 'alarm-06', occurredAt: '2026. 01. 15 10:20:30', level: 'info', nodeId: 'node-04', nodeName: 'node 04', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm A', transmissionCount: 3, acknowledged: false },
  { id: 'alarm-07', occurredAt: '2026. 01. 15 10:20:30', level: 'info', nodeId: 'node-05', nodeName: 'node 05', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm B', transmissionCount: 3, acknowledged: false },
  { id: 'alarm-08', occurredAt: '2026. 01. 15 10:20:30', level: 'warning', nodeId: 'node-06', nodeName: 'node 06', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm A', transmissionCount: 3, acknowledged: true },
  { id: 'alarm-09', occurredAt: '2026. 01. 15 10:20:30', level: 'warning', nodeId: 'node-08', nodeName: 'node 08', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm B', transmissionCount: 3, acknowledged: true },
  { id: 'alarm-10', occurredAt: '2026. 01. 15 10:20:30', level: 'info', nodeId: 'node-01', nodeName: 'node 01', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm A', transmissionCount: 3, acknowledged: false },
]

/** 알람 정책 fixture (Figma 10:46335) — 대상 자원 수 = targets.length (모달 정합) */
export const ALARM_POLICY_FIXTURES: AlarmPolicyViewModel[] = Array.from({ length: 10 }, (_, index) => ({
  id: `policy-${String(index + 1).padStart(2, '0')}`,
  name: index % 2 === 0 ? 'Policy A' : 'Policy B',
  targets: [
    { name: 'node 01', alias: 'A팀 노드', resourceId: '33dfg84n489df4323d84' },
    { name: 'node 02', alias: 'A팀 노드', resourceId: '41ab23c556ef7788a901' },
  ],
  criterion: 'CPU used > 80%',
  level: index % 3 === 0 ? 'critical' : 'warning',
  creator: 'admin',
  createdAt: '2026. 01. 15 10:20:30',
}))

/** 역할 요약 fixture (Figma 10:44313) — 노드 수치는 노드 fixture 집계와 모순 없게 */
export const ROLE_SUMMARY_FIXTURES: RoleSummaryViewModel[] = [
  { roleId: 'role-admin', memberCount: 48, zoneCount: 48, nodeCount: 8, vmCount: 48, runningCount: 5, pendingCount: 28, stopCount: 2, errorCount: 1 },
  { roleId: 'role-a', memberCount: 12, zoneCount: 1, nodeCount: 8, vmCount: 1, runningCount: 5, pendingCount: 0, stopCount: 2, errorCount: 1 },
]

/* ── 009 확장 fixture (specs/009-gpu-observability) ── */

/**
 * 가상머신 요약 — 트리 vm 항목·그룹 화면 목록·Top 5·집계 카드의 단일 근원(FR-020).
 * fileSystem은 2건만 수집 — Top 5 미수집 재현(008 Q4 원칙 승계).
 */
export const VM_SUMMARY_FIXTURES: VmSummaryViewModel[] = [
  { id: 'vm-01', name: 'vm 01', alias: 'AI 학습 VM', status: 'running', ip: '10.0.10.1', cpuPercent: 92, memory: { usedCount: 224, totalCount: 254, percent: 88 }, fileSystem: { usedCount: 190, totalCount: 254, percent: 75 } },
  { id: 'vm-02', name: 'vm 02', alias: null, status: 'running', ip: '10.0.10.2', cpuPercent: 81, memory: { usedCount: 170, totalCount: 254, percent: 67 }, fileSystem: { usedCount: 110, totalCount: 254, percent: 43 } },
  { id: 'vm-03', name: 'vm 03', alias: null, status: 'running', ip: '10.0.10.3', cpuPercent: 58, memory: { usedCount: 120, totalCount: 254, percent: 47 }, fileSystem: null },
  { id: 'vm-04', name: 'vm 04', alias: '검증용', status: 'running', ip: '10.0.10.4', cpuPercent: 44, memory: { usedCount: 100, totalCount: 254, percent: 39 }, fileSystem: null },
  { id: 'vm-05', name: 'vm 05', alias: null, status: 'running', ip: '10.0.10.5', cpuPercent: 27, memory: { usedCount: 80, totalCount: 254, percent: 31 }, fileSystem: null },
  { id: 'vm-06', name: 'vm 06', alias: null, status: 'stop', ip: '10.0.10.6', cpuPercent: 9, memory: { usedCount: 30, totalCount: 254, percent: 12 }, fileSystem: null },
  { id: 'vm-07', name: 'vm 07', alias: '백업 VM', status: 'stop', ip: '10.0.10.7', cpuPercent: 6, memory: { usedCount: 24, totalCount: 254, percent: 9 }, fileSystem: null },
  { id: 'vm-08', name: 'vm 08', alias: null, status: 'error', ip: '10.0.10.8', cpuPercent: 11, memory: { usedCount: 28, totalCount: 254, percent: 11 }, fileSystem: null },
]

/** 개별 가상머신 개요 fixture (Figma 10:46612) — 모든 vm 링크가 상세로 이어진다(FR-020) */
export const VM_DETAIL_FIXTURES: VmDetailViewModel[] = VM_SUMMARY_FIXTURES.map((vm, index) => ({
  vmId: vm.id,
  lastUpdatedAt: '2026. 03. 10 12:43:10',
  metrics: {
    cpuPercent: vm.cpuPercent ?? 0,
    memoryPercent: vm.memory?.percent ?? 0,
    memoryFreeGb: 120,
    memoryTotalGb: 500,
    fsPercent: vm.fileSystem?.percent ?? 0,
    fsFreeGb: 120,
    fsTotalGb: 500,
    networkRxGb: 85,
    networkTxGb: 45,
    gpuPercent: 85 - index * 4,
  },
  summarySeries: [
    makeSeries('CPU Utilization', '%', [38, 55, 49, 72, vm.cpuPercent ?? 0]),
    makeSeries('Memory Utilization', '%', [30, 42, 47, 55, vm.memory?.percent ?? 0]),
    makeSeries('File System Utilization', '%', [28, 31, 36, 40, vm.fileSystem?.percent ?? 42]),
    makeSeries('Network Traffic', 'GB', [18, 42, 30, 61, 48]),
    makeSeries('GPU Utilization', '%', [50, 66, 60, 77, 82]),
    makeSeries('VRAM Utilization', '%', [40, 47, 44, 58, 55]),
  ],
  info: {
    id: `d8ae0a46-1d11-4685-bef0-52ac87faba9${index}`,
    deploymentZone: 'Openstack-GPU',
    ip: vm.ip,
    network: '-',
    image: '-',
    systemStatus: '미수집',
    vmSystemName: vm.name.replace(' ', ''),
    project: 'admin',
    specification: '8-16-100-gpu',
    nodeName: '-',
    catalog: '-',
  },
}))

/** vm GPU 그룹 fixture (Figma 10:46787) — items id는 트리 vm-gpu-01/02와 일치 */
export const VM_GPU_GROUP_FIXTURE: VmGpuGroupViewModel = {
  totalCount: 12,
  maxUtilPercent: 80,
  avgUtilPercent: 52,
  avgMemUtil: 48,
  maxMemUtil: 28,
  recentAlarmCount: 16,
  items: [
    { id: 'vm-gpu-01', instanceName: 'GPU-01', gpuType: 'PassThrough', utilCurrent: 75, utilAvg: 50, memUtilCurrent: 40, memUtilAvg: 20, vramUsedGb: 54.4, vramAllocGb: 80, collectStatus: 'healthy', recentAlarmCount: 8 },
    { id: 'vm-gpu-02', instanceName: 'GPU-02', gpuType: 'MIG', utilCurrent: 61, utilAvg: 43, memUtilCurrent: 34, memUtilAvg: 17, vramUsedGb: 40.6, vramAllocGb: 80, collectStatus: 'healthy', recentAlarmCount: 2 },
  ],
}

/** vm GPU 인스턴스 개요 fixture (Figma 10:46948) */
export const GPU_INSTANCE_DETAIL_FIXTURES: GpuInstanceDetailViewModel[] = [
  {
    id: 'vm-gpu-01',
    utilizationPercent: 72,
    memUtilPercent: 80,
    ramUsedGb: 54.4,
    ramTotalGb: 80,
    powerW: 150,
    temperatureC: 50,
    fanSpeedPercent: 50,
    allocation: {
      instanceName: 'gpu-instance-01',
      vmName: 'vm1',
      gpuType: 'PassThrough',
      mappedPhysicalGpu: 'GPU-01',
      vramAllocGb: 80,
      vramUsedText: '68.2 GB (85%)',
      licenseStatus: '활성화',
    },
    info: {
      model: 'NVIDIA A100-SXM4-80GB',
      uuid: 'sa98f7s89d7f98a79f',
      cudaVersion: '12.1',
      driverVersion: '109.13.3',
      collectStatus: '정상',
      lastCollectedAt: '2026. 03. 10 10:45:30',
    },
  },
  {
    id: 'vm-gpu-02',
    utilizationPercent: 61,
    memUtilPercent: 66,
    ramUsedGb: 40.6,
    ramTotalGb: 80,
    powerW: 132,
    temperatureC: 47,
    fanSpeedPercent: 45,
    allocation: {
      instanceName: 'gpu-instance-02',
      vmName: 'vm1',
      gpuType: 'MIG',
      mappedPhysicalGpu: 'GPU-02',
      vramAllocGb: 80,
      vramUsedText: '40.6 GB (51%)',
      licenseStatus: '활성화',
    },
    info: {
      model: 'NVIDIA A100-SXM4-80GB',
      uuid: 'bb12c3d4e5f6a7b8c9',
      cudaVersion: '12.1',
      driverVersion: '109.13.3',
      collectStatus: '정상',
      lastCollectedAt: '2026. 03. 10 10:45:30',
    },
  },
]

/** vm 참조 알람 — vm 그룹 알람 탭 스코프용(대상 자원 id = vm id) */
export const VM_ALARM_HISTORY_FIXTURES: AlarmHistoryViewModel[] = [
  { id: 'vm-alarm-01', occurredAt: '2026. 01. 15 10:20:30', level: 'critical', nodeId: 'vm-01', nodeName: 'vm 01', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm A', transmissionCount: 3, acknowledged: false },
  { id: 'vm-alarm-02', occurredAt: '2026. 01. 15 10:20:30', level: 'warning', nodeId: 'vm-02', nodeName: 'vm 02', criterion: 'CPU used > 80%', observedValue: '81 %', policyName: 'Alarm B', transmissionCount: 3, acknowledged: true },
  { id: 'vm-alarm-03', occurredAt: '2026. 01. 15 10:20:30', level: 'info', nodeId: 'vm-08', nodeName: 'vm 08', criterion: 'CPU used > 80%', observedValue: '92 %', policyName: 'Alarm A', transmissionCount: 3, acknowledged: false },
]

/* ── 사이드패널 fixture (Figma 10:77078 — FR-013~017) ── */

/** 수집 상태 패널(카테고리) 상단 요약 (10:81578) — 시각은 고정 문자열(FR-019) */
export const COLLECT_OVERVIEW_FIXTURE: CollectOverviewViewModel = {
  targetGpuCount: 2,
  healthyGpuCount: 1,
  failedGpuCount: 1,
  lastCollectedAt: '5초 전',
  intervalText: '10초',
}

/** GPU별 수집 상태 — Healthy·Failed·NO DATA 3종 전부 재현 (10:81578·10:81986) */
export const GPU_COLLECT_STATUS_FIXTURES: GpuCollectStatusViewModel[] = [
  {
    gpuId: 'gpu-01',
    gpuName: 'GPU 01',
    model: 'NVIDIA A100',
    health: 'failed',
    statusChipLabel: '실패',
    lastCollectedText: '3초 전',
    collectedCount: 4,
    totalCount: 7,
    metrics: [
      { name: 'GPU Utilization', collected: true },
      { name: 'Temperature', collected: true },
      { name: 'Fan Speed', collected: true },
      { name: 'PCIe Replay Counter', collected: true },
      { name: 'Clocks Event Reasons', collected: false },
      { name: 'NVLink Throughput', collected: false },
      { name: 'Memory Utilization', collected: false },
    ],
  },
  {
    gpuId: 'gpu-02',
    gpuName: 'GPU 02',
    model: 'NVIDIA A100',
    health: 'healthy',
    statusChipLabel: '성공,완료',
    lastCollectedText: '3초 전',
    collectedCount: 7,
    totalCount: 7,
    metrics: [
      { name: 'GPU Utilization', collected: true },
      { name: 'Temperature', collected: true },
      { name: 'Fan Speed', collected: true },
      { name: 'PCIe Replay Counter', collected: true },
      { name: 'Clocks Event Reasons', collected: true },
      { name: 'NVLink Throughput', collected: true },
      { name: 'Memory Utilization', collected: true },
    ],
  },
  {
    gpuId: 'gpu-03',
    gpuName: 'GPU 02',
    model: 'NVIDIA A100',
    health: 'no-data',
    statusChipLabel: 'NO DATA',
    lastCollectedText: '-',
    collectedCount: null,
    totalCount: null,
    metrics: [],
  },
]

/** PCIe Replay Counter 패널 (10:82148) — 증가분은 표시 문자열 */
export const PCIE_REPLAY_FIXTURE: PcieReplayViewModel = {
  perGpu: [
    { gpuId: 'gpu-01', gpuLabel: 'GPU-01', cumulative: 847, lastHourDelta: '+12', lastDayDelta: '+38' },
    { gpuId: 'gpu-02', gpuLabel: 'GPU-02', cumulative: 53, lastHourDelta: '+0', lastDayDelta: '+1' },
  ],
  trendSeries: [
    {
      gpuId: 'gpu-01',
      gpuLabel: 'GPU-01',
      points: [
        { time: '12.09', value: 12 },
        { time: '12.10', value: 18 },
        { time: '12.11', value: 9 },
        { time: '12.12', value: 26 },
        { time: '12.13', value: 38 },
      ],
    },
    {
      gpuId: 'gpu-02',
      gpuLabel: 'GPU-02',
      points: [
        { time: '12.09', value: 0 },
        { time: '12.10', value: 1 },
        { time: '12.11', value: 0 },
        { time: '12.12', value: 0 },
        { time: '12.13', value: 1 },
      ],
    },
  ],
}

/** Clocks Event Reasons 패널 (10:82512·10:82856) — 이벤트 9종 Figma 순서 고정 */
export const CLOCKS_EVENT_FIXTURE: ClocksEventViewModel = {
  eventNames: [
    'DISPLAY_CLK',
    'HW_PWR_BRAKE',
    'HW_THERMAL',
    'SW_THERMAL',
    'SYNC_BOOST',
    'HW_SLOWDOWN',
    'SW_POWER_CAP',
    'APP_CLOCKS',
    'GPU_IDLE',
  ],
  perGpu: [
    {
      gpuId: 'gpu-01',
      gpuLabel: 'GPU-01',
      activeEvents: ['DISPLAY_CLK', 'HW_PWR_BRAKE', 'HW_THERMAL', 'SW_THERMAL', 'SYNC_BOOST', 'HW_SLOWDOWN'],
    },
    { gpuId: 'gpu-02', gpuLabel: 'GPU-02', activeEvents: ['GPU_IDLE'] },
  ],
  guides: [
    {
      gpuId: 'gpu-01',
      gpuLabel: 'GPU-01',
      model: 'NVIDIA A100',
      reasons: ['HW_PWR_BRAKE', 'HW_THERMAL', 'SW_THERMAL', 'SYNC_BOOST'],
      guideText:
        '전력 브레이크와 열 제한이 동시에 활성화되어 클럭이 제한되고 있습니다. 전원 공급과 냉각 상태를 점검하세요.',
    },
    {
      gpuId: 'gpu-02',
      gpuLabel: 'GPU-02',
      model: 'NVIDIA A100',
      reasons: ['GPU_IDLE'],
      guideText: '유휴 상태로 클럭이 낮게 유지되고 있습니다. 워크로드가 배정되면 자동으로 해제됩니다.',
    },
  ],
}

/**
 * XID Errors 패널 (10:82936·10:83559) — 해석 후보 다중·단일 두 변형 재현(FR-017).
 * 후보 제목·원인 칩·안내 골격은 Figma 문구 그대로, placeholder는 예시 문장으로 대체(FR-018).
 */
export const XID_SUMMARY_FIXTURE: XidSummaryViewModel = {
  totalCount: 3,
  lastOccurredText: '3시간 전',
  entries: [
    {
      id: 'xid-01',
      xidCode: 'XID 4',
      gpuId: 'gpu-01',
      gpuLabel: 'GPU 01',
      occurredText: '3시간 전',
      recurrence24hText: '3회',
      workloadUtilPercent: 88,
      workloadVramPercent: 64,
      interpretation: {
        kind: 'candidates',
        noticeText: '해석 후보 2개 — 실제 원인은 하나입니다. 로그·맥락으로 직접 확인하세요.',
        candidates: [
          {
            title: '손상되거나 잘못된 푸시 버퍼 스트림',
            subtitle: 'Invalid or corrupted push buffer stream',
            causeTags: ['드라이버 오류', '시스템 메모리 손상', '버스 오류', 'FB 손상'],
          },
          {
            title: 'GPU 세마포어 타임아웃',
            subtitle: 'GPU semaphore timeout',
            causeTags: ['드라이버 오류', '사용자 앱 오류', '시스템 메모리 손상', '버스 오류', 'FB 손상'],
          },
        ],
      },
    },
    {
      id: 'xid-02',
      xidCode: 'XID 4',
      gpuId: 'gpu-01',
      gpuLabel: 'GPU 01',
      occurredText: '3시간 전',
      recurrence24hText: '1회',
      workloadUtilPercent: 88,
      workloadVramPercent: 64,
      interpretation: {
        kind: 'single',
        reason: 'GPU 커널 실행이 예정 시간 안에 완료되지 않아 타임아웃이 발생했습니다.',
        immediateAction: '해당 GPU에서 실행 중인 워크로드를 재시작하고 동일 오류의 재발 여부를 확인하세요.',
        investigation: '드라이버 로그와 애플리케이션 로그에서 동일 시각의 오류 기록을 대조해 원인을 좁히세요.',
        precisionGuide: '재발 시 정밀 진단(드라이버 덤프·메모리 테스트) 수행을 권장합니다.',
      },
    },
    {
      id: 'xid-03',
      xidCode: 'XID 4',
      gpuId: 'gpu-02',
      gpuLabel: 'GPU 02',
      occurredText: '3시간 전',
      recurrence24hText: '1회',
      workloadUtilPercent: 41,
      workloadVramPercent: 30,
      interpretation: {
        kind: 'candidates',
        noticeText: '해석 후보 2개 — 실제 원인은 하나입니다. 로그·맥락으로 직접 확인하세요.',
        candidates: [
          {
            title: '손상되거나 잘못된 푸시 버퍼 스트림',
            subtitle: 'Invalid or corrupted push buffer stream',
            causeTags: ['드라이버 오류', '시스템 메모리 손상', '버스 오류', 'FB 손상'],
          },
          {
            title: 'GPU 세마포어 타임아웃',
            subtitle: 'GPU semaphore timeout',
            causeTags: ['드라이버 오류', '사용자 앱 오류', '버스 오류'],
          },
        ],
      },
    },
  ],
}
