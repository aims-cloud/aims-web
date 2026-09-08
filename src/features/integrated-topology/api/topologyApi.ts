import { apiClient } from '../../../shared/api'

/**
 * 통합 토폴로지 API DTO + fetch (specs/024-integrated-topology/contracts/api-contract.md).
 * Swagger 태그 `통합 토폴로지`(2026-09-08 실측). 모든 필드는 Swagger에 required 미기재라 optional.
 * 인증·envelope 언래핑·401/403 갱신은 023 공통 apiClient가 담당한다(research R-03).
 *
 * TOPOLOGY-API-UI-DIFF-012: Swagger의 `NetworkNode{serverId,vmName,ip,status}`는 문서 생성 시
 * 이름 충돌로 덮어쓰인 스키마다. 실측 응답(네트워크 id·name·status·adminStateUp·mtu·shared·external·
 * subnets[] → 서브넷 id·name·cidr·gatewayIp·ports[] → 포트 portId·vmId·vmName·status·ipAddress·macAddress)을
 * 계약으로 채택한다. 불일치는 mapper의 MappingError로 노출한다.
 */

const BASE = '/api/v1/topology'

export interface DeployZoneResponse {
  name?: string
  provider?: string
  configured?: boolean
}

export interface PortNodeResponse {
  portId?: string
  vmId?: string
  vmName?: string
  status?: string
  ipAddress?: string
  macAddress?: string
}

export interface SubnetNodeResponse {
  id?: string
  name?: string
  cidr?: string
  gatewayIp?: string | null
  ports?: PortNodeResponse[]
}

export interface NetworkNodeResponse {
  id?: string
  name?: string
  status?: string
  adminStateUp?: boolean
  mtu?: number
  shared?: boolean
  external?: boolean
  subnets?: SubnetNodeResponse[]
}

export interface ExternalGatewayRefResponse {
  networkId?: string
  networkName?: string
  ipAddress?: string
}

export interface RouterNodeResponse {
  id?: string
  name?: string
  status?: string
  adminStateUp?: boolean
  staticRouteCount?: number
  externalGateway?: ExternalGatewayRefResponse | null
  networks?: NetworkNodeResponse[]
}

export interface NetworkProjectResponse {
  id?: string
  name?: string
  routers?: RouterNodeResponse[]
  routersWithoutGateway?: RouterNodeResponse[]
  unconnectedNetworks?: NetworkNodeResponse[]
  /** 항목 형태 미확정(실측 빈 배열) — 네트워크 형태로 검증(DIFF-012). */
  externalNetworks?: NetworkNodeResponse[]
}

export interface VmSummaryResponse {
  id?: string
  name?: string
  status?: string
}

export interface ComputeProjectResponse {
  id?: string
  name?: string
  vms?: VmSummaryResponse[]
}

export interface ComputeHostResponse {
  name?: string
  state?: string
  status?: string
  projects?: ComputeProjectResponse[]
}

export interface ComputeZoneResponse {
  name?: string
  available?: boolean
  hosts?: ComputeHostResponse[]
}

export interface ProjectRefResponse {
  id?: string
  name?: string
}

export interface TopologyTreeResponse {
  deployZone?: string
  provider?: string
  networkLayer?: { projects?: NetworkProjectResponse[] }
  computeLayer?: { zones?: ComputeZoneResponse[]; projectsWithoutVm?: ProjectRefResponse[] }
}

// ── 상세 ─────────────────────────────────────────────────────────
export interface SubnetDetailResponse {
  id?: string
  name?: string
  cidr?: string
  ipVersion?: number
  gatewayIp?: string | null
  enableDhcp?: boolean
  portCount?: number
}

export interface PortDetailResponse {
  subnetId?: string
  subnetName?: string
  vmId?: string
  vmName?: string
  ipAddress?: string
  macAddress?: string
  status?: string
  adminStateUp?: boolean
}

export interface NetworkDetailResponse {
  id?: string
  name?: string
  status?: string
  adminStateUp?: boolean
  networkType?: string
  mtu?: number
  shared?: boolean
  external?: boolean
  subnets?: SubnetDetailResponse[]
  ports?: PortDetailResponse[]
}

export interface RouterInterfaceResponse {
  ip?: string
  networkId?: string
  networkName?: string
  subnetId?: string
  subnetName?: string
}

export interface StaticRouteResponse {
  destination?: string
  nexthop?: string
}

export interface RouterDetailResponse {
  id?: string
  name?: string
  status?: string
  adminStateUp?: boolean
  distributed?: boolean
  createdAt?: string
  externalGateway?: ExternalGatewayRefResponse | null
  interfaces?: RouterInterfaceResponse[]
  staticRoutes?: StaticRouteResponse[]
}

export interface ServerIpResponse {
  networkName?: string
  ipAddress?: string
}

export interface ProjectVmResponse {
  id?: string
  name?: string
  status?: string
  powerState?: string
  vcpus?: number
  ramMb?: number
  diskGb?: number
  ips?: ServerIpResponse[]
}

export interface ProjectDetailResponse {
  id?: string
  name?: string
  domain?: string
  enabled?: boolean
  runningVms?: number
  totalVms?: number
  createdAt?: string
  vms?: ProjectVmResponse[]
}

export interface SecurityGroupRuleResponse {
  securityGroup?: string
  direction?: string
  etherType?: string
  protocol?: string
  portRange?: string
  remoteIpPrefix?: string
  remoteGroup?: string
}

export interface ServerDetailResponse {
  id?: string
  name?: string
  status?: string
  powerState?: string
  vcpus?: number
  ramMb?: number
  diskGb?: number
  imageName?: string
  flavorName?: string
  ips?: ServerIpResponse[]
  securityGroupRules?: SecurityGroupRuleResponse[]
}

export interface HypervisorDetailResponse {
  name?: string
  hostIp?: string
  availabilityZone?: string
  service?: string
  state?: string
  status?: string
  hypervisorType?: string
  vcpusUsed?: number
  vcpus?: number
  memoryUsedMb?: number
  memoryMb?: number
  diskUsedGb?: number
  diskGb?: number
  runningVms?: number
}

// ── fetch ─────────────────────────────────────────────────────────
export function fetchDeployZones(signal?: AbortSignal) {
  return apiClient.get<DeployZoneResponse[]>(`${BASE}/deploy-zones`, { signal })
}

export interface TopologyTreeParams {
  /**
   * TOPOLOGY-API-UI-DIFF-006: Swagger에 정의된 파라미터. 설명상 "다중 연결 확장 대비용으로
   * 현재는 무시됨" — 선택한 배포영역 name을 그대로 보내고 그 사실을 UI에 안내한다.
   * 존재하지 않는 zoneId 등은 만들지 않는다.
   */
  deployZone?: string
}

export function fetchTopologyTree(params: TopologyTreeParams, signal?: AbortSignal) {
  return apiClient.get<TopologyTreeResponse>(BASE, { params: { deployZone: params.deployZone }, signal })
}

export function fetchNetworkDetail(id: string, signal?: AbortSignal) {
  return apiClient.get<NetworkDetailResponse>(`${BASE}/networks/${encodeURIComponent(id)}`, { signal })
}

export function fetchRouterDetail(id: string, signal?: AbortSignal) {
  return apiClient.get<RouterDetailResponse>(`${BASE}/routers/${encodeURIComponent(id)}`, { signal })
}

export function fetchProjectDetail(id: string, signal?: AbortSignal) {
  return apiClient.get<ProjectDetailResponse>(`${BASE}/projects/${encodeURIComponent(id)}`, { signal })
}

export function fetchServerDetail(id: string, signal?: AbortSignal) {
  return apiClient.get<ServerDetailResponse>(`${BASE}/servers/${encodeURIComponent(id)}`, { signal })
}

export function fetchHypervisorDetail(hostname: string, signal?: AbortSignal) {
  return apiClient.get<HypervisorDetailResponse>(`${BASE}/hypervisors/${encodeURIComponent(hostname)}`, { signal })
}

// TOPOLOGY-API-UI-DIFF-014: `GET /topology/ports/{id}`(외부 게이트웨이 포트 상세)는 메인 응답의
// ExternalGatewayRef에 포트 id가 없어 호출할 식별자가 없다 → fetch 함수를 만들지 않는다.
