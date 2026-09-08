# 데이터 모델: 통합 토폴로지

**Feature**: 024-integrated-topology | **계층**: DTO(`api/topologyApi.ts`) → 도메인(`types/topology.ts`, `api/topologyMapper.ts`) → 그래프(`model/graphModel.ts`, `model/layout.ts`) → UI 로컬 상태

DTO는 [contracts/api-contract.md](./contracts/api-contract.md) §1~3. 여기서는 도메인 이후를 정의한다.

## 1. 도메인 (mapper 출력, 불변)

```ts
// 배포영역
interface DeployZone { name: string; provider: string; configured: boolean }   // 식별자 = name (id 없음, DIFF-006)

// 상태 — 서로 다른 enum을 합치지 않는다(R-06)
type VmStatusKind = 'active' | 'shutoff' | 'paused' | 'unknown'
interface VmStatus { kind: VmStatusKind; raw: string }                 // raw '' 허용(부재)
type ResourceStatusKind = 'active' | 'down' | 'error' | 'unknown'
interface ResourceStatus { kind: ResourceStatusKind; raw: string }     // 네트워크·라우터·포트 status
interface HostState { state: 'up' | 'down' | 'unknown'; status: 'enabled' | 'disabled' | 'unknown'; rawState: string; rawStatus: string }

// 네트워크 레이어
interface TopologyTree { deployZone: string; provider: string; network: NetworkLayer; compute: ComputeLayer }
interface NetworkLayer { projects: NetworkProject[] }
interface NetworkProject {
  id: string; name: string
  routers: Router[]                 // 배열 위치가 그룹 소속(DIFF-008)
  routersWithoutGateway: Router[]
  unconnectedNetworks: Network[]
  externalNetworks: Network[]
}
interface Router { id: string; name: string; status: ResourceStatus; adminStateUp: boolean | undefined; staticRouteCount: number | undefined
  externalGateway: ExternalGateway | null; networks: Network[] }
interface ExternalGateway { networkId: string; networkName: string; ipAddress: string }   // 포트 id 없음(DIFF-014)
interface Network { id: string; name: string; status: ResourceStatus; adminStateUp: boolean | undefined
  mtu: number | undefined; shared: boolean | undefined; external: boolean | undefined; subnets: Subnet[] }
interface Subnet { id: string; name: string; cidr: string; gatewayIp: string | null; ports: Port[] }   // ports [] 정상
interface Port { portId: string; vmId: string | undefined; vmName: string; status: ResourceStatus; ipAddress: string; macAddress: string }

// 컴퓨트 레이어
interface ComputeLayer { zones: Zone[]; projectsWithoutVm: ProjectRef[] }
interface Zone { name: string; available: boolean; hosts: Host[] }                  // 식별자 name (DIFF-010)
interface Host { name: string; state: HostState; projects: ComputeProject[] }        // 식별자 name = hypervisors/{hostname}
interface ComputeProject { id: string; name: string; vms: Vm[] }
interface Vm { id: string; name: string; status: VmStatus }
interface ProjectRef { id: string; name: string }
```

검증 규칙(mapper): 필수 문자열 `id/name`(zone·host는 name) 부재 → `MappingError(field,'문자열 아님')`; 배열 필드 부재/비배열 → `MappingError(field,'배열 아님')`; `mtu`·`staticRouteCount`는 number 또는 undefined(문자열이면 오류); boolean 필드는 boolean 또는 undefined. `undefined`와 `0/false`를 구분한다(FR-028). `externalGateway` null·부재 모두 `null`.

`externalNetworks[]` 항목이 네트워크 형태 검증에 실패하면 MappingError → 오류 상태(DIFF-012 미확정 처리).

## 2. 상세 도메인 (지연 조회)

```ts
interface NetworkDetail { id; name; status: ResourceStatus; adminStateUp?: boolean; networkType?: string; mtu?: number; shared?: boolean; external?: boolean
  subnets: SubnetDetail[]; ports: PortDetail[] }
interface SubnetDetail { id; name; cidr; ipVersion?: number; gatewayIp: string | null; enableDhcp?: boolean; portCount?: number }
interface PortDetail { subnetId?; subnetName; vmId?; vmName; ipAddress; macAddress; status: ResourceStatus; adminStateUp?: boolean }
interface RouterDetail { id; name; status: ResourceStatus; adminStateUp?; distributed?; createdAt?: string; externalGateway: ExternalGateway | null
  interfaces: { ip; networkId?; networkName; subnetId?; subnetName }[]; staticRoutes: { destination; nexthop }[] }
interface ProjectDetail { id; name; domain?; enabled?; runningVms?; totalVms?; createdAt?; vms: ProjectVm[] }
interface ProjectVm { id; name; status: VmStatus; powerState?; vcpus?; ramMb?; diskGb?; ips: { networkName; ipAddress }[] }
interface ServerDetail { id; name; status: VmStatus; powerState?; vcpus?; ramMb?; diskGb?; imageName?; flavorName?
  ips: { networkName; ipAddress }[]; securityGroupRules: SecurityGroupRule[] }
interface HypervisorDetail { name; hostIp?; availabilityZone?; service?; state: HostState; hypervisorType?
  vcpusUsed?; vcpus?; memoryUsedMb?; memoryMb?; diskUsedGb?; diskGb?; runningVms? }
type TopologyDetail =
  | { kind: 'network'; data: NetworkDetail } | { kind: 'router'; data: RouterDetail } | { kind: 'project'; data: ProjectDetail }
  | { kind: 'vm'; data: ServerDetail } | { kind: 'host'; data: HypervisorDetail }
```

## 3. 그래프 모델 (도메인 → 표시)

```ts
type LayerKind = 'network' | 'compute'
type ResourceKind = 'project' | 'router' | 'gateway' | 'network' | 'zone' | 'host' | 'vm'
type NodeVariant = 'card-network' | 'card-project-vms' | 'node'   // 네트워크 카드(서브넷·포트 행 포함) / 컴퓨트 프로젝트 카드(VM 행) / 단순 노드

interface DisplayNode {
  id: string                 // `${layer}:${경로}` — 표시 고유 ID (자원 ID와 분리, DIFF-009)
  layer: LayerKind
  kind: ResourceKind
  resourceId: string         // 서버 id / zone·host는 name / gateway는 networkId
  variant: NodeVariant
  label: string              // 유형 라벨("프로젝트"·"라우터"·"외부 게이트웨이"·"네트워크"·"가용영역"·"물리노드"·"VM")
  name: string
  status?: { kind: string; text: string; tone: 'good' | 'neutral' | 'warning' | 'error' }   // 점+텍스트용 표현(R-06 매핑 결과)
  meta: string[]             // 카드 보조 행: ["MTU 1442", "공유 네트워크"], ["정적 경로 0"], ["101.79.72.43"]
  groupId?: string           // 소속 그룹 박스
  parentId?: string
  // 카드 내부 행 (노드가 아님)
  subnets?: { id: string; name: string; cidr: string; gatewayIp: string | null; ports: PortRow[] }[]
  vms?: { id: string; name: string; status: DisplayStatus }[]
  size: { width: number; height: number }   // layout 이전에 variant+행 수로 결정
}
interface PortRow { portId: string; vmId?: string; vmName: string; ipAddress: string; macAddress: string; status: DisplayStatus }
interface DisplayEdge { id: string; sourceId: string; targetId: string; style: 'solid' | 'dashed' }   // dashed = 그룹 헤더→자식
interface DisplayGroup { id: string; layer: LayerKind; kind: 'routers-without-gateway' | 'unconnected-networks' | 'external-networks' | 'projects-without-vm'
  title: string; parentNodeId: string /* 프로젝트 노드 */; childNodeIds: string[] }
interface GraphModel { nodes: DisplayNode[]; edges: DisplayEdge[]; groups: DisplayGroup[] }
```

간선 생성 규칙(배열 관계만, FR-030): project→router(each of routers ∪ routersWithoutGateway), router→gateway, router→network, project→group-header(가상 노드 `kind:'project'`가 아니라 `DisplayGroup`으로 박스 렌더; 간선은 project→각 자식 dashed), zone→host, host→computeProject, projectsWithoutVm 그룹은 컴퓨트 레이어 루트 옆 박스. 포트·VM은 카드 내부 행이며 간선 없음. 같은 VM에 포트가 여럿이면 각 포트 행이 별도 `PortRow`(vmId 동일)로 유지된다.

## 4. 배치 모델

```ts
interface PositionedNode extends DisplayNode { x: number; y: number }
interface PositionedGroup extends DisplayGroup { x; y; width; height }
interface LayoutResult { nodes: PositionedNode[]; groups: PositionedGroup[]; edges: PositionedEdge[]; width: number; height: number
  layers: { network?: { y: number; height: number }; compute?: { y: number; height: number } } }
interface PositionedEdge extends DisplayEdge { path: string }   // 부모 하단 중앙 → 자식 상단 중앙 3차 베지어
```
상수(`model/layoutConstants.ts`): 노드 200×56, 네트워크 카드 폭 260, 헤더 56, 서브넷 행 24, 포트 행 32, 카드 내부 최대 표시 행 8(초과 내부 스크롤), 형제 간격 24, 행 간격 72, 레이어 간격 80, 그룹 패딩 16 + 헤더 32. 입력 `visibleLayers`에 따라 레이어를 생략하고 재계산(순수 함수, `useMemo`).

## 5. UI 로컬 상태 (페이지)

```ts
interface LayerVisibility { compute: boolean; network: boolean }          // 초기 {true,true}; query와 무관(FR-017)
interface Selection { displayNodeId: string; kind: ResourceKind; resourceId: string } | null
interface Viewport { scale: number; tx: number; ty: number }              // useCanvasViewport 내부
selectedDeployZone: string | null                                          // Select 값 = name
```
전이: tree 데이터 변경 → `selection`이 새 `GraphModel.nodes`에 없으면 `null`(FR: 안전 정리). 두 레이어 OFF → 캔버스 대신 안내. `configured=false` 선택 → tree query `enabled:false` + 안내.

## 6. 서버 상태 (TanStack Query)

| Key | queryFn | enabled | 비고 |
|---|---|---|---|
| `['topology','deploy-zones']` | fetchDeployZones → mapDeployZones | 항상 | 실패 시 Select `isError` |
| `['topology','tree', deployZone]` | fetchTopologyTree({deployZone}) → mapTopologyTree | `deployZone !== null && zone.configured` | 토글 무관, polling 없음, `refetch()`로 새로고침 |
| `['topology','detail', kind, resourceId]` | kind별 fetch → map | `selection !== null && kind ∈ {network,router,project,vm,host}` | `staleTime: 30_000` |

retry: 401/403/404 무재시도, 그 외 1회.
