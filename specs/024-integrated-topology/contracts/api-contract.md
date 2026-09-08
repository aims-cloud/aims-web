# API 계약: 통합 토폴로지

**Feature**: 024-integrated-topology | **기준**: Swagger `/v3/api-docs` 태그 `통합 토폴로지`(2026-09-08 실측) + 사용자 제공 `GET /api/v1/topology` 실측 응답 | **공통**: 023 `apiClient`(Bearer 자동, envelope `{success,data,message}` 언래핑, 401/403 갱신 1회)

## 0. 사용 endpoint (8개, 전부 GET)

| # | Endpoint | 파라미터 | 응답 `data` | 화면 사용 |
|---|---|---|---|---|
| 1 | `/api/v1/topology/deploy-zones` | 없음 | `DeployZone[]` | 툴바 Select |
| 2 | `/api/v1/topology` | `deployZone?: string`(query, "현재는 무시됨") | `TopologyTree` | 캔버스(두 레이어) |
| 3 | `/api/v1/topology/networks/{id}` | path `id` | `NetworkDetail` | 네트워크 노드 상세 |
| 4 | `/api/v1/topology/routers/{id}` | path `id` | `RouterDetail` | 라우터 노드 상세 |
| 5 | `/api/v1/topology/projects/{id}` | path `id` | `ProjectDetail` | 프로젝트 노드 상세(네트워크·컴퓨트·VM 없는 프로젝트 공통) |
| 6 | `/api/v1/topology/servers/{id}` | path `id` | `ServerDetail` | VM 노드 상세 |
| 7 | `/api/v1/topology/hypervisors/{hostname}` | path `hostname` | `HypervisorDetail` | 물리노드 상세 |
| 8 | `/api/v1/topology/ports/{id}` | path `id` | `GatewayPortDetail` | **미사용** — 메인 응답에 게이트웨이 포트 ID 없음(DIFF-014) |

사용하지 않음: 태그 `대시보드`의 `/api/v1/dashboards/topology*`(`ApiResponseObject`, mdcId/view/alias — 다른 세대 API).

## 1. DeployZone (Swagger = 백엔드 안내)

```ts
interface DeployZoneResponse { name?: string; provider?: string; configured?: boolean }
```
필수 검증: `name` 문자열. `provider`·`configured` 부재 시 각각 `''`·`false`로 취급하지 않고 **MappingError** (`configured`는 UI 분기 근거이므로 boolean 필수).

## 2. TopologyTree (실측 계약 — DIFF-012)

```ts
interface TopologyTreeResponse {
  deployZone?: string; provider?: string
  networkLayer?: { projects?: NetworkProjectResponse[] }
  computeLayer?: { zones?: ComputeZoneResponse[]; projectsWithoutVm?: ProjectRefResponse[] }
}
interface NetworkProjectResponse {
  id?: string; name?: string
  routers?: RouterNodeResponse[]              // 외부 게이트웨이 있는 라우터
  routersWithoutGateway?: RouterNodeResponse[]
  unconnectedNetworks?: NetworkNodeResponse[]
  externalNetworks?: NetworkNodeResponse[]     // 항목 형태 미확정(실측 빈 배열) — 네트워크 형태로 검증
}
interface RouterNodeResponse {
  id?: string; name?: string; status?: string; adminStateUp?: boolean
  staticRouteCount?: number
  externalGateway?: { networkId?: string; networkName?: string; ipAddress?: string } | null
  networks?: NetworkNodeResponse[]
}
interface NetworkNodeResponse {                // Swagger NetworkNode와 다름 — 실측 형태
  id?: string; name?: string; status?: string; adminStateUp?: boolean
  mtu?: number; shared?: boolean; external?: boolean
  subnets?: SubnetNodeResponse[]
}
interface SubnetNodeResponse { id?: string; name?: string; cidr?: string; gatewayIp?: string | null; ports?: PortNodeResponse[] }
interface PortNodeResponse { portId?: string; vmId?: string; vmName?: string; status?: string; ipAddress?: string; macAddress?: string }
interface ComputeZoneResponse { name?: string; available?: boolean; hosts?: ComputeHostResponse[] }
interface ComputeHostResponse { name?: string; state?: string; status?: string; projects?: ComputeProjectResponse[] }
interface ComputeProjectResponse { id?: string; name?: string; vms?: VmSummaryResponse[] }
interface VmSummaryResponse { id?: string; name?: string; status?: string }
interface ProjectRefResponse { id?: string; name?: string }
```

필수(MappingError 대상): `networkLayer`·`computeLayer` 객체, `projects`·`zones`·`projectsWithoutVm` 배열(부재 = 오류, 빈 배열 = 정상), 각 노드 `id`(zone·host는 `name`)·`name` 문자열, 서브넷·포트 배열. 선택: `status`·`adminStateUp`·`mtu`·`shared`·`external`·`gatewayIp`·`staticRouteCount`·`externalGateway`(null 정상). `0`·`false`는 값이다.

실측 예(축약): `deployZone:"rnd openstack"`, 프로젝트 `AIMS` → 라우터 1(gateway `public`/`101.79.72.43`, `staticRouteCount:0`) → 네트워크 1(`mtu:1442, shared:true, external:false`) → 서브넷 2(하나는 `ports:[]`) → 포트 1(`vmId`, `portId`). 컴퓨트: zone `GPU available:false` → host `rnd-gpu01 state:"up" status:"disabled"` → project `admin` → vm `gpu ACTIVE`. `projectsWithoutVm` 3건. 세 그룹 배열은 빈 배열.

## 3. 상세 응답 (Swagger)

```ts
interface NetworkDetailResponse { id?; name?; status?; adminStateUp?: boolean; networkType?: string; mtu?: number; shared?: boolean; external?: boolean
  subnets?: { id?; name?; cidr?; ipVersion?: number; gatewayIp?: string|null; enableDhcp?: boolean; portCount?: number }[]
  ports?: { subnetId?; subnetName?; vmId?; vmName?; ipAddress?; macAddress?; status?; adminStateUp?: boolean }[] }
interface RouterDetailResponse { id?; name?; status?; adminStateUp?: boolean; distributed?: boolean; createdAt?: string
  externalGateway?: { networkId?; networkName?; ipAddress? } | null
  interfaces?: { ip?; networkId?; networkName?; subnetId?; subnetName? }[]
  staticRoutes?: { destination?; nexthop? }[] }
interface ProjectDetailResponse { id?; name?; domain?; enabled?: boolean; runningVms?: number; totalVms?: number; createdAt?: string
  vms?: { id?; name?; status?; powerState?; vcpus?: number; ramMb?: number; diskGb?: number; ips?: { networkName?; ipAddress? }[] }[] }
interface ServerDetailResponse { id?; name?; status?; powerState?; vcpus?: number; ramMb?: number; diskGb?: number; imageName?; flavorName?
  ips?: { networkName?; ipAddress? }[]
  securityGroupRules?: { securityGroup?; direction?; etherType?; protocol?; portRange?; remoteIpPrefix?; remoteGroup? }[] }
interface HypervisorDetailResponse { name?; hostIp?; availabilityZone?; service?; state?; status?; hypervisorType?
  vcpusUsed?: number; vcpus?: number; memoryUsedMb?: number; memoryMb?: number; diskUsedGb?: number; diskGb?: number; runningVms?: number }
```
(모든 `?`는 Swagger에 required 미기재. 문자열 생략 표기는 `string`.) 상세 필수: `id`(hypervisor는 `name`) 문자열, 배열 필드는 부재 시 빈 배열이 아니라 **MappingError** (계약상 항상 배열). enum은 `string`으로 받고 R-06 매핑.

## 4. 캡처 필드 ↔ 응답 경로 (상세 패널)

### 네트워크 (캡처 425:77843)

| 캡처 | 출처 | 경로 | 포맷 |
|---|---|---|---|
| 헤더 Badge "네트워크" + 이름 | 메인 | 노드 `name` | — |
| 상태 | 상세 | `status` | 원문(대문자) + 점 |
| 관리 상태 | 상세 | `adminStateUp` | 활성/비활성 |
| 유형 | 상세 | `networkType` | 원문(`flat`/`geneve`) |
| MTU | 상세 | `mtu` | 숫자 그대로(0 포함) |
| 공유 | 상세 | `shared` | 공유/비공유 |
| 외부 네트워크 | 상세 | `external` | 외부/내부 |
| 서브넷 표: 이름·CIDR·IP 버전·게이트웨이·DHCP·포트 수 | 상세 | `subnets[].name/cidr/ipVersion/gatewayIp/enableDhcp/portCount` | `IPv{n}`, gatewayIp null→`-`, DHCP 사용/미사용 |
| 포트 표: 서브넷·VM·IP·MAC·상태·관리 상태 | 상세 | `ports[].subnetName/vmName/ipAddress/macAddress/status/adminStateUp` | 상태 Badge(Active→important, Down→neutral, 기타 neutral 원문), 관리 상태 Badge(Up important / Down neutral) |

상세 로딩 전·실패 시 메인 응답 파생 값(이름·status·adminStateUp·mtu·shared·external, 서브넷 이름·CIDR·게이트웨이, 포트 VM·IP·MAC·상태)을 먼저 채우고, 상세 전용 열(유형·IP 버전·DHCP·포트 수·포트 관리 상태)은 로딩 중 스켈레톤/`…`, 실패 시 오류 배너 + 해당 셀 `-`가 아니라 **열 자체를 "상세 조회 실패"로 표기**한다(위장 금지).

### 라우터 · 프로젝트 · VM · 물리노드 · 게이트웨이 · 가용영역

| 유형 | KV | 표 |
|---|---|---|
| 라우터 | 상태(status), 관리 상태(adminStateUp), 분산 라우터(distributed), 생성일(createdAt 로컬 포맷), 외부 게이트웨이(networkName / ipAddress, null→"없음"), 정적 경로 수(메인 `staticRouteCount`) | 내부 인터페이스(IP·네트워크·서브넷), 정적 경로(목적지·넥스트홉) |
| 프로젝트 | 도메인, 활성(enabled), 실행 VM/전체 VM(`runningVms / totalVms`), 생성일 | VM(이름·상태·전원 상태·vCPU·메모리 MB·디스크 GB·IP 목록 join) |
| VM | 상태, 전원 상태, vCPU, 메모리(MB), 디스크(GB), 이미지, 사양(flavorName) | IP(네트워크·IP), 보안그룹 규칙(보안그룹·방향·EtherType·프로토콜·포트 범위·원격 IP·원격 그룹) |
| 물리노드 | 호스트 IP, 가용영역, 서비스, state, status, 하이퍼바이저 유형, vCPU `used/total`, 메모리 `usedMb/totalMb`, 디스크 `usedGb/totalGb`, 실행 VM 수 | 없음 |
| 외부 게이트웨이(메인만) | 네트워크명, IP | 없음 (DIFF-014) |
| 가용영역(메인만) | 가용 여부, 물리노드 수 | 없음 |
| VM 없는 프로젝트 | 프로젝트 상세와 동일(`id` 있음) | 동일 |

## 5. 오류·인증

- 미인증/만료: client가 갱신 후 재시도, 실패 시 logout. 잔여 403 → `classifyTopologyError → 'forbidden'` "권한이 없습니다".
- 404(상세 id 무효): `{success:false,message}` → `'not-found'` "자원을 찾을 수 없습니다"(재조회 후 사라진 자원).
- 0(네트워크) / 5xx → `'network'` / `'server'`.
- MappingError → `'contract'` "응답 형식이 예상과 다릅니다" — 빈 데이터로 표시 금지(FR-006).
- 재시도: 401/403/404 무재시도, 그 외 1회(선례 `shouldRetry`).
