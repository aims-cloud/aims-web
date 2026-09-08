# Feature Specification: 통합 토폴로지 (UI + API 연동)

**Feature Branch**: `024-integrated-topology`

**Created**: 2026-09-08

**Status**: Draft

**Input**: User description: "토폴로지 > 통합 토폴로지의 UI와 실제 API 연동을 함께 구현한다. 라우트 /topology/integrated. 메인 Figma 1-33121, 상세 Figma 425-77843. 백엔드 안내: GET /api/v1/topology/deploy-zones(name·provider·configured), GET /api/v1/topology(networkLayer.projects[], computeLayer.zones[]·projectsWithoutVm[]). US1 배포영역·초기 조회, US2 네트워크 레이어, US3 컴퓨트 레이어, US4 레이어 토글(재호출 없음), US5 노드 상세 패널, US6 캔버스 탐색. 제외: 검색·별칭 토글·생성/편집/삭제·미지원 멀티 배포영역. 차이는 TOPOLOGY-API-UI-DIFF-NNN으로 기록."

## 개요

AIMS Cloud 토폴로지 메뉴의 **통합 토폴로지** 화면을 신규 구현한다. 운영자는 선택한 배포영역(OpenStack)의 네트워크 레이어(프로젝트 → 라우터/외부 게이트웨이 → 네트워크 → 서브넷 → 포트)와 컴퓨트 레이어(가용영역 → 물리노드 → 프로젝트 → VM)를 하나의 캔버스에서 조회하고, 노드를 선택해 우측 상세 패널에서 속성·서브넷·포트 표를 확인한다. 데이터는 실제 백엔드 API에서 조회하며 fixture·가짜 성공을 사용하지 않는다. 이 화면은 **조회 전용**이다.

`/topology/integrated` 메뉴 항목은 이미 LNB(menuTree)에 존재하고 현재 Placeholder로 라우팅된다. 본 기능은 해당 라우트에 실제 페이지를 연결하며 AppLayout·LNB·breadcrumb(`CMP > 토폴로지 > 통합 토폴로지`)·page title(`통합 토폴로지`)의 기존 구조를 재사용한다.

### 근거 우선순위

| 항목 | 근거 |
|---|---|
| API 계약(endpoint·필드·타입·nullable) | Swagger(`/v3/api-docs`, 2026-09-08 실측) + 사용자가 제공한 `GET /api/v1/topology` 실측 응답. 명세 초안 시점에는 백엔드가 연결 불가였으나 같은 날 복구되어 Clarifications 세션에서 전부 검증했다. Swagger `NetworkNode` 스키마는 문서 충돌로 판정(DIFF-012). |
| 현재 구현 범위 | 사용자 요청 + 백엔드 안내 |
| 시각 표현·정보 배치 | Figma 캡처(1:33121 메인, 425:77843 상세) + 기존 디자인 시스템(innogrid-ui)·기존 그래프 구현(004 `TopologyGraph`, 022 `NetworkMapCanvas`) |
| 인증·공통 Client·응답 envelope | 023-common-api-auth 실제 구현(`src/shared/api`, `src/features/auth`) |

### Figma 캡처 판독 (1:33121)

- 툴바 좌측: `배포영역` Select(240px) · 구분선 · 검색창(260px).
- 툴바 우측: `별칭 표기` 토글 · `컴퓨트` 토글 · `네트워크` 토글 · 새로고침 아이콘 버튼(32px).
- 본문(`image 1`, 1631×671 캡처 이미지): 격자 배경 캔버스. 최상단 `프로젝트 admin ● 활성` 노드. 그 아래 좌측 `외부 게이트웨이 포트 external ● 활성 / 192.168.110.229` 노드와 `라우터 mcb-test-vpc ● 활성` 노드. 라우터에서 여러 `네트워크` 카드(이름·상태점·MTU·`공유 네트워크` 표기)로 분기. 네트워크 카드 내부에 서브넷 행(이름 + CIDR 칩)과 그 아래 포트 행(VM 이름 / IP / MAC) 목록. 포트 없는 서브넷은 `포트 없음` 텍스트. 우측에 `그룹 라우터 미연결 네트워크` 그룹 박스가 있고 그 하위에 네트워크 카드가 이어진다.
- 캔버스 좌하단 세로 컨트롤 4개: `+`(확대), `−`(축소), 화면 맞춤 아이콘, 잠금 아이콘. 우하단: 미니맵.
- 캡처는 네트워크 레이어만 보이는 상태이며 컴퓨트 레이어 노드 형태는 캡처에 없다. 기존 카드·상태점 스타일을 준용해 계층을 구성한다.

### Figma 캡처 판독 (425:77843, 상세 패널)

- 우측 슬라이드 패널(폭 약 1085px, 반투명 배경 오버레이), 우상단 닫기(×).
- 헤더: `네트워크` 유형 Badge + 자원명(`external`).
- 기본 정보 Key-Value: 상태(`ACTIVE`), 관리 상태(`활성`), 유형(`flat`), MTU(`1500`), 공유(`비공유`), 외부 네트워크(`외부`).
- `서브넷` 표: 이름 · CIDR · IP 버전 · 게이트웨이 · DHCP · 포트 수.
- `포트` 표: 서브넷 · VM · IP · MAC · 상태(Active/Down 칩) · 관리 상태(Up 칩). 표 내부 스크롤.
- 하단 우측 `페이지로 이동` 버튼.

### 명시적 범위 제외 및 Figma 차이 (문서·코드 주석 동시 기록)

| ID | Figma 요소 | 결정 | 이유 |
|---|---|---|---|
| TOPOLOGY-API-UI-DIFF-001 | 툴바 검색창 | **제외** (렌더하지 않음) | 백엔드의 멀티 OpenStack 확장 시점에 예정된 기능. 클라이언트 측 임의 검색 대체 기능도 만들지 않는다. |
| TOPOLOGY-API-UI-DIFF-002 | `별칭 표기` 토글 | **제외** | 별칭 데이터가 API에 없고 현재 범위 밖. |
| TOPOLOGY-API-UI-DIFF-003 | 캔버스 잠금 아이콘 | **제외** | 캡처만으로 용도를 확정할 수 없고(노드 드래그 잠금 추정), 조회 전용 화면에는 편집 잠금 개념이 없다. |
| TOPOLOGY-API-UI-DIFF-004 | 상세 패널 `관리 상태`·`유형`·`IP 버전`·`DHCP`·`포트 수`, 포트 `관리 상태` | **전부 렌더.** `GET /topology/networks/{id}`(`NetworkDetail`)가 `adminStateUp·networkType`, 서브넷 `ipVersion·enableDhcp·portCount`, 포트 `adminStateUp`을 제공함을 Swagger에서 확인했다. 네트워크 노드 선택 시 지연 조회한다. | 캡처와 API가 1:1 대응. |
| TOPOLOGY-API-UI-DIFF-005 | 상세 패널 `페이지로 이동` 버튼 | **렌더하지 않음.** 후보 라우트(`/network/subnet/:subnetId`, `/network/ip-address/:ipId`, `/network/zone/:zoneId`, `/asset/virtual`)는 모두 fixture 기반 화면으로 파라미터가 OpenStack 자원 ID와 대응하지 않는다. | 확인되지 않은 이동 경로 생성 금지. 대응 화면 API 연동 후 별도 단계. |
| TOPOLOGY-API-UI-DIFF-006 | 배포영역 Select 선택 동작 | 옵션 값 = `DeployZone.name`(id 없음). `GET /topology?deployZone=<name>`으로 전송한다(Swagger에 정의된 파라미터). 서버 설명상 현재는 무시되므로 어느 배포영역을 골라도 같은 데이터일 수 있음을 툴바에 안내한다. | 존재하는 파라미터만 사용. 미지원 멀티 배포영역 동작은 만들지 않음. |
| TOPOLOGY-API-UI-DIFF-007 | `configured=false` 배포영역 | 옵션에 `(미설정)` 표기. 선택 시 토폴로지를 조회하지 않고 미설정 안내 표시. 초기 선택은 `configured=true`인 첫 항목. | Swagger에 의미 미기재, 백엔드 안내 "연동 설정 여부"로 해석. |
| TOPOLOGY-API-UI-DIFF-008 | 라우터 그룹 분류 | 그룹 소속은 배열 위치(`routers` / `routersWithoutGateway`)로 결정. `routers[]` 항목의 `externalGateway`가 null이면 게이트웨이 노드만 생략하고 계약 모순으로 기록. | Swagger 설명 "그룹 3종은 배열로 분리". |
| TOPOLOGY-API-UI-DIFF-009 | 외부 네트워크 중복 표시 | 세 그룹은 `NetworkProject` 하위. 외부 네트워크는 `externalGateway.networkId`로도 참조되므로 자원 ID와 표시 노드 ID를 분리, 선택 시 같은 자원 ID 노드 모두 강조. | 한 자원이 여러 표시 노드. |
| TOPOLOGY-API-UI-DIFF-010 | 자원 식별자 | 프로젝트·라우터·네트워크·서브넷·포트(`portId`)·VM은 서버 `id`. 가용영역·물리노드는 id 없이 `name`이 식별자(물리노드 상세 경로가 `{hostname}`). 표시 노드 ID = 레이어/부모 경로/자원 ID. | Swagger·실측. |
| TOPOLOGY-API-UI-DIFF-011 | 두 레이어 간 연결 | 레이어 간 연결선은 그리지 않고 상하 영역으로 분리 배치. 포트 `vmId` ↔ `VmSummary.id`가 확정 키이므로 VM 노드 선택 시 같은 `vmId` 포트 행을 강조한다. 이름 매칭 금지. | 캡처에 레이어 간 연결선 없음. |
| TOPOLOGY-API-UI-DIFF-012 | Swagger `NetworkNode` 스키마 | `{ serverId, vmName, ip, status }`는 문서 생성 시 이름 충돌로 덮어쓰인 스키마로 판정. 실측 형태(네트워크 `id·name·status·adminStateUp·mtu·shared·external·subnets[]`, 서브넷 `id·name·cidr·gatewayIp·ports[]`, 포트 `portId·vmId·vmName·status·ipAddress·macAddress`)를 계약으로 채택. `externalNetworks` 항목 형태는 실측 빈 배열이라 **미확정** — 런타임 스키마 검증으로 불일치 시 오류 상태. | 백엔드 안내·실측 응답 우선. |
| TOPOLOGY-API-UI-DIFF-013 | 네트워크 외 노드 상세 패널 | 상세 API가 있는 라우터·프로젝트·VM·물리노드도 클릭 시 지연 조회해 KV + 배열 표로 표시(Clarifications 참조). 가용영역·포트 행은 메인 응답 필드만 KV. | 사용자 결정(Option B). |
| TOPOLOGY-API-UI-DIFF-014 | 외부 게이트웨이 포트 상세 | `ExternalGatewayRef`에 포트 ID가 없어 `/topology/ports/{id}`를 호출할 수 없다. 게이트웨이 노드는 메인 응답의 네트워크명·IP만 KV 표시. **미확정(백엔드)**: 게이트웨이 포트 ID 제공 여부. | 식별자 부재. |

plan 단계에서 추가 확정되는 차이는 `api-ui-differences.md`에 TOPOLOGY-API-UI-DIFF-015 이후로 이어 기록하고, 코드 주석에 동일 ID를 남긴다.

## Clarifications

### Session 2026-09-08 (/speckit-clarify — 사용자 확인)

- Q: 메인 토폴로지 응답에서 네트워크 항목(`RouterNode.networks[]`, `unconnectedNetworks[]`, `externalNetworks[]`)의 실제 데이터 형태를 어떻게 확정할까? → A: **사용자가 인증 토큰으로 `GET /api/v1/topology`를 실측해 응답을 제공(Option A).** 실측 형태를 계약으로 확정한다(DIFF-012):
  - 네트워크: `{ id, name, status, adminStateUp, mtu, shared, external, subnets[] }`
  - 서브넷: `{ id, name, cidr, gatewayIp, ports[] }` (`ports: []` 실측 확인)
  - 포트: `{ portId, vmId, vmName, status, ipAddress, macAddress }`
  - Swagger `NetworkNode { serverId, vmName, ip, status }`는 **문서 생성 시 이름 충돌로 덮어쓰인 스키마**로 판정하고 사용하지 않는다. 실측에서 `routersWithoutGateway`·`unconnectedNetworks`·`externalNetworks`는 모두 빈 배열이었으므로 항목 형태는 위 네트워크 형태와 동일하다고 가정하되, `externalNetworks` 항목이 다른 형태(VM 직결 포트형)로 올 가능성은 런타임 스키마 검증으로 오류 상태에 노출하고 미확정으로 남긴다.
  - 레이어 간 연결 키는 **포트 `vmId` ↔ 컴퓨트 `VmSummary.id`**로 확정된다(DIFF-011 보강).
  - 실측 부수 확인: `deployZone: "rnd openstack"`, `provider: "openstack"`, 가용영역 `available:false`, 물리노드 `state:"up"`·`status:"disabled"`(소문자), VM/네트워크/라우터 `status:"ACTIVE"`(대문자), `staticRouteCount: 0`, `projectsWithoutVm` 3건.

- Q: 네트워크 외 노드 유형(라우터·프로젝트·VM·외부 게이트웨이 포트·물리노드) 클릭 시 상세 패널 범위는? → A: **상세 API가 있는 6개 유형 모두 클릭 시 해당 상세 API를 지연 조회(Option B).** 기본 정보는 KV, 배열 필드는 표로 표시한다. 유형별 조회·표시 범위(DIFF-013):
  - 네트워크 `GET /topology/networks/{id}`: 캡처대로 KV 6행 + 서브넷 표 + 포트 표.
  - 라우터 `GET /topology/routers/{id}`: KV(상태·관리 상태·분산 라우터·생성일·외부 게이트웨이 네트워크/IP) + 내부 인터페이스 표(IP·네트워크·서브넷) + 정적 경로 표(목적지·넥스트홉).
  - 프로젝트(네트워크·컴퓨트 계층 공통) `GET /topology/projects/{id}`: KV(도메인·활성·실행 VM/전체 VM·생성일) + VM 표(이름·상태·전원 상태·vCPU·메모리·디스크·IP).
  - VM `GET /topology/servers/{id}`: KV(상태·전원 상태·vCPU·메모리·디스크·이미지·사양) + IP 표(네트워크·IP) + 보안그룹 규칙 표.
  - 외부 게이트웨이 포트: 메인 응답에 포트 ID가 없으므로(`ExternalGatewayRef`는 `networkId·networkName·ipAddress`만) **`/topology/ports/{id}`를 호출할 식별자가 없다.** 게이트웨이 노드 클릭 시 메인 응답 필드(네트워크명·IP)만 KV로 표시하고, 식별자 부재를 미확정으로 기록한다(DIFF-014).
  - 물리노드 `GET /topology/hypervisors/{hostname}`: KV(호스트 IP·가용영역·서비스·state·status·하이퍼바이저 유형·vCPU/메모리/디스크 사용량·실행 VM 수). 사용량은 "사용/전체" 텍스트로 표시하며 그래프는 추가하지 않는다.
  - 가용영역·VM 없는 프로젝트(`ProjectRef`)·포트 행: 상세 API가 없거나 프로젝트 상세로 대체되므로 메인 응답 필드만 KV로 표시(VM 없는 프로젝트는 `id`가 있어 프로젝트 상세를 조회한다).
  - 각 상세 조회는 로딩·오류 상태를 패널 안에 표시하고, 실패 시 메인 응답 필드는 유지한다.

### Session 2026-09-08 (Swagger 실측 — AI 결정)

명세 작성 직후 백엔드가 복구되어 `/v3/api-docs`를 실측했다. 태그 `통합 토폴로지`에 8개 endpoint가 있다: `GET /api/v1/topology`, `/topology/deploy-zones`, 상세 6종(`/topology/networks/{id}`, `/routers/{id}`, `/projects/{id}`, `/servers/{id}`, `/ports/{id}`(외부 게이트웨이 포트), `/hypervisors/{hostname}`). 태그 `대시보드`의 `GET /dashboards/topology`(mdcId·view·alias 포함)는 다른 세대 API로 사용하지 않는다. 아래는 근거가 확인되어 AI가 확정한 항목이며 `api-ui-differences.md`에 동일 ID로 기록한다.

- Q: 배포영역 선택 식별자와 토폴로지 요청 파라미터는? → A: `DeployZone { name, provider, configured }`에 id 필드가 없다. Select 값 = `name`. `GET /topology`는 `deployZone?: string` query를 정의하되 설명에 "다중 연결 확장 대비용으로 현재는 무시됨"으로 명시. **Swagger에 존재하는 파라미터이므로 선택한 `name`을 `deployZone`으로 전송**하고(가짜 파라미터 아님), 응답 `TopologyTree.deployZone`·`provider`를 캔버스 헤더 정보로 표시한다. 서버가 무시하므로 어느 배포영역을 골라도 같은 데이터가 올 수 있음을 툴바에 안내한다(DIFF-006 개정).
- Q: `configured=false`의 의미는? → A: Swagger에 설명 없음. 백엔드 안내상 "연동 설정 완료 여부"로 해석한다. **미설정 배포영역은 옵션에 `(미설정)` 표기로 노출하되 선택 시 토폴로지를 조회하지 않고 미설정 안내를 표시**한다. 초기 선택은 `configured=true`인 첫 항목, 전부 미설정이면 첫 항목을 선택하고 안내만 표시(DIFF-007).
- Q: `routers`와 `routersWithoutGateway`의 분류 계약은? → A: 둘 다 `RouterNode { id, name, status, adminStateUp, staticRouteCount, externalGateway?: ExternalGatewayRef{ networkId, networkName, ipAddress }, networks[] }`. 설명: "그룹 3종은 배열로 분리: routersWithoutGateway, unconnectedNetworks, projectsWithoutVm". **그룹 소속은 배열 위치로 결정하고 `externalGateway` null 여부로 재분류하지 않는다.** `routers[]` 항목에 `externalGateway`가 null이면 게이트웨이 노드만 생략하고 계약 모순으로 DIFF에 기록(DIFF-008). 라우터 노드에 `adminStateUp`(관리 상태)도 표시한다.
- Q: `externalNetworks`의 위치와 중복 가능성은? → A: 세 그룹(`routers`, `routersWithoutGateway`, `unconnectedNetworks`, `externalNetworks`)은 모두 **`NetworkProject` 하위**(프로젝트별)이며 `networkLayer` 직하위가 아니다. 외부 네트워크는 `externalGateway.networkId`로 라우터 게이트웨이 노드에도 참조될 수 있어 **한 자원이 두 표시 노드**가 될 수 있다. 자원 ID(`networkId`)와 표시 노드 ID를 분리하고, 선택 시 같은 자원 ID의 표시 노드를 모두 강조한다(DIFF-009).
- Q: 각 자원의 고유 ID는? → A: 프로젝트 `NetworkProject.id`/`ComputeProject.id`/`ProjectRef.id`, 라우터 `RouterNode.id`, 외부 게이트웨이 네트워크 `ExternalGatewayRef.networkId`, VM `VmSummary.id`. **가용영역 `ComputeZone`·물리노드 `ComputeHost`에는 id가 없고 `name`만 있다.** 물리노드 상세 endpoint가 `/hypervisors/{hostname}`이므로 `name`이 서버 식별자다. 가용영역도 `name`을 식별자로 쓴다(OpenStack 계약상 고유). 표시 노드 ID는 `레이어/부모 경로/자원 ID` 형태로 조합한다(DIFF-010).
- Q: 상세 캡처의 관리 상태·네트워크 유형·IP 버전·DHCP·포트 관리 상태는 API가 제공하는가? → A: **제공한다.** `GET /topology/networks/{id}` → `NetworkDetail { id, name, status, adminStateUp, networkType, mtu, shared, external, subnets: SubnetDetail[]{ id, name, cidr, ipVersion, gatewayIp, enableDhcp, portCount }, ports: PortDetail[]{ subnetId, subnetName, vmId, vmName, ipAddress, macAddress, status, adminStateUp } }`. 캡처의 기본 정보 6행·서브넷 6열·포트 6열과 1:1 대응한다. 네트워크 노드 선택 시 이 API를 지연 조회하고 로딩·오류 상태를 패널에 표시한다. DIFF-004의 "확인되지 않으면 렌더하지 않음" 조건은 해소되어 전부 렌더한다(DIFF-004 개정).
- Q: `페이지로 이동` 버튼의 기존 라우트 매핑은? → A: 후보 라우트 `/network/subnet/:subnetId`, `/network/ip-address/:ipId`, `/network/zone/:zoneId`, `/asset/virtual`은 모두 fixture 기반 화면(feature에 `api/` 없음)으로 라우트 파라미터가 OpenStack 자원 ID와 대응하지 않는다. **대응 라우트 없음 → 버튼을 렌더하지 않는다.** 대응 화면이 API 연동되면 별도 단계에서 연결(DIFF-005 확정).
- Q: 두 레이어 동시 표시 시 자원 간 연결 근거는? → A: 캡처에 레이어 간 연결선이 없고, 메인 응답에서 레이어를 잇는 확정 키는 VM ID(컴퓨트 `VmSummary.id` ↔ 네트워크 포트 측 서버 ID)뿐이며 포트 측 필드 확정은 아래 미확정 질문에 종속된다. **레이어 간 연결선은 그리지 않고 두 레이어를 상하 영역으로 분리 배치**한다. 포트 측 서버 ID가 확정되면 VM 노드 선택 시 같은 ID의 포트 행을 강조하는 것만 제공한다. 이름 매칭으로 연결을 추론하지 않는다(DIFF-011).
- Q: 상세 API가 있는 다른 노드 유형은? → A: 라우터(`RouterDetail`: distributed·createdAt·interfaces[]·staticRoutes[]), 프로젝트(`ProjectDetail`: domain·enabled·runningVms·totalVms·createdAt·vms[]), VM(`ServerDetail`: powerState·vcpus·ramMb·diskGb·imageName·flavorName·ips[]·securityGroupRules[]), 외부 게이트웨이 포트(`GatewayPortDetail`: ipAddress·status·macAddress), 물리노드(`HypervisorDetail`: hostIp·availabilityZone·service·hypervisorType·vCPU/메모리/디스크 사용·runningVms)가 존재한다. 가용영역·컴퓨트 프로젝트(ProjectRef)는 상세 API가 없다. 적용 범위는 아래 사용자 질문으로 확정.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 배포영역 및 초기 조회 (Priority: P1)

운영자가 `토폴로지 > 통합 토폴로지`에 진입하면 배포영역 목록과 해당 배포영역의 토폴로지가 실제 API에서 조회되어 캔버스에 표시된다. 상단 Select에는 배포영역 `name`이 표시된다.

**Why this priority**: 데이터가 조회되어야 나머지 모든 스토리가 성립하는 MVP 진입점이다.

**Independent Test**: 페이지 진입 시 배포영역 API와 토폴로지 API가 각 1회 호출되고, Select에 배포영역 이름이 표시되며, 로딩·데이터·빈 데이터·오류 상태가 각각 구분 표시되는지 확인한다.

**Acceptance Scenarios**:

1. **Given** 배포영역 1개(`configured=true`)가 응답되면, **When** 페이지에 진입하면, **Then** Select에 해당 `name`이 선택된 상태로 표시되고 토폴로지 캔버스가 렌더된다.
2. **Given** 배포영역 목록이 빈 배열이면, **When** 페이지에 진입하면, **Then** Select는 선택 불가 상태이고 캔버스 영역에 "설정된 배포영역이 없음" 빈 상태 안내를 표시하며, 오류로 표시하지 않는다.
3. **Given** 배포영역이 `configured=false`이면, **When** 페이지에 진입하면, **Then** 해당 항목은 미설정 상태임을 표시하고 토폴로지 영역에 미설정 안내를 보여준다(빈 데이터·오류와 구분).
4. **Given** 배포영역 또는 토폴로지 API가 실패(네트워크 오류·4xx/5xx·envelope `success=false`)하면, **When** 페이지에 진입하면, **Then** 오류 상태와 재시도 수단을 표시하고, 정상 빈 데이터로 위장하지 않는다.
5. **Given** 조회 중이면, **Then** 캔버스 영역에 로딩 상태를 표시하고 토글·새로고침은 중복 요청을 유발하지 않는다.
6. **Given** 배포영역이 2개 이상 응답되면, **Then** 모두 Select 옵션으로 표시되고, 선택 변경 시 `deployZone=<name>`으로 토폴로지를 재조회한다. 서버가 현재 이 파라미터를 무시한다는 안내를 툴바에 표시한다(DIFF-006).
7. **Given** 선택한 배포영역이 `configured=false`이면, **Then** 토폴로지를 조회하지 않고 미설정 안내를 표시한다(DIFF-007).

---

### User Story 2 - 네트워크 레이어 표시 (Priority: P1)

운영자는 프로젝트 → 라우터(외부 게이트웨이 포함) → 네트워크 → 서브넷 → 포트의 계층을 캡처와 같은 구조로 확인하고, 외부 게이트웨이 없는 라우터·라우터 미연결 네트워크·외부 네트워크를 각각 별도 그룹으로 구분해 본다.

**Why this priority**: 캡처의 주 표시 대상이며 통합 토폴로지의 핵심 가치다.

**Independent Test**: 네트워크 레이어 데이터를 가진 실제 응답으로 각 계층 노드·그룹 박스·`포트 없음` 표기가 모두 렌더되는지 확인한다.

**Acceptance Scenarios**:

1. **Given** `projects[].routers[]`에 `externalGateway`가 있는 라우터가 있으면, **Then** 프로젝트 노드 아래 라우터 노드가 표시되고, 외부 게이트웨이의 `networkName`과 `ipAddress`를 담은 노드가 라우터와 연결되어 표시된다. `staticRouteCount`는 라우터 노드 또는 상세에서 확인할 수 있다.
2. **Given** 라우터 아래 `networks[] → subnets[] → ports[]`가 있으면, **Then** 네트워크 카드에 이름·상태·MTU·공유/외부 여부가, 서브넷 행에 이름·CIDR·게이트웨이(null은 일관된 방식으로 생략 표기)가, 포트 행에 VM 이름·IP·MAC·상태가 표시된다.
3. **Given** 어떤 서브넷의 `ports`가 빈 배열이면, **Then** 그 서브넷 위치에 "포트 없음"이 표시된다.
4. **Given** `routersWithoutGateway[]`가 비어 있지 않으면, **Then** "외부 게이트웨이 없는 라우터" 그룹 박스가 표시되고 그 하위 라우터·네트워크 계층이 렌더된다.
5. **Given** `unconnectedNetworks[]`가 비어 있지 않으면, **Then** "라우터 미연결 네트워크" 그룹 박스가 표시된다.
6. **Given** `externalNetworks[]`가 비어 있지 않으면, **Then** 외부 네트워크(VM 직결 외부망 포함)가 누락 없이 표시된다.
7. **Given** 위 세 그룹이 모두 빈 배열이면, **Then** 해당 그룹 박스는 렌더하지 않으며 오류로 취급하지 않는다.
8. **Given** `mtu=0`, `shared=false`, `external=false`, `staticRouteCount=0`이면, **Then** 각각 0·false 값을 그대로 표시하고 누락 값으로 취급하지 않는다.

---

### User Story 3 - 컴퓨트 레이어 표시 (Priority: P2)

운영자는 가용영역 → 물리노드 → 프로젝트 → VM 계층을 확인하고 VM 상태를 색상과 텍스트로 구분하며, VM 없는 프로젝트를 별도 그룹으로 본다.

**Why this priority**: 네트워크 레이어와 함께 "통합"을 구성하는 두 번째 레이어다.

**Independent Test**: 컴퓨트 레이어 데이터로 계층 노드·상태 표시·VM 없는 프로젝트 그룹이 렌더되고, 알 수 없는 상태 값이 ACTIVE로 표시되지 않는지 확인한다.

**Acceptance Scenarios**:

1. **Given** `computeLayer.zones[] → hosts[] → projects[] → vms[]`가 있으면, **Then** 가용영역(이름·`available`), 물리노드(이름·state/status), 프로젝트, VM(이름·status) 노드가 계층으로 표시된다.
2. **Given** VM 상태가 `ACTIVE`·`SHUTOFF`·`PAUSED`이면, **Then** 기존 프로젝트의 상태 색상 규칙과 상태 텍스트를 함께 표시한다(색상만으로 구분하지 않는다).
3. **Given** VM 상태가 위 3종 외의 값이면, **Then** 별도의 "기타/알 수 없음" 표현으로 상태 원문을 표시하며 ACTIVE로 취급하지 않는다.
4. **Given** `projectsWithoutVm[]`이 비어 있지 않으면, **Then** "VM 없는 프로젝트" 그룹 박스로 별도 표시된다.
5. **Given** `available=false`인 가용영역이면, **Then** 비가용 상태가 텍스트·색상으로 표시된다.

---

### User Story 4 - 레이어 표시 토글·새로고침 (Priority: P2)

운영자는 컴퓨트/네트워크 토글로 각 레이어 표시를 독립적으로 켜고 끌 수 있고, 새로고침 버튼으로 데이터를 다시 조회한다.

**Why this priority**: 두 레이어를 겹쳐 보는 화면에서 가독성을 확보하는 기본 조작이다.

**Independent Test**: 토글 조작 시 요청이 추가되지 않고, 새로고침 시에만 토폴로지 요청이 1회 발생하는지 확인한다.

**Acceptance Scenarios**:

1. **Given** 초기 응답으로 두 레이어가 보관되어 있으면, **When** 컴퓨트 토글을 끄면, **Then** 컴퓨트 레이어만 사라지고 네트워크 레이어는 유지되며 네트워크 요청이 발생하지 않는다(반대도 동일).
2. **Given** 두 토글을 모두 끄면, **Then** 캔버스에 "표시할 레이어를 선택하세요" 안내를 표시한다.
3. **When** 새로고침 버튼을 누르면, **Then** 토폴로지 API를 재조회하고 로딩 상태를 표시하며, 현재 토글 상태는 유지한다. 선택 노드가 새 응답에 없으면 상세 패널을 닫는다.
4. **Given** 페이지가 열려 있으면, **Then** 자동 polling·주기 재조회는 발생하지 않는다.
5. 초기 토글 상태는 둘 다 ON이다.

---

### User Story 5 - 노드 상세 패널 (Priority: P3)

운영자가 네트워크 노드를 클릭하면 우측 패널에 기본 정보 Key-Value, 서브넷 표, 포트 표가 표시되고, 닫기·내부 스크롤·선택 노드 강조가 동작한다.

**Why this priority**: 캔버스 카드에 담기지 않는 세부 정보를 확인하는 보조 기능이다.

**Independent Test**: 네트워크 노드 클릭 → 패널 표시·강조 → 닫기 → 강조 해제가 순서대로 동작하고, 패널의 모든 값이 API 응답에서 유래하는지 확인한다.

**Acceptance Scenarios**:

1. **When** 네트워크 노드를 클릭하면, **Then** 우측 패널이 열리고 네트워크 상세 API를 조회해 헤더에 유형 Badge와 이름, 기본 정보 6행(상태·관리 상태·유형·MTU·공유·외부 네트워크), 서브넷 표 6열(이름·CIDR·IP 버전·게이트웨이·DHCP·포트 수), 포트 표 6열(서브넷·VM·IP·MAC·상태·관리 상태)이 표시된다(DIFF-004).
2. **Given** 패널이 열려 있으면, **Then** 선택된 노드(같은 자원 ID의 표시 노드 모두)가 캔버스에서 강조되고 패널 내부는 독립 스크롤된다. 닫기(×)·ESC로 닫으면 강조가 해제된다.
3. **Given** 상세 조회 중이거나 실패하면, **Then** 패널 안에 로딩·오류 상태를 표시하고 메인 응답에 있는 필드(이름·상태 등)는 유지한다. 실패를 빈 표로 위장하지 않는다.
4. **Given** 서브넷·포트가 빈 배열이면, **Then** 각 표에 빈 상태 문구를 표시한다.
5. **When** 라우터·프로젝트·VM·물리노드 노드를 클릭하면, **Then** 각 상세 API를 조회해 Clarifications의 유형별 범위대로 KV와 배열 표를 표시한다(DIFF-013). 가용영역·외부 게이트웨이 노드·포트 행은 메인 응답 필드만 KV로 표시한다(DIFF-014).
6. **When** VM 노드를 선택하면, **Then** 네트워크 레이어에서 같은 `vmId`를 가진 포트 행이 함께 강조된다(DIFF-011).
7. `페이지로 이동` 버튼은 렌더하지 않는다(DIFF-005).

---

### User Story 6 - 캔버스 탐색 (Priority: P3)

운영자는 확대·축소·화면 맞춤·미니맵으로 큰 토폴로지를 탐색하며, 노드가 겹치거나 잘리지 않는다.

**Why this priority**: 실제 데이터 규모(수십 개 네트워크·수백 포트)에서 가독성을 확보하지만, 데이터 표시 자체보다는 후순위다.

**Independent Test**: 확대·축소·화면 맞춤 조작 후 네트워크 요청이 없고, 노드 배치가 데이터 양에 따라 계산되어 겹침·잘림이 없는지 확인한다.

**Acceptance Scenarios**:

1. **When** `+`/`−`를 누르거나 캔버스에서 휠·드래그하면, **Then** 확대·축소·이동이 되고 데이터 요청은 발생하지 않는다.
2. **When** 화면 맞춤 버튼을 누르면, **Then** 전체 토폴로지가 뷰포트에 맞게 조정된다.
3. **Given** 미니맵이 표시되면, **Then** 현재 뷰포트 위치를 나타내고 클릭으로 이동할 수 있다.
4. **Given** 노드 수가 많아도, **Then** 자동 배치가 데이터 양에 맞춰 계산되어 노드가 겹치거나 카드 내용이 잘리지 않는다(긴 이름은 말줄임 + 전체 이름 title 제공).
5. 노드 드래그 이동·연결선 편집·저장 등 토폴로지 편집 동작은 제공하지 않는다.

### Edge Cases

- `externalGateway`가 `null`인 라우터가 `routers[]`(게이트웨이 있는 그룹)에 들어온 경우: 백엔드 안내와 모순이므로 게이트웨이 노드만 생략해 표시하고 차이로 기록한다.
- `gatewayIp`가 `null`인 서브넷: 정상 값으로 처리하고 게이트웨이 표기를 일관되게 생략한다.
- 필수 구조(`networkLayer`/`computeLayer` 객체 자체, 배열이어야 할 필드가 배열이 아님)가 깨진 응답: 매핑 오류로 처리해 오류 상태를 표시하며 빈 데이터로 숨기지 않는다.
- 같은 자원(예: 동일 프로젝트, VM 직결 외부 네트워크)이 네트워크·컴퓨트 양쪽 또는 여러 그룹에 나타나는 경우: 자원 ID와 표시 노드 ID를 분리해 중복 키 충돌 없이 렌더하고, 선택 강조는 표시 노드 단위로 한다.
- 응답에 자원 ID가 없는 항목: Swagger로 계약을 확인하고, 그래도 없으면 부모 경로 + 인덱스 기반의 안정적인 표시 키를 설계한다(이름을 식별자로 쓰지 않는다).
- 인증 만료(403 빈 body): 023 공통 처리에 위임하고 화면은 오류 상태를 표시한다.
- 매우 많은 포트(수백 개)를 가진 네트워크 카드: 카드 내부 스크롤 또는 접기로 캔버스 배치가 붕괴되지 않게 한다.
- 새로고침 중 이전 데이터: 명확한 로딩 상태를 표시하며, 실패 시 이전 데이터를 성공으로 오해하게 하지 않는다.

## Requirements *(mandatory)*

### Functional Requirements

**라우트·레이아웃**

- **FR-001**: `/topology/integrated` 경로에 통합 토폴로지 페이지를 연결하고 기존 AppLayout·LNB·breadcrumb(`CMP > 토폴로지 > 통합 토폴로지`)·page title(`통합 토폴로지`)을 재사용해야 한다.

**배포영역·초기 조회 (US1)**

- **FR-002**: 페이지 진입 시 배포영역 목록을 실제 API에서 조회하고 각 항목의 `name`을 Select 옵션 라벨·값으로 표시해야 한다(id 필드 없음). 목록은 배열 기반으로 처리한다.
- **FR-003**: 배포영역 목록의 로딩·빈 목록·`configured=false`(옵션 `(미설정)` 표기, 선택 시 조회 없이 안내)·오류 상태를 서로 구분해 표시해야 한다.
- **FR-004**: 토폴로지 데이터를 `GET /api/v1/topology?deployZone=<선택 name>`으로 조회해야 한다. 서버가 현재 이 파라미터를 무시함을 툴바에 안내하고, 그 외 파라미터를 만들지 않는다.
- **FR-005**: 토폴로지 조회의 로딩·빈 데이터(두 레이어 모두 빈 배열)·오류를 구분해 표시하고, 오류 시 재시도 수단을 제공해야 한다.
- **FR-006**: API 오류(HTTP 오류·envelope `success=false`·필수 스키마 불일치)를 정상 빈 데이터로 표시하지 않아야 한다.

**네트워크 레이어 (US2)**

- **FR-007**: 프로젝트 → 라우터 → 네트워크 → 서브넷 → 포트 계층을 캡처의 관계에 맞게 노드·연결선으로 표시해야 한다.
- **FR-008**: `externalGateway`가 있으면 `networkName`과 `ipAddress`를 담은 외부 게이트웨이 노드를 라우터와 연결해 표시해야 한다.
- **FR-009**: 네트워크 카드는 이름·상태·관리 상태·MTU·공유·외부 여부를, 서브넷 행은 이름·CIDR·게이트웨이(nullable)를, 포트 행은 VM 이름·IP·MAC·상태를 표시해야 한다(실측 계약 DIFF-012).
- **FR-010**: 서브넷의 `ports`가 빈 배열이면 해당 위치에 "포트 없음"을 표시해야 한다.
- **FR-011**: 프로젝트별 `routersWithoutGateway`·`unconnectedNetworks`·`externalNetworks`를 각각 별도 그룹 박스로 표시하고, 빈 배열이면 그룹 박스를 렌더하지 않아야 한다. 그룹 소속은 배열 위치로만 결정한다(DIFF-008).
- **FR-012**: 라우터 노드에 `staticRouteCount`와 관리 상태(`adminStateUp`)를 표시해야 한다.
- **FR-012a**: 메인 응답이 실측 계약과 다른 형태(특히 `externalNetworks` 항목)로 오면 런타임 스키마 검증으로 오류 상태에 노출해야 한다(DIFF-012).

**컴퓨트 레이어 (US3)**

- **FR-013**: 가용영역 → 물리노드 → 프로젝트 → VM 계층을 표시하고, 가용영역 `available`·물리노드 state/status를 표시해야 한다.
- **FR-014**: VM 상태 `ACTIVE`·`SHUTOFF`·`PAUSED`를 기존 상태 색상 규칙과 상태 텍스트로 함께 구분해야 하며, 그 외 값은 "기타/알 수 없음" 표현으로 원문을 표시하고 ACTIVE로 취급하지 않아야 한다.
- **FR-015**: `projectsWithoutVm`을 "VM 없는 프로젝트" 그룹 박스로 별도 표시해야 한다.

**레이어 토글·새로고침 (US4)**

- **FR-016**: 컴퓨트·네트워크 토글은 서로 독립적이며 초기값은 모두 ON이어야 한다.
- **FR-017**: 토글 변경은 보관된 응답에 대한 로컬 표시 여부만 변경하며 API 재호출을 유발하지 않아야 한다.
- **FR-018**: 두 토글이 모두 OFF이면 "표시할 레이어를 선택하세요" 안내를 표시해야 한다.
- **FR-019**: 새로고침 버튼은 토폴로지 데이터를 실제로 재조회해야 하며, 자동 polling·주기 재조회는 없어야 한다.

**노드 상세 패널 (US5)**

- **FR-020**: 노드 클릭 시 우측 패널을 열고 유형 Badge·이름·기본 정보 Key-Value를 표시해야 한다. 네트워크 노드는 서브넷 표·포트 표를, 라우터·프로젝트·VM은 Clarifications에 정의된 배열 표를 추가로 표시한다(DIFF-013).
- **FR-021**: 패널은 닫기 버튼·ESC로 닫히고, 내부 스크롤을 지원하며, 열려 있는 동안 선택 자원의 표시 노드를 모두 캔버스에서 강조해야 한다. VM 선택 시 같은 `vmId` 포트 행도 강조한다(DIFF-011).
- **FR-022**: 네트워크·라우터·프로젝트·VM·물리노드는 클릭 시 각 상세 API(`/topology/networks|routers|projects|servers/{id}`, `/topology/hypervisors/{hostname}`)를 지연 조회하고, 패널 안에 로딩·오류 상태를 표시해야 한다. 가용영역·외부 게이트웨이 노드·포트 행은 메인 응답 필드만 표시한다. API가 제공하지 않는 필드는 렌더하지 않으며 임의 생성·상태 추론을 하지 않는다.
- **FR-023**: "페이지로 이동" 버튼은 렌더하지 않아야 한다(대응 라우트 없음, DIFF-005).

**캔버스 탐색 (US6)**

- **FR-024**: 확대·축소·화면 맞춤 컨트롤과 휠·드래그 이동을 제공해야 하며, 이 조작은 데이터 요청을 유발하지 않아야 한다.
- **FR-025**: 미니맵으로 현재 뷰포트 위치를 표시하고 이동할 수 있어야 한다.
- **FR-026**: 노드 배치는 데이터 양에 맞춰 계산되어 겹침·잘림이 없어야 하며, 긴 텍스트는 말줄임과 전체 텍스트 제공으로 처리해야 한다.
- **FR-027**: 토폴로지 생성·편집·삭제·저장 동작을 제공하지 않아야 한다.

**데이터 처리**

- **FR-028**: 빈 배열과 명시적 nullable 값은 정상 응답으로 처리하고, `0`·`false`를 누락 값으로 취급하지 않아야 한다.
- **FR-029**: 자원 식별에는 서버 ID(프로젝트·라우터·네트워크·서브넷 `id`, 포트 `portId`, VM `id`)를 사용해야 한다. id가 없는 가용영역·물리노드는 서버 계약상 식별자인 `name`을 사용한다(DIFF-010).
- **FR-030**: 같은 자원이 여러 계층·그룹에 나타날 수 있으므로 자원 ID와 표시 노드 ID(레이어/부모 경로/자원 ID)를 구분해야 한다. 레이어 간 연결선은 그리지 않는다(DIFF-011).
- **FR-031**: API 미지원 값을 fixture·가짜 성공으로 대체하지 않아야 한다.

**차이 기록·디자인 원칙**

- **FR-032**: 검색창·별칭 토글은 렌더하지 않으며 그 이유를 `api-ui-differences.md`(TOPOLOGY-API-UI-DIFF-001·002)와 코드 주석에 동일 ID로 기록해야 한다.
- **FR-033**: Figma 캡처 이미지를 화면 전체 이미지로 렌더하지 않고, 캡처의 구조·정보 배치만 참고해 기존 디자인 토큰·innogrid-ui 컴포넌트로 구현해야 한다. Figma 생성 코드의 이미지 요소는 구현 완료로 간주하지 않는다.
- **FR-034**: 백엔드 안내와 Swagger가 다르면 차이를 `api-ui-differences.md`에 기록하고, 모순되어 판단 불가한 계약만 미확정으로 남긴다.
- **FR-035**: 기존 화면과 동일한 접근성 수준(키보드 조작, 상태의 색상+텍스트 병행 표기, aria 라벨)을 유지해야 한다.

### Key Entities

- **배포영역(DeployZone)**: 토폴로지 조회 대상 OpenStack 환경. `name`(표시·선택 값), `provider`, `configured`. id 없음.
- **토폴로지 응답(TopologyTree)**: `deployZone`·`provider`·`networkLayer`·`computeLayer`. 토글은 이 보관 데이터의 표시 여부만 바꾼다.
- **네트워크 레이어(NetworkLayer)**: `projects[]`. 네트워크 프로젝트는 `id`·`name`·`routers[]`(외부 게이트웨이 있음)·`routersWithoutGateway[]`·`unconnectedNetworks[]`·`externalNetworks[]`를 가진다.
- **라우터(RouterNode)**: `id`·`name`·`status`·`adminStateUp`·`staticRouteCount`·`externalGateway{networkId, networkName, ipAddress} | null`·`networks[]`.
- **네트워크(실측)**: `id`·`name`·`status`·`adminStateUp`·`mtu`·`shared`·`external`·`subnets[]`.
- **서브넷(실측)**: `id`·`name`·`cidr`·`gatewayIp | null`·`ports[]`.
- **포트(실측)**: `portId`·`vmId`·`vmName`·`status`·`ipAddress`·`macAddress`. `vmId`가 컴퓨트 VM과의 연결 키.
- **컴퓨트 레이어(ComputeLayer)**: `zones[]`·`projectsWithoutVm[]{id, name}`.
- **가용영역(ComputeZone)**: `name`(식별자)·`available`·`hosts[]`. **물리노드(ComputeHost)**: `name`(식별자)·`state`·`status`·`projects[]`. **컴퓨트 프로젝트(ComputeProject)**: `id`·`name`·`vms[]`. **VM(VmSummary)**: `id`·`name`·`status`.
- **상세 응답**: `NetworkDetail`(+`SubnetDetail[]`·`PortDetail[]`), `RouterDetail`(+`RouterInterface[]`·`StaticRoute[]`), `ProjectDetail`(+`ProjectVm[]`), `ServerDetail`(+`ServerIp[]`·`SecurityGroupRule[]`), `HypervisorDetail`. 노드 선택 시 지연 조회하는 서버 상태.
- **표시 노드(DisplayNode)**: 캔버스에 그려지는 단위. 계층 경로 기반 고유 표시 ID와 서버 자원 ID를 분리 보유하고 유형·레이어·부모를 가진다.
- **선택 상태(Selection)**: 현재 선택된 표시 노드. 상세 패널 열림 여부와 강조를 결정한다.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 실제 API 응답으로 네트워크·컴퓨트 두 레이어와 세 가지 별도 그룹(외부 게이트웨이 없는 라우터, 라우터 미연결 네트워크, VM 없는 프로젝트)이 응답에 존재할 때 100% 렌더된다. 외부 네트워크 항목이 누락되지 않는다.
- **SC-002**: 페이지 진입 시 배포영역·토폴로지 요청은 각 1회이며, 컴퓨트/네트워크 토글·확대·축소·화면 맞춤·미니맵 조작 시 네트워크 요청이 0건 추가된다.
- **SC-003**: 새로고침 클릭 1회당 토폴로지 요청 정확히 1회가 발생하고, 페이지를 5분 열어 두어도 자동 요청이 0건이다.
- **SC-004**: 빈 목록·미설정·빈 데이터·API 오류·스키마 불일치의 5가지 상황이 서로 다른 화면 상태로 구분 표시되며, 오류가 빈 데이터로 표시되는 경우가 0건이다.
- **SC-005**: 상세 패널에 표시되는 모든 값이 API 응답 필드에 1:1 대응한다(임의 생성·추론 필드 0개). 네트워크 패널은 캡처의 KV 6행·서브넷 6열·포트 6열을 모두 표시한다.
- **SC-010**: 노드 클릭 1회당 상세 요청은 해당 유형의 상세 API 1회이며, 같은 노드를 다시 열 때는 캐시된 결과를 사용한다.
- **SC-006**: 캡처 규모(네트워크 6개 이상, 포트 20개 이상)의 데이터에서 노드 겹침·텍스트 잘림이 0건이다.
- **SC-007**: VM 상태 3종과 기타 값이 색상과 텍스트로 모두 구분되어 텍스트만으로 상태를 판별할 수 있다.
- **SC-008**: 프로젝트의 빌드와 린트 검사가 오류 없이 통과한다.
- **SC-009**: Figma와 다른 항목(검색·별칭·잠금·미확인 필드·이동 버튼·배포영역 선택)이 모두 TOPOLOGY-API-UI-DIFF ID로 문서와 코드 주석에 기록된다.

## Assumptions

- 인증·Bearer 주입·envelope(`{ success, data, message }`) 파싱·403 처리는 023 공통 구현을 그대로 재사용하며 중복 구현하지 않는다.
- 그래프 캔버스는 innogrid-ui에 그래프 컴포넌트가 없음이 004·022에서 확인되어 있으므로 기존 `TopologyGraph`·`NetworkMapCanvas` 방식(SVG 연결선 + 절대 배치 HTML 노드)을 승계해 직접 구현한다. 새 그래프 라이브러리는 사용자 승인 없이 추가하지 않는다. innogrid-ui 컴포넌트(Select·Toggle·Badge·Button·Table·패널 등) 존재 여부는 plan 단계에서 MCP로 확인한다.
- 캡처에 컴퓨트 레이어 노드 형태가 없으므로 네트워크 카드와 동일한 카드·상태점 스타일을 준용한다.
- 노드 배치는 계층별 자동 레이아웃(수직 트리)으로 계산하며 좌표를 저장하지 않는다.
- 캡처의 상세 패널은 화면 폭의 약 56%를 차지하는 우측 슬라이드 패널로 판독한다. 기존 프로젝트에 우측 패널 선례가 있으면 그 패턴을 따른다.
- 기본 정보 표시 라벨은 캡처의 한국어 라벨(상태·MTU·공유·외부 네트워크 등)을 따르되 API가 제공하는 필드에 한정한다.
- 상태 문자열은 enum이 Swagger에 명시되지 않아 자유 문자열로 취급한다. 실측상 VM·네트워크·라우터는 대문자(`ACTIVE`), 물리노드 `state`/`status`는 소문자(`up`/`disabled`)다. 색상 매핑은 알려진 값만 하고 나머지는 "기타"로 원문 표시한다.
- 상세 6종 API의 인증·envelope는 `GET /topology` 실측(200, `{ success, data }`)과 동일하다고 가정하며, 미인증은 023 실측대로 403 빈 body다.

### 미확정 (백엔드 확인 필요 — 확인 전 UI는 안내·미표시로 처리)

1. `externalNetworks[]` 항목의 실제 형태(실측 빈 배열). 네트워크 형태로 가정하되 런타임 검증(DIFF-012).
2. 외부 게이트웨이 포트 ID 제공 여부 — 없으면 `/topology/ports/{id}` 상세를 사용할 수 없다(DIFF-014).
3. `configured=false`의 정확한 서버 의미(DIFF-007 해석 검증).
