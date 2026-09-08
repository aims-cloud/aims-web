/**
 * 통합 토폴로지 도메인·상세·그래프 타입 (specs/024-integrated-topology/data-model.md).
 * DTO는 api/topologyApi.ts, 변환은 api/topologyMapper.ts.
 */

// ── 배포영역 ──────────────────────────────────────────────────────
/** 식별자는 name (API에 id 없음 — TOPOLOGY-API-UI-DIFF-006). */
export interface DeployZone {
  name: string
  provider: string
  configured: boolean
}

// ── 상태 (서로 다른 enum을 합치지 않는다 — research R-06) ──────────
export type VmStatusKind = 'active' | 'shutoff' | 'paused' | 'unknown'
export interface VmStatus {
  kind: VmStatusKind
  raw: string
}

export type ResourceStatusKind = 'active' | 'down' | 'error' | 'unknown'
/** 네트워크·라우터·포트 status. */
export interface ResourceStatus {
  kind: ResourceStatusKind
  raw: string
}

export interface HostState {
  state: 'up' | 'down' | 'unknown'
  status: 'enabled' | 'disabled' | 'unknown'
  rawState: string
  rawStatus: string
}

// ── 네트워크 레이어 ───────────────────────────────────────────────
export interface TopologyTree {
  deployZone: string
  provider: string
  network: NetworkLayer
  compute: ComputeLayer
}

export interface NetworkLayer {
  projects: NetworkProject[]
}

export interface NetworkProject {
  id: string
  name: string
  /** 외부 게이트웨이 있는 라우터 — 그룹 소속은 배열 위치로 결정(TOPOLOGY-API-UI-DIFF-008). */
  routers: Router[]
  routersWithoutGateway: Router[]
  unconnectedNetworks: Network[]
  externalNetworks: Network[]
}

export interface ExternalGateway {
  networkId: string
  networkName: string
  ipAddress: string
}

export interface Router {
  id: string
  name: string
  status: ResourceStatus
  adminStateUp: boolean | undefined
  staticRouteCount: number | undefined
  externalGateway: ExternalGateway | null
  networks: Network[]
}

export interface Network {
  id: string
  name: string
  status: ResourceStatus
  adminStateUp: boolean | undefined
  mtu: number | undefined
  shared: boolean | undefined
  external: boolean | undefined
  subnets: Subnet[]
}

export interface Subnet {
  id: string
  name: string
  cidr: string
  gatewayIp: string | null
  /** 빈 배열은 정상 — "포트 없음"(FR-010). */
  ports: Port[]
}

export interface Port {
  portId: string
  vmId: string | undefined
  vmName: string
  status: ResourceStatus
  ipAddress: string
  macAddress: string
}

// ── 컴퓨트 레이어 ─────────────────────────────────────────────────
export interface ComputeLayer {
  zones: Zone[]
  projectsWithoutVm: ProjectRef[]
}

/** 식별자 name (TOPOLOGY-API-UI-DIFF-010). */
export interface Zone {
  name: string
  available: boolean
  hosts: Host[]
}

/** 식별자 name = /topology/hypervisors/{hostname}. */
export interface Host {
  name: string
  state: HostState
  projects: ComputeProject[]
}

export interface ComputeProject {
  id: string
  name: string
  vms: Vm[]
}

export interface Vm {
  id: string
  name: string
  status: VmStatus
}

export interface ProjectRef {
  id: string
  name: string
}

// ── 상세 (지연 조회) ──────────────────────────────────────────────
export interface SubnetDetail {
  id: string
  name: string
  cidr: string
  ipVersion: number | undefined
  gatewayIp: string | null
  enableDhcp: boolean | undefined
  portCount: number | undefined
}

export interface PortDetail {
  subnetId: string | undefined
  subnetName: string
  vmId: string | undefined
  vmName: string
  ipAddress: string
  macAddress: string
  status: ResourceStatus
  adminStateUp: boolean | undefined
}

export interface NetworkDetail {
  id: string
  name: string
  status: ResourceStatus
  adminStateUp: boolean | undefined
  networkType: string | undefined
  mtu: number | undefined
  shared: boolean | undefined
  external: boolean | undefined
  subnets: SubnetDetail[]
  ports: PortDetail[]
}

export interface RouterInterface {
  ip: string
  networkId: string | undefined
  networkName: string
  subnetId: string | undefined
  subnetName: string
}

export interface StaticRoute {
  destination: string
  nexthop: string
}

export interface RouterDetail {
  id: string
  name: string
  status: ResourceStatus
  adminStateUp: boolean | undefined
  distributed: boolean | undefined
  createdAt: string | undefined
  externalGateway: ExternalGateway | null
  interfaces: RouterInterface[]
  staticRoutes: StaticRoute[]
}

export interface ServerIp {
  networkName: string
  ipAddress: string
}

export interface ProjectVm {
  id: string
  name: string
  status: VmStatus
  powerState: string | undefined
  vcpus: number | undefined
  ramMb: number | undefined
  diskGb: number | undefined
  ips: ServerIp[]
}

export interface ProjectDetail {
  id: string
  name: string
  domain: string | undefined
  enabled: boolean | undefined
  runningVms: number | undefined
  totalVms: number | undefined
  createdAt: string | undefined
  vms: ProjectVm[]
}

export interface SecurityGroupRule {
  securityGroup: string
  direction: string
  etherType: string
  protocol: string
  portRange: string
  remoteIpPrefix: string
  remoteGroup: string
}

export interface ServerDetail {
  id: string
  name: string
  status: VmStatus
  powerState: string | undefined
  vcpus: number | undefined
  ramMb: number | undefined
  diskGb: number | undefined
  imageName: string | undefined
  flavorName: string | undefined
  ips: ServerIp[]
  securityGroupRules: SecurityGroupRule[]
}

export interface HypervisorDetail {
  name: string
  hostIp: string | undefined
  availabilityZone: string | undefined
  service: string | undefined
  state: HostState
  hypervisorType: string | undefined
  vcpusUsed: number | undefined
  vcpus: number | undefined
  memoryUsedMb: number | undefined
  memoryMb: number | undefined
  diskUsedGb: number | undefined
  diskGb: number | undefined
  runningVms: number | undefined
}

export type TopologyDetail =
  | { kind: 'network'; data: NetworkDetail }
  | { kind: 'router'; data: RouterDetail }
  | { kind: 'project'; data: ProjectDetail }
  | { kind: 'vm'; data: ServerDetail }
  | { kind: 'host'; data: HypervisorDetail }

// ── 그래프 모델 (도메인 → 표시) ──────────────────────────────────
export type LayerKind = 'network' | 'compute'
export type ResourceKind = 'project' | 'router' | 'gateway' | 'network' | 'zone' | 'host' | 'vm'
export type NodeVariant = 'node' | 'card-network' | 'card-project-vms'
export type StatusTone = 'good' | 'neutral' | 'warning' | 'error'

export interface DisplayStatus {
  text: string
  tone: StatusTone
}

export interface PortRow {
  portId: string
  vmId: string | undefined
  vmName: string
  ipAddress: string
  macAddress: string
  status: DisplayStatus
}

export interface SubnetRow {
  id: string
  name: string
  cidr: string
  gatewayIp: string | null
  ports: PortRow[]
}

export interface VmRow {
  /** 표시 ID(카드 경로 + vm id) — 선택 대상. */
  displayId: string
  id: string
  name: string
  status: DisplayStatus
}

export interface NodeSize {
  width: number
  height: number
}

export interface DisplayNode {
  /** 표시 고유 ID(`${layer}:${경로}`). 자원 ID와 분리(TOPOLOGY-API-UI-DIFF-009). */
  id: string
  layer: LayerKind
  kind: ResourceKind
  /** 서버 자원 ID. zone/host는 name, gateway는 networkId. */
  resourceId: string
  variant: NodeVariant
  /** 유형 라벨(프로젝트·라우터·외부 게이트웨이·네트워크·가용영역·물리노드). */
  label: string
  name: string
  status: DisplayStatus | undefined
  /** 카드 보조 행("MTU 1442", "공유 네트워크", "101.79.72.43"…). */
  meta: string[]
  parentId: string | undefined
  groupId: string | undefined
  subnets: SubnetRow[] | undefined
  vms: VmRow[] | undefined
  size: NodeSize
}

export type GroupKind = 'routers-without-gateway' | 'unconnected-networks' | 'external-networks' | 'projects-without-vm'

export interface DisplayGroup {
  id: string
  layer: LayerKind
  kind: GroupKind
  title: string
  /** 그룹을 매단 부모 노드(프로젝트) — 컴퓨트 그룹은 undefined(레이어 루트). */
  parentNodeId: string | undefined
  childNodeIds: string[]
}

export interface DisplayEdge {
  id: string
  sourceId: string
  targetId: string
  style: 'solid' | 'dashed'
}

/** 상세 패널이 메인 응답에서 즉시 채울 원본 참조. */
export type ResourceRef =
  | { kind: 'project'; data: NetworkProject | ComputeProject | ProjectRef }
  | { kind: 'router'; data: Router }
  | { kind: 'gateway'; data: ExternalGateway }
  | { kind: 'network'; data: Network }
  | { kind: 'zone'; data: Zone }
  | { kind: 'host'; data: Host }
  | { kind: 'vm'; data: Vm }

export interface GraphModel {
  nodes: DisplayNode[]
  edges: DisplayEdge[]
  groups: DisplayGroup[]
  /** `${kind}:${resourceId}` → 원본. */
  resources: Map<string, ResourceRef>
  /** 선택 가능한 표시 ID 전체(노드 + VM 행) — 재조회 후 선택 정리용. */
  selectableIds: Set<string>
}

// ── 배치 ─────────────────────────────────────────────────────────
export interface PositionedNode extends DisplayNode {
  x: number
  y: number
}

export interface PositionedGroup extends DisplayGroup {
  x: number
  y: number
  width: number
  height: number
}

export interface PositionedEdge extends DisplayEdge {
  path: string
}

export interface LayerBand {
  y: number
  height: number
}

export interface LayoutResult {
  nodes: PositionedNode[]
  groups: PositionedGroup[]
  edges: PositionedEdge[]
  width: number
  height: number
  layers: { network?: LayerBand; compute?: LayerBand }
}

// ── UI 로컬 상태 ─────────────────────────────────────────────────
export interface LayerVisibility {
  compute: boolean
  network: boolean
}

export interface Selection {
  displayNodeId: string
  kind: ResourceKind
  resourceId: string
}

export interface Viewport {
  scale: number
  tx: number
  ty: number
}
