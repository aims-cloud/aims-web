import { toHostState, toResourceStatus, toVmStatus } from '../model/statusPresentation'
import type {
  ComputeLayer,
  ComputeProject,
  DeployZone,
  ExternalGateway,
  Host,
  HypervisorDetail,
  Network,
  NetworkDetail,
  NetworkLayer,
  NetworkProject,
  Port,
  PortDetail,
  ProjectDetail,
  ProjectRef,
  ProjectVm,
  Router,
  RouterDetail,
  RouterInterface,
  SecurityGroupRule,
  ServerDetail,
  ServerIp,
  StaticRoute,
  Subnet,
  SubnetDetail,
  TopologyTree,
  Vm,
  Zone,
} from '../types/topology'
import type {
  ComputeHostResponse,
  ComputeProjectResponse,
  ComputeZoneResponse,
  DeployZoneResponse,
  ExternalGatewayRefResponse,
  HypervisorDetailResponse,
  NetworkDetailResponse,
  NetworkNodeResponse,
  NetworkProjectResponse,
  PortDetailResponse,
  PortNodeResponse,
  ProjectDetailResponse,
  ProjectRefResponse,
  ProjectVmResponse,
  RouterDetailResponse,
  RouterInterfaceResponse,
  RouterNodeResponse,
  SecurityGroupRuleResponse,
  ServerDetailResponse,
  ServerIpResponse,
  StaticRouteResponse,
  SubnetDetailResponse,
  SubnetNodeResponse,
  TopologyTreeResponse,
  VmSummaryResponse,
} from './topologyApi'

/**
 * DTO → 도메인 mapper (specs/024-integrated-topology/data-model.md §1·§2).
 * 필수 구조(배열·식별자)만 검증하고 선택 필드는 undefined로 통과시킨다.
 * `0`·`false`·`null`·빈 배열은 값이다(FR-028) — 누락(undefined)과 구분한다.
 * 계약 불일치는 MappingError로 노출하고 빈 데이터로 숨기지 않는다(FR-006·FR-012a).
 * 메시지에는 필드 경로와 이유만 담고 값은 담지 않는다(alarm 선례).
 */
export class MappingError extends Error {
  readonly field: string
  constructor(field: string, reason: string) {
    super(`토폴로지 응답의 ${field} 필드를 해석할 수 없습니다 (${reason}).`)
    this.name = 'MappingError'
    this.field = field
  }
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value === '') throw new MappingError(field, '문자열 아님')
  return value
}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

/** 표시용 문자열 — 부재는 '' (표에서 '-'로 그린다). */
function stringOrEmpty(value: unknown, field: string): string {
  return optionalString(value, field) ?? ''
}

function requireBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') throw new MappingError(field, 'boolean 아님')
  return value
}

function optionalBoolean(value: unknown, field: string): boolean | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'boolean') throw new MappingError(field, 'boolean 아님')
  return value
}

function optionalNumber(value: unknown, field: string): number | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'number' || Number.isNaN(value)) throw new MappingError(field, '숫자 아님')
  return value
}

function nullableString(value: unknown, field: string): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') throw new MappingError(field, '문자열 아님')
  return value
}

function requireArray<T>(value: unknown, field: string): T[] {
  if (!Array.isArray(value)) throw new MappingError(field, '배열 아님')
  return value as T[]
}

function requireObject<T extends object>(value: unknown, field: string): T {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new MappingError(field, '객체 아님')
  return value as T
}

// ── 배포영역 ──────────────────────────────────────────────────────
export function mapDeployZones(raw: DeployZoneResponse[] | undefined): DeployZone[] {
  return requireArray<DeployZoneResponse>(raw, 'deploy-zones').map((zone, i) => ({
    name: requireString(zone.name, `deploy-zones[${i}].name`),
    provider: stringOrEmpty(zone.provider, `deploy-zones[${i}].provider`),
    // configured는 UI 분기 근거(DIFF-007)라 boolean 필수 — false로 기본 처리하지 않는다.
    configured: requireBoolean(zone.configured, `deploy-zones[${i}].configured`),
  }))
}

// ── 네트워크 레이어 ───────────────────────────────────────────────
function mapPort(raw: PortNodeResponse, field: string): Port {
  return {
    portId: requireString(raw.portId, `${field}.portId`),
    vmId: optionalString(raw.vmId, `${field}.vmId`),
    vmName: stringOrEmpty(raw.vmName, `${field}.vmName`),
    status: toResourceStatus(optionalString(raw.status, `${field}.status`)),
    ipAddress: stringOrEmpty(raw.ipAddress, `${field}.ipAddress`),
    macAddress: stringOrEmpty(raw.macAddress, `${field}.macAddress`),
  }
}

function mapSubnet(raw: SubnetNodeResponse, field: string): Subnet {
  return {
    id: requireString(raw.id, `${field}.id`),
    name: stringOrEmpty(raw.name, `${field}.name`),
    cidr: stringOrEmpty(raw.cidr, `${field}.cidr`),
    gatewayIp: nullableString(raw.gatewayIp, `${field}.gatewayIp`),
    ports: requireArray<PortNodeResponse>(raw.ports, `${field}.ports`).map((p, i) => mapPort(p, `${field}.ports[${i}]`)),
  }
}

function mapNetwork(raw: NetworkNodeResponse, field: string): Network {
  return {
    id: requireString(raw.id, `${field}.id`),
    name: stringOrEmpty(raw.name, `${field}.name`),
    status: toResourceStatus(optionalString(raw.status, `${field}.status`)),
    adminStateUp: optionalBoolean(raw.adminStateUp, `${field}.adminStateUp`),
    mtu: optionalNumber(raw.mtu, `${field}.mtu`),
    shared: optionalBoolean(raw.shared, `${field}.shared`),
    external: optionalBoolean(raw.external, `${field}.external`),
    subnets: requireArray<SubnetNodeResponse>(raw.subnets, `${field}.subnets`).map((s, i) =>
      mapSubnet(s, `${field}.subnets[${i}]`),
    ),
  }
}

function mapGateway(raw: ExternalGatewayRefResponse | null | undefined, field: string): ExternalGateway | null {
  if (raw === undefined || raw === null) return null
  const gw = requireObject<ExternalGatewayRefResponse>(raw, field)
  return {
    networkId: requireString(gw.networkId, `${field}.networkId`),
    networkName: stringOrEmpty(gw.networkName, `${field}.networkName`),
    ipAddress: stringOrEmpty(gw.ipAddress, `${field}.ipAddress`),
  }
}

function mapRouter(raw: RouterNodeResponse, field: string): Router {
  return {
    id: requireString(raw.id, `${field}.id`),
    name: stringOrEmpty(raw.name, `${field}.name`),
    status: toResourceStatus(optionalString(raw.status, `${field}.status`)),
    adminStateUp: optionalBoolean(raw.adminStateUp, `${field}.adminStateUp`),
    staticRouteCount: optionalNumber(raw.staticRouteCount, `${field}.staticRouteCount`),
    externalGateway: mapGateway(raw.externalGateway, `${field}.externalGateway`),
    networks: requireArray<NetworkNodeResponse>(raw.networks, `${field}.networks`).map((n, i) =>
      mapNetwork(n, `${field}.networks[${i}]`),
    ),
  }
}

function mapNetworkProject(raw: NetworkProjectResponse, field: string): NetworkProject {
  return {
    id: requireString(raw.id, `${field}.id`),
    name: stringOrEmpty(raw.name, `${field}.name`),
    routers: requireArray<RouterNodeResponse>(raw.routers, `${field}.routers`).map((r, i) =>
      mapRouter(r, `${field}.routers[${i}]`),
    ),
    routersWithoutGateway: requireArray<RouterNodeResponse>(raw.routersWithoutGateway, `${field}.routersWithoutGateway`).map(
      (r, i) => mapRouter(r, `${field}.routersWithoutGateway[${i}]`),
    ),
    unconnectedNetworks: requireArray<NetworkNodeResponse>(raw.unconnectedNetworks, `${field}.unconnectedNetworks`).map(
      (n, i) => mapNetwork(n, `${field}.unconnectedNetworks[${i}]`),
    ),
    // TOPOLOGY-API-UI-DIFF-012: externalNetworks 항목 형태는 실측(빈 배열)으로 확정되지 않았다.
    // 네트워크 형태로 검증하고, 다른 형태가 오면 MappingError로 그룹 경로를 명시해 노출한다.
    externalNetworks: requireArray<NetworkNodeResponse>(raw.externalNetworks, `${field}.externalNetworks`).map((n, i) =>
      mapNetwork(n, `${field}.externalNetworks[${i}]`),
    ),
  }
}

function mapNetworkLayer(raw: unknown): NetworkLayer {
  const layer = requireObject<{ projects?: NetworkProjectResponse[] }>(raw, 'networkLayer')
  return {
    projects: requireArray<NetworkProjectResponse>(layer.projects, 'networkLayer.projects').map((p, i) =>
      mapNetworkProject(p, `networkLayer.projects[${i}]`),
    ),
  }
}

// ── 컴퓨트 레이어 ─────────────────────────────────────────────────
function mapVm(raw: VmSummaryResponse, field: string): Vm {
  return {
    id: requireString(raw.id, `${field}.id`),
    name: stringOrEmpty(raw.name, `${field}.name`),
    status: toVmStatus(optionalString(raw.status, `${field}.status`)),
  }
}

function mapComputeProject(raw: ComputeProjectResponse, field: string): ComputeProject {
  return {
    id: requireString(raw.id, `${field}.id`),
    name: stringOrEmpty(raw.name, `${field}.name`),
    vms: requireArray<VmSummaryResponse>(raw.vms, `${field}.vms`).map((v, i) => mapVm(v, `${field}.vms[${i}]`)),
  }
}

function mapHost(raw: ComputeHostResponse, field: string): Host {
  return {
    // TOPOLOGY-API-UI-DIFF-010: 물리노드는 id가 없고 name이 식별자(hypervisors/{hostname}).
    name: requireString(raw.name, `${field}.name`),
    state: toHostState(optionalString(raw.state, `${field}.state`), optionalString(raw.status, `${field}.status`)),
    projects: requireArray<ComputeProjectResponse>(raw.projects, `${field}.projects`).map((p, i) =>
      mapComputeProject(p, `${field}.projects[${i}]`),
    ),
  }
}

function mapZone(raw: ComputeZoneResponse, field: string): Zone {
  return {
    name: requireString(raw.name, `${field}.name`),
    available: requireBoolean(raw.available, `${field}.available`),
    hosts: requireArray<ComputeHostResponse>(raw.hosts, `${field}.hosts`).map((h, i) => mapHost(h, `${field}.hosts[${i}]`)),
  }
}

function mapProjectRef(raw: ProjectRefResponse, field: string): ProjectRef {
  return {
    id: requireString(raw.id, `${field}.id`),
    name: stringOrEmpty(raw.name, `${field}.name`),
  }
}

function mapComputeLayer(raw: unknown): ComputeLayer {
  const layer = requireObject<{ zones?: ComputeZoneResponse[]; projectsWithoutVm?: ProjectRefResponse[] }>(raw, 'computeLayer')
  return {
    zones: requireArray<ComputeZoneResponse>(layer.zones, 'computeLayer.zones').map((z, i) =>
      mapZone(z, `computeLayer.zones[${i}]`),
    ),
    projectsWithoutVm: requireArray<ProjectRefResponse>(layer.projectsWithoutVm, 'computeLayer.projectsWithoutVm').map(
      (p, i) => mapProjectRef(p, `computeLayer.projectsWithoutVm[${i}]`),
    ),
  }
}

export function mapTopologyTree(raw: TopologyTreeResponse | undefined): TopologyTree {
  const tree = requireObject<TopologyTreeResponse>(raw, 'data')
  return {
    deployZone: stringOrEmpty(tree.deployZone, 'deployZone'),
    provider: stringOrEmpty(tree.provider, 'provider'),
    network: mapNetworkLayer(tree.networkLayer),
    compute: mapComputeLayer(tree.computeLayer),
  }
}

// ── 상세 ─────────────────────────────────────────────────────────
function mapSubnetDetail(raw: SubnetDetailResponse, field: string): SubnetDetail {
  return {
    id: requireString(raw.id, `${field}.id`),
    name: stringOrEmpty(raw.name, `${field}.name`),
    cidr: stringOrEmpty(raw.cidr, `${field}.cidr`),
    ipVersion: optionalNumber(raw.ipVersion, `${field}.ipVersion`),
    gatewayIp: nullableString(raw.gatewayIp, `${field}.gatewayIp`),
    enableDhcp: optionalBoolean(raw.enableDhcp, `${field}.enableDhcp`),
    portCount: optionalNumber(raw.portCount, `${field}.portCount`),
  }
}

function mapPortDetail(raw: PortDetailResponse, field: string): PortDetail {
  return {
    subnetId: optionalString(raw.subnetId, `${field}.subnetId`),
    subnetName: stringOrEmpty(raw.subnetName, `${field}.subnetName`),
    vmId: optionalString(raw.vmId, `${field}.vmId`),
    vmName: stringOrEmpty(raw.vmName, `${field}.vmName`),
    ipAddress: stringOrEmpty(raw.ipAddress, `${field}.ipAddress`),
    macAddress: stringOrEmpty(raw.macAddress, `${field}.macAddress`),
    status: toResourceStatus(optionalString(raw.status, `${field}.status`)),
    adminStateUp: optionalBoolean(raw.adminStateUp, `${field}.adminStateUp`),
  }
}

export function mapNetworkDetail(raw: NetworkDetailResponse | undefined): NetworkDetail {
  const d = requireObject<NetworkDetailResponse>(raw, 'network')
  return {
    id: requireString(d.id, 'network.id'),
    name: stringOrEmpty(d.name, 'network.name'),
    status: toResourceStatus(optionalString(d.status, 'network.status')),
    adminStateUp: optionalBoolean(d.adminStateUp, 'network.adminStateUp'),
    networkType: optionalString(d.networkType, 'network.networkType'),
    mtu: optionalNumber(d.mtu, 'network.mtu'),
    shared: optionalBoolean(d.shared, 'network.shared'),
    external: optionalBoolean(d.external, 'network.external'),
    subnets: requireArray<SubnetDetailResponse>(d.subnets, 'network.subnets').map((s, i) =>
      mapSubnetDetail(s, `network.subnets[${i}]`),
    ),
    ports: requireArray<PortDetailResponse>(d.ports, 'network.ports').map((p, i) => mapPortDetail(p, `network.ports[${i}]`)),
  }
}

function mapInterface(raw: RouterInterfaceResponse, field: string): RouterInterface {
  return {
    ip: stringOrEmpty(raw.ip, `${field}.ip`),
    networkId: optionalString(raw.networkId, `${field}.networkId`),
    networkName: stringOrEmpty(raw.networkName, `${field}.networkName`),
    subnetId: optionalString(raw.subnetId, `${field}.subnetId`),
    subnetName: stringOrEmpty(raw.subnetName, `${field}.subnetName`),
  }
}

function mapStaticRoute(raw: StaticRouteResponse, field: string): StaticRoute {
  return {
    destination: stringOrEmpty(raw.destination, `${field}.destination`),
    nexthop: stringOrEmpty(raw.nexthop, `${field}.nexthop`),
  }
}

export function mapRouterDetail(raw: RouterDetailResponse | undefined): RouterDetail {
  const d = requireObject<RouterDetailResponse>(raw, 'router')
  return {
    id: requireString(d.id, 'router.id'),
    name: stringOrEmpty(d.name, 'router.name'),
    status: toResourceStatus(optionalString(d.status, 'router.status')),
    adminStateUp: optionalBoolean(d.adminStateUp, 'router.adminStateUp'),
    distributed: optionalBoolean(d.distributed, 'router.distributed'),
    createdAt: optionalString(d.createdAt, 'router.createdAt'),
    externalGateway: mapGateway(d.externalGateway, 'router.externalGateway'),
    interfaces: requireArray<RouterInterfaceResponse>(d.interfaces, 'router.interfaces').map((r, i) =>
      mapInterface(r, `router.interfaces[${i}]`),
    ),
    staticRoutes: requireArray<StaticRouteResponse>(d.staticRoutes, 'router.staticRoutes').map((r, i) =>
      mapStaticRoute(r, `router.staticRoutes[${i}]`),
    ),
  }
}

function mapServerIp(raw: ServerIpResponse, field: string): ServerIp {
  return {
    networkName: stringOrEmpty(raw.networkName, `${field}.networkName`),
    ipAddress: stringOrEmpty(raw.ipAddress, `${field}.ipAddress`),
  }
}

function mapProjectVm(raw: ProjectVmResponse, field: string): ProjectVm {
  return {
    id: requireString(raw.id, `${field}.id`),
    name: stringOrEmpty(raw.name, `${field}.name`),
    status: toVmStatus(optionalString(raw.status, `${field}.status`)),
    powerState: optionalString(raw.powerState, `${field}.powerState`),
    vcpus: optionalNumber(raw.vcpus, `${field}.vcpus`),
    ramMb: optionalNumber(raw.ramMb, `${field}.ramMb`),
    diskGb: optionalNumber(raw.diskGb, `${field}.diskGb`),
    ips: requireArray<ServerIpResponse>(raw.ips, `${field}.ips`).map((ip, i) => mapServerIp(ip, `${field}.ips[${i}]`)),
  }
}

export function mapProjectDetail(raw: ProjectDetailResponse | undefined): ProjectDetail {
  const d = requireObject<ProjectDetailResponse>(raw, 'project')
  return {
    id: requireString(d.id, 'project.id'),
    name: stringOrEmpty(d.name, 'project.name'),
    domain: optionalString(d.domain, 'project.domain'),
    enabled: optionalBoolean(d.enabled, 'project.enabled'),
    runningVms: optionalNumber(d.runningVms, 'project.runningVms'),
    totalVms: optionalNumber(d.totalVms, 'project.totalVms'),
    createdAt: optionalString(d.createdAt, 'project.createdAt'),
    vms: requireArray<ProjectVmResponse>(d.vms, 'project.vms').map((v, i) => mapProjectVm(v, `project.vms[${i}]`)),
  }
}

function mapRule(raw: SecurityGroupRuleResponse, field: string): SecurityGroupRule {
  return {
    securityGroup: stringOrEmpty(raw.securityGroup, `${field}.securityGroup`),
    direction: stringOrEmpty(raw.direction, `${field}.direction`),
    etherType: stringOrEmpty(raw.etherType, `${field}.etherType`),
    protocol: stringOrEmpty(raw.protocol, `${field}.protocol`),
    portRange: stringOrEmpty(raw.portRange, `${field}.portRange`),
    remoteIpPrefix: stringOrEmpty(raw.remoteIpPrefix, `${field}.remoteIpPrefix`),
    remoteGroup: stringOrEmpty(raw.remoteGroup, `${field}.remoteGroup`),
  }
}

export function mapServerDetail(raw: ServerDetailResponse | undefined): ServerDetail {
  const d = requireObject<ServerDetailResponse>(raw, 'server')
  return {
    id: requireString(d.id, 'server.id'),
    name: stringOrEmpty(d.name, 'server.name'),
    status: toVmStatus(optionalString(d.status, 'server.status')),
    powerState: optionalString(d.powerState, 'server.powerState'),
    vcpus: optionalNumber(d.vcpus, 'server.vcpus'),
    ramMb: optionalNumber(d.ramMb, 'server.ramMb'),
    diskGb: optionalNumber(d.diskGb, 'server.diskGb'),
    imageName: optionalString(d.imageName, 'server.imageName'),
    flavorName: optionalString(d.flavorName, 'server.flavorName'),
    ips: requireArray<ServerIpResponse>(d.ips, 'server.ips').map((ip, i) => mapServerIp(ip, `server.ips[${i}]`)),
    securityGroupRules: requireArray<SecurityGroupRuleResponse>(d.securityGroupRules, 'server.securityGroupRules').map(
      (r, i) => mapRule(r, `server.securityGroupRules[${i}]`),
    ),
  }
}

export function mapHypervisorDetail(raw: HypervisorDetailResponse | undefined): HypervisorDetail {
  const d = requireObject<HypervisorDetailResponse>(raw, 'hypervisor')
  return {
    name: requireString(d.name, 'hypervisor.name'),
    hostIp: optionalString(d.hostIp, 'hypervisor.hostIp'),
    availabilityZone: optionalString(d.availabilityZone, 'hypervisor.availabilityZone'),
    service: optionalString(d.service, 'hypervisor.service'),
    state: toHostState(optionalString(d.state, 'hypervisor.state'), optionalString(d.status, 'hypervisor.status')),
    hypervisorType: optionalString(d.hypervisorType, 'hypervisor.hypervisorType'),
    vcpusUsed: optionalNumber(d.vcpusUsed, 'hypervisor.vcpusUsed'),
    vcpus: optionalNumber(d.vcpus, 'hypervisor.vcpus'),
    memoryUsedMb: optionalNumber(d.memoryUsedMb, 'hypervisor.memoryUsedMb'),
    memoryMb: optionalNumber(d.memoryMb, 'hypervisor.memoryMb'),
    diskUsedGb: optionalNumber(d.diskUsedGb, 'hypervisor.diskUsedGb'),
    diskGb: optionalNumber(d.diskGb, 'hypervisor.diskGb'),
    runningVms: optionalNumber(d.runningVms, 'hypervisor.runningVms'),
  }
}
