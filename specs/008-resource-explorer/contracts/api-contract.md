# API Contract: 자원 탐색기 (008-resource-explorer Phase 2)

**작성**: 2026-09-15 | **원본**: `http://101.79.72.52:8080/v3/api-docs`(OpenAPI 3, 2026-09-15 조회 — 총 283 path, 태그 `관측 > 자원 탐색기 (…)` 82 path) | **차이·결정**: [../api-ui-differences.md](../api-ui-differences.md) | **실측**: §5

> 이 문서는 계약 **기록**이다. 구현 시 여기에 없는 endpoint·필드를 쓰지 않는다. Swagger에 `required`·`nullable`·오류 응답 선언이 없어(200만) 응답 전 필드를 optional/nullable로 다룬다. `page`는 1부터, `sort`는 `{필드},{asc|desc}`.

## §0. 공통

- 인증·envelope(`{success,data,message}`)·403 빈 body 처리·GET 재시도는 공통 client(`src/shared/api`)가 담당한다(023). 화면은 `ApiError`만 받는다.
- 시간: 응답 `*At`는 ISO date-time 문자열, 시계열 `DataPoint.timestamp`는 **Unix 초**. 기간 파라미터는 두 계열이 섞여 있다 — ① `from`/`to`(date-time) + `step`(기본 `300s`, 미지정 시 **오늘 00시~현재**) ② `interval` enum `LAST_10M|LAST_1H|LAST_6H|LAST_24H|LAST_30D|LAST_90D`(지금 기준, 버킷은 서버 결정).
- 상태 enum: `RUNNING|PENDING|STOP|ERROR`(노드·VM 공통). Figma는 Running/Stop/Error 3종 + 역할 카드의 Pending.
- 스코프: 트리·집계·목록 전부 **현재 사용자 토큰의 역할** 범위. `roleName`이 토큰 역할이 아니면 404.
- 미구현 표시: `(구현 전 — 501)` 서술이 있는 endpoint는 VM GPU 6종(§1-H).

## §1. Endpoint 목록 (82) — 화면 단위별

### A. 트리 (4)

| # | Method·Path | 파라미터 | 응답 | 비고 |
|---|---|---|---|---|
| A1 | `GET /monitoring/resource-explorer/tree` | `mdcIds[]?` `keyword?` | `ResourceTreeNodeResponse`(중첩 `children`) | 전체 계층 1회. 사용률·시계열 없음 |
| A2 | `GET …/tree/roots` | `mdcIds[]?` `keyword?` | `ResourceTreeNodeResponse[]` | Lazy 루트(역할) |
| A3 | `GET …/tree/{treeNodeId}/children` | path | `ResourceTreeNodeResponse[]` | Lazy 자식 |
| A4 | `GET …/tree/search` | `keyword*` `types[]?` `limit=20` | `ResourceTreeSearchResponse[]`(node + path[]) | 검색 결과 + 상위 경로 |

`ResourceTreeNodeResponse.type` enum(32): `ROOT|ROLE|PHYSICAL_ROOT|MDC|PHYSICAL_HOST|VIRTUAL_RESOURCE_GROUP|VIRTUAL_RESOURCE|VM_ROOT|NAMESPACE|INFRA|NODE_GROUP|UNCLASSIFIED|VIRTUAL_MACHINE|CPU|MEMORY|DISK|DISK_IO|FILE_SYSTEM|NETWORK|PROCESS|SERVICE_STATUS|SWAP|SYSTEM|GPU_GROUP|GPU_DEVICE|HARDWARE|HW_TEMPERATURE|HW_FAN|HW_POWER|HW_VOLTAGE|HW_HEALTH|HW_EVENTS`. 필드: `id, parentId, name, resourceId, roleName, mdcId, provider, status, monitoringStatus(NOT_CONFIGURED|COLLECTING|UNAVAILABLE|NO_DATA), leaf, childCount, children`.

**실측 계층(2026-09-15)**: `ROOT 전체 자원 → ROLE(ADMIN·USER) → VM_ROOT 가상머신 → NAMESPACE openstack → INFRA openstack-infra-01 → NODE_GROUP openstack-nodegroup-01 → VIRTUAL_MACHINE(monitoringStatus COLLECTING) → CPU·MEMORY·DISK(자식 2)·NETWORK·PROCESS…`. 물리(PHYSICAL_ROOT/MDC/PHYSICAL_HOST)는 **현재 데이터 없음**. 노드 id 예: `role:ADMIN`, `ns:ADMIN:openstack`, `tbvm:ADMIN:openstack:openstack-infra-01:openstack-nodegroup-01-1`, `cat:tbvm:…:CPU`.

### B. 전체 자원(ROOT) (4) · 역할(ROLE) (4)

| # | Path | 파라미터 | 응답 | UI |
|---|---|---|---|---|
| B1 | `…/root/summary` | — | `RootSummaryResponse{roleCount, mdcCount, nodeCount, vmCount, running/error/pending/stopCount}` | 카드 8 |
| B2 | `…/root/roles` | `keyword? page size sort=name,asc` | `Page<RoleListItemResponse{roleName,name,managerName,memberCount,mdcCount,nodeCount,nodeStatus:StatusSummary,vmCount,vmStatus}>` | 역할 목록(스택바) |
| B3 | `…/root/node-status` · B4 `…/root/vm-status` | — | `ResourceStatusDistributionResponse{resourceKind,totalCount,statusCounts[{status,count}]}` | 도넛 |
| B5 | `…/role/{roleName}/summary` | path | `RoleSummaryResponse{memberCount, mdcCount, namespaceCount, nodeCount, vmCount, running/pending/stop/errorCount}` | 카드(9값) |
| B6 | `…/role/{roleName}/areas` | `keyword? page size sort=name,asc` | `Page<RoleAreaListItemResponse{areaId, kind(MDC\|NAMESPACE), name, nodeCount, nodeStatus, vmCount, vmStatus}>` | "배포영역" 섹션 |
| B7 | `…/role/{roleName}/node-status` · B8 `…/vm-status` | path | `ResourceStatusDistributionResponse` | 도넛(Figma hidden) |

`StatusSummary{total,running,error,pending,stop}` — 스택바 데이터.

### C. 노드 그룹 = MDC (3) · 가상머신 그룹 = Namespace/Infra/NodeGroup (7)

| # | Path | 파라미터 | 응답 | UI |
|---|---|---|---|---|
| C1 | `…/mdc/summary` | `roleName? mdcId?` | `MdcSummaryResponse{totalCount, running/pending/stop/errorCount}` | 상태 카드 |
| C2 | `…/mdc/top` | `roleName? mdcId? metric=CPU∈CPU\|MEMORY\|FILE_SYSTEM interval=LAST_10M limit=5` | `NodeTopResponse[]{nodeId,name,alias,status,value,cpu/memory/fileSystemUtilization,fileSystemFreeGb,fileSystemTotalGb}` | Top 5 — 설명 "행마다 3지표 포함, 탭 전환 재조회 불필요"는 **미채택**(순위가 요청 metric 기준이라 지표 탭 전환 시 재조회, Clarify 2026-09-15). 미수집 호스트 제외 |
| C3 | `…/mdc/nodes` | `roleName? mdcId? status? searchField=NAME∈NAME\|ALIAS\|IP keyword? page size sort=name,asc` | `Page<NodeListItemResponse{nodeId,name,alias,status,ipAddresses[],cpu/memory/fileSystemUtilization}>` | 노드 목록 — 서버 필터·검색·정렬·페이지. 사용률 null=미수집 |
| C4 | `…/namespace/summary` | `roleName? nsId*` | `NamespaceSummaryResponse{nsId,name,infraCount,vmCount,4 status,tumblebugUnavailable}` | 화면 미정의 |
| C5 | `…/namespace/infras` | `roleName? nsId* keyword? page size sort` | `Page<InfraListItemResponse{infraId,name,tumblebugStatus,vmCount,vmStatus}>` | 화면 미정의 |
| C6 | `…/infra/summary` | `roleName? nsId* infraId*` | `InfraSummaryResponse{…,nodeGroupCount,unclassifiedCount}` | 화면 미정의 |
| C7 | `…/infra/node-groups` | 동일 | `NodeGroupListItemResponse[]{nodeGroupId,name,unclassified,vmCount,vmStatus}` | 미분류 행 `@unclassified` |
| C8 | `…/node-group/summary` | `roleName? nsId* infraId* nodeGroupId?` | `NodeGroupSummaryResponse{totalCount,4 status}` | vm 그룹 카드(nodeGroupId 생략=Infra 전체) |
| C9 | `…/node-group/top` | + `metric interval limit` | `VmTopResponse[]`(NodeTop 동형 + tumblebugStatus) | vm Top 5 |
| C10 | `…/node-group/vms` | + `status? searchField(NAME\|IP) keyword? page size sort` | `Page<VmListItemResponse{vmId,name,status,tumblebugStatus,provider,ipAddresses[],3 util,fsFree/TotalGb}>` | vm 목록 |

### D. 개별 노드(PHYSICAL_HOST) 공통 (5)

| # | Path | 파라미터 | 응답 | UI |
|---|---|---|---|---|
| D1 | `…/node/{nodeId}/summary` | path | `NodeSummaryResponse{lastUpdatedAt, cpu{utilizationPercent,coreCount}, memory{utilizationPercent,freeGb,totalGb}, fileSystem{…}, networkTraffic{receiveBytesPerSec,transmitBytesPerSec}, gpu{utilizationPercent,gpuCount}, vram{utilizationPercent,freeGb,totalGb}}` | 주요 지표 카드 6 + 최근 업데이트 |
| D2 | `…/node/{nodeId}/metrics/trend` | `metric?∈CPU\|MEMORY\|FILE_SYSTEM\|NETWORK\|GPU\|VRAM interval=LAST_10M` | `NodeMetricTrendResponse[]{metric,unit,from,to,step,series[{name,dataPoints[{timestamp,value}]}]}` | 모니터링 요약 6 — metric 생략 시 6종 배열, NETWORK 2시리즈 |
| D3 | `…/node/{nodeId}/info` | path | `NodeInfoResponse{nodeId,name,ip,uptimeDays,type,vmCount,cpuAllocatedCores,memoryAllocatedGb,storage,provider,platformType}` | 노드 정보 9 + 배지 2 |
| D4 | `…/node/{nodeId}/vms` | `status? keyword? page size sort` | `Page<NodeVmListItemResponse{vmId,name,alias,status,ipAddresses[],cpu/memory/diskUtilization}>` | 가상머신 탭(Figma 미정의) |
| D5 | `…/node/{nodeId}/usage` | `interval=LAST_30D page size sort=date,desc` | `Page<NodeDailyUsageResponse{date,maxCpu/Memory/FileSystemUtilization,maxVmCount}>` | 자원 사용 현황 탭(Figma 미정의) |

### E. 노드 하위 자원 — CPU (3) · Memory (1) · Network (1) · File system (6) · GPU (12)

| # | Path | 파라미터 | 응답 | UI |
|---|---|---|---|---|
| E1 | `…/node/{nodeId}/cpu/summary` | path | `CpuSummaryResponse{usedPercent,ioWaitPercent,systemPercent,stealPercent}` | CPU 카드 4 |
| E2 | `…/cpu/devices` | `page size sort=cpuId,asc` | `Page<CpuDeviceListItemResponse{cpuId,socket,vendor,model,coreCount,threadCount,baseClockGhz,collectStatus,lastCollectedAt}>` | CPU 목록 9컬럼 |
| E3 | `…/cpu/metrics/trend` | `metric=CPU_USAGE∈CPU_USAGE\|CPU_UTILIZATION\|CPU_USAGE_MHZ\|CPU_USAGE_TIME\|CPU_IDLE_TIME\|CPU_WAIT_TIME\|CPU_READINESS from? to? step=300s` | `CpuMetricTrendResponse{metric,unit,from,to,step,series[]}` | 모니터링 탭 — **1 metric = 1 요청**. `CPU_READINESS`는 물리 노드 미지원 |
| E4 | `…/memory/metrics/trend` | `metric=MEMORY_USED∈MEMORY_USED\|MEMORY_USED_PERCENT\|MEMORY_FREE\|MEMORY_FREE_PERCENT\|MEMORY_TOTAL from to step` | 동형 | Memory 카테고리(Figma 미정의) |
| E5 | `…/network/metrics/trend` | `metric=NETWORK_TOTAL∈…9종 from to step` | 동형 — 값 원시 단위(B/s·pps·/s) | Network 카테고리(Figma 미정의) |
| E6 | `…/file-system/summary` | path | `FileSystemGroupSummaryResponse{totalMountCount,nearFullCount,maxUsedPercent(+MountPath),maxUsedGb(+MountPath),totalSizeGb,totalUsedGb,totalFreeGb,maxInodeUsagePercent}` | FS 카드 8 |
| E7 | `…/file-system/mounts` | `page size sort=mountPath,asc` | `Page<FileSystemMountListItemResponse{mountPath,fsType,totalGb,usedPercent,usedGb,freeGb,inodeUsagePercent}>` | FS 목록 7컬럼 |
| E8 | `…/file-system/metrics/trend` | `metric=FS_USED∈FS_USED\|FS_USED_PERCENT\|FS_FREE\|FS_FREE_PERCENT\|FS_TOTAL\|FS_INODE_USAGE_PERCENT from to step` | 동형(마운트 합산) | FS 그룹 모니터링(Figma 미정의) |
| E9 | `…/file-system/mount/summary` | `mountPath*` | `FileSystemMountSummaryResponse{totalGb,usedPercent,usedGb,freeGb,growth24hGb,inodeUsagePercent}` | /data 카드 6 |
| E10 | `…/file-system/mount/info` | `mountPath*` | `FileSystemMountInfoResponse{mountPath,fsType,collectStatus,lastCollectedAt}` | /data 정보 |
| E11 | `…/file-system/mount/metrics/trend` | `mountPath* metric from to step` | 동형 | /data 모니터링(Figma 미정의) |
| E12 | `…/gpu/summary` | path | `GpuGroupSummaryResponse{totalGpuCount,vramUtilizationPercent,vramUsedGb,vramTotalGb,totalPowerWatts,peakPowerWatts,maxTemperatureCelsius}` | GPU 카드 4 |
| E13 | `…/gpu/health` | path | `GpuHealthSummaryResponse{anomalyLevel(NORMAL\|WARNING\|CRITICAL),anomalyGpuCount,anomalyMessage,collectStatus:HealthCard,eccDbeErrors,pcieReplayCounter,clocksEventReasons}` / `HealthCard{level,count}` | 상태 요약 |
| E14 | `…/gpu/devices` | `page size sort=gpuId,asc` | `Page<GpuDeviceListItemResponse{gpuId,model,gpuUtilCurrent/AvgPercent,vramUtilCurrent/AvgPercent,vramUsedGb,vramTotalGb,temperatureCelsius,powerWatts,recentAlarmCount}>` | GPU 목록 8컬럼 |
| E15 | `…/gpu/metrics/trend` | `metric=GPU_UTILIZATION∈GPU_UTILIZATION\|VRAM_UTILIZATION\|VRAM_USED\|GPU_POWER\|GPU_TEMPERATURE\|FAN_SPEED from to step` | `GpuMetricTrendResponse`(GPU별 분해 시리즈) | GPU 그룹 모니터링(Figma 미정의) |
| E16 | `…/gpu/devices/{gpuId}/summary` | path | `GpuDeviceSummaryResponse{gpuUtilizationPercent,vramUtilizationPercent,vramUsedGb,vramTotalGb,powerWatts,temperatureCelsius,fanSpeedPercent}` | GPU 01 카드 6 |
| E17 | `…/gpu/devices/{gpuId}/info` | path | `GpuDeviceInfoResponse{model,uuid,pciBusId,cudaVersion,driverVersion,nvmlVersion,vbiosVersion,pState,collectStatus,lastCollectedAt}` | GPU 정보 10 |
| E18 | `…/gpu/devices/{gpuId}/health` | path | `GpuHealthSummaryResponse` | GPU 01 상태 요약 |
| E19 | `…/gpu/devices/{gpuId}/metrics/trend` | `metric from to step` | 동형 | GPU 01 모니터링(Figma 미정의) |
| E20 | `…/gpu/health/collect-status` · E21 `…/gpu/devices/{gpuId}/health/collect-status` · E22 `…/gpu/health/pcie-replay?gpuId?` · E23 `…/gpu/health/clocks-events?gpuId?` · E24 `…/gpu/health/xid-errors?gpuId?` | — | `GpuCollectStatusResponse` / `GpuDeviceCollectStatusResponse` / `GpuPcieReplayResponse{counters[{gpuId,cumulative,delta1h,delta24h}],trend24h[]}` / `GpuClocksEventsResponse{gpus[{gpuId,model,activeReasons[],guide}]}` / `GpuXidErrorsResponse{totalCount,lastOccurredAt,errors[{xid,gpuId,occurredAt,recurrence24h,workloadUtil/VramPercent,interpretations[]}]}` | **009 사이드패널**(008 범위 밖, 재사용 연결만) |

### F. 노드 로그/트레이스 — 수집 서비스 (16)

`…/node/{nodeId}/services`(GET 목록·POST 추가), `/discovered`, `/validate`(POST), `/{serviceId}`(PUT·DELETE), `/{serviceId}/logs`(+`/files` `/summary` `/trend`), `/{serviceId}/traces`(+`/endpoints` `/methods` `/ports` `/summary` `/trend` `/{traceId}` `/{traceId}/logs`). Figma `10:47347`(로그/트레이스 탭·서비스 추가 위저드 3단계·로그/트레이스 상세 페이지·트레이스 상세 패널)에 대응. **008 범위 밖 — 별도 feature 권고**(DIFF-018).

### G. 가상머신(VIRTUAL_MACHINE) (8) — 009 화면

`…/vm/summary`·`/info`·`/metrics/trend`(interval)·`/cpu/summary`·`/cpu/devices`·`/cpu/metrics/trend`(metric 9종 = Figma CPU 9차트와 일치, interval)·`/memory/metrics/trend`(9종)·`/network/metrics/trend`(8종). 공통 파라미터 `roleName? nsId* infraId* nodeId*`(nodeId = VM id). `VmInfoResponse` 19필드(Tumblebug 기준 — Figma 11필드와 불일치, 009에서 매핑).

### H. 가상머신 GPU (6) — **구현 전(501)**

`…/vm/gpu/summary`·`/metrics/trend`·`/instances`·`/instances/{id}/summary`·`/allocation`·`/info`·`/metrics/trend`. 스키마는 Figma 10:46787·10:46948과 1:1이나 서버가 501을 반환한다.

## §2. 페이지 응답 공통

`PageResponse<T>{items[], page, size, totalElements, totalPages}` — 011·017·021과 동일 형태(공통 `PageResponse` 타입 재사용).

## §3. 화면 ↔ API 매핑 요약 (조사 단위 6종)

| 조사 단위 | Figma | API | 판정 |
|---|---|---|---|
| 자원 트리 초기 조회·펼침·검색·선택 | 10:44119 | A1(전체) / A2+A3(lazy) / A4(검색) | **연동** — A1 1회 + 내장 검색(DIFF-003) |
| 전체·역할 그룹 개요 | 역할 10:44313 / 전체 자원 화면 없음 | B1~B8 | **연동**(역할) · 전체 자원은 역할 레이아웃 재사용(DIFF-005·006) |
| 노드 그룹(MDC)·가상머신 그룹 | 10:44082·10:44565 / 10:47114(009) | C1~C3 / C8~C10 | **연동**(MDC) · vm 그룹은 009 재사용. Namespace/Infra 화면 미정의(DIFF-027) |
| 노드·VM 목록·상세 | 10:44796 / 10:46612(009) | D1~D5 / G | **연동**(노드 개요·정보·요약 차트) · 가상머신·자원 사용 현황 탭은 확인 필요(DIFF-016) · VM은 009 |
| CPU·Memory·Network·FS·GPU 하위 자원 | 10:44963·10:45975·10:45214·10:45849·10:45444·10:45695 | E1~E19 | **연동**(개요 전부, CPU 모니터링) · Memory/Network/FS/GPU 모니터링은 API 존재·Figma 미정의(DIFF-021) · 009 패널 E20~E24 재사용 |
| 모니터링 차트·기간·새로고침 | 10:45975 | E3(from/to/step) · D2(interval) | **연동** — 기간 필터 기능화(DIFF-019) · 자동 갱신 주기 미정(DIFF-020) |
| 알람·로그·모달·변경 작업 | 10:46097·10:46335·10:46565 / 10:47347 | `/monitoring/alarms/*`(010) / F | **010 재사용**(resourceType·resourceId·areaId 파라미터, DIFF-017·025·026) · 로그/트레이스는 별도 feature(DIFF-018) |

## §4. 알람 API 스코프 파라미터 (010 재사용 조건)

`GET /monitoring/alarms/histories`: `level[] roleName areaId resourceType(node|vm|gpu) resourceId policyId searchField(ALL|RESOURCE_NAME|POLICY_NAME) keyword from to page size sort` — 설명: "areaId — 트리의 MDC는 mdcId, Namespace는 TB:{nsId}", "resourceId — **자원 탐색기 알람 탭에서 사용**". `GET /monitoring/alarms/policies`: `roleName areaId resourceType resourceId level keyword page size sort` — "resourceId — 자원 탐색기 알람 탭에서 해당 자원이 대상에 포함된 정책만". 응답 `AlarmHistoryListItemResponse{alarmId,occurredAt,level,source,status,resourceType,resourceId,resourceName,criterion,observedValue,roleName,areaId,areaKind,areaName,policyId,policyName,deliveryCount,acknowledged,inhibited}`. **현재 010 코드(`HistoryListParams{roleId, deploymentId}`)는 이 계약과 다르다** — 010 갱신이 선행 조건(DIFF-017).

## §5. 실측 (2026-09-15, 로그인 세션 GET만)

| 항목 | 결과 |
|---|---|
| `root/summary` | 200 `{roleCount:2, mdcCount:0, nodeCount:0, vmCount:1, running:1, 나머지 0}` |
| `root/roles` | 200 items 2 — `ADMIN{memberCount:1, mdcCount:0, nodeCount:0, nodeStatus:null, vmCount:1, vmStatus{total:1,running:1,…}}`, `USER{…, vmStatus:null}`. `managerName:null` |
| `tree/roots` | 200 `[{id:"role:ADMIN", parentId:"root", type:ROLE, resourceId:"ADMIN", roleName:"ADMIN", leaf:false, childCount:1}, {…USER, leaf:true, childCount:0}]` |
| `tree` | 200 — §1-A 실측 계층. **물리 노드(MDC/PHYSICAL_HOST) 0건, VM 1건**(Tumblebug openstack) |
| null 관찰 | `managerName`, `nodeStatus`(노드 0건), `vmStatus`(VM 0건), 트리의 `mdcId`·`provider`·`status`·`monitoringStatus`는 해당 없을 때 **누락(undefined)** |
| `role/ADMIN/summary` · `role/ADMIN/areas` (구현 단계) | 200 — areas items 1 `{areaId:"TB:openstack", kind:NAMESPACE, name:"openstack", nodeCount:0, vmCount:1, vmStatus{…}}` |
| `alarms/histories?areaId=TB:openstack` · `alarms/policies?resourceId=TB:openstack/openstack-infra-01/openstack-nodegroup-01-1` | 200(0건) — **A-1 해소**: 알람 스코프 값 = 트리 `resourceId` 그대로 |
| `alarms/histories?roleName=ADMIN&resourceType=node&resourceId=node-01` | 200(0건) — 노드 스코프 파라미터 수용 확인(값은 대체 트리) |
| `vm/gpu/summary?nsId=openstack&infraId=…&nodeId=…` | **403 빈 body**(501 아님) — 공통 client가 refresh 후 재시도해도 403. 009 연동 시 "구현 전" 문구가 아닌 권한 문구가 나올 수 있음(DIFF-030 비고) |
| `node/x/summary` · `node/x/services` | 404 `message:"노드를 찾을 수 없습니다."` — 화면은 서버 message 그대로 표시 |
| `namespace/summary?nsId=openstack` (직접 호출, 2026-09-15) | **응답 없음(pending 유지)** — Tumblebug 조회 지연 추정. 프론트는 트리 필드 부재로 이 요청을 보내지 않음. 백엔드 확인 필요(B-3) |
| `alarms/histories?roleName=ADMIN&areaId=TB:openstack` (Namespace 알람 탭) | 200(0건) — Phase 3 Namespace 화면에서 실측 |

**미실측**: 노드·CPU·FS·GPU 계열(D·E)은 물리 노드가 없어 값·null 분포 미확인. VM 계열(G)은 데이터가 있으나 009 범위라 이번 조사에서 호출하지 않았다. 알람 스코프 파라미터의 실제 필터 동작(areaId=mdcId, resourceId 형식이 트리 `resourceId`인지 `id`인지)은 **미확인(A-1)**.

## §6. 미확인 (Swagger 문면으로 결정 불가)

| ID | 항목 | 영향 |
|---|---|---|
| A-1 | ~~알람 `resourceId`/`areaId`에 넣을 값이 트리 `resourceId`인지 트리 `id`인지~~ **해소(2026-09-15 실측)**: 트리 `resourceId`(§5) | 알람 탭 스코프 — 구현 반영(`NodeGroupOverview`·`NodeOverview` scope) |
| A-2 | 노드 `nodeId` path 값 = 트리 PHYSICAL_HOST의 `resourceId`인지 `id`인지 — **미실측 유지**(물리 노드 0건). 구현 가정: `resourceId` 필드(마운트 `resourceId`=mountPath, GPU `resourceId`=gpuId), 필드 부재 시 `unsupported(missing-identifier)`로 요청 안 함 | 모든 노드 계열 요청 — 물리 노드 유입 시 quickstart B5~B12 재검증 |
| A-3 | `collectStatus`(CPU·FS·GPU) 문자열 값 집합 | 칩 색 매핑 — 원값 표시 |
| A-4 | `from/to` 시간대 표기(003 실측: `Z` 허용 — 동일 서버라 준용) | 기간 변환 |
| A-5 | `mdc/*`·`node-group/*`의 `roleName` 생략 시 합산 규칙(설명 있음) — 트리에서 진입하므로 항상 전달 | — |
| A-6 | 응답 null 분포(D·E 전부) — 물리 노드 데이터 유입 후 | mapper null 처리 |
| A-7 | 자동 갱신 주기 — API·Figma 근거 없음 | DIFF-020 |
| A-8 | `NodeInfoResponse.provider/platformType` 값 집합 — 배지 라벨 | DIFF-015 |
| B-1 | VM 계열 API(`vm/*`·namespace/infra/node-group) 필수 `nsId/infraId/nodeGroupId/nodeId`를 트리 응답 어느 필드에서 얻는가 — Swagger `ResourceTreeNodeResponse`에 해당 필드 없음(`resourceId="TB:openstack/…"`·`name`만). **결정(2026-09-15)**: 필드 제공 전제(DIFF-031) — 백엔드에 트리 응답 `nsId·infraId·nodeGroupId` 추가 요청, 제공 전까지 "식별자 미제공" 안내. 실측 시도(`namespace/summary?nsId=openstack`)는 응답 미수신으로 미완 | 가상머신 계열 전체 |
| B-3 | `namespace/summary`가 응답 없이 pending으로 남음(2026-09-15 직접 호출). 타임아웃·오류 응답 정책 확인 필요 | Namespace 화면(필드 제공 후) |
| B-2 | `role/{roleName}/areas`에 `kind` 필터 파라미터 없음 → PHYSICAL_ROOT/VM_ROOT 화면은 전체 kind 목록(DESIGN-012). 필터 추가 시 적용 | 그룹 루트 화면 |


## §7. Phase 3 확장 매핑 (2026-09-15 — Swagger 재확인 결과, 화면 ↔ endpoint)

| 화면(DESIGN) | Endpoint | 파라미터·응답 요점 | 비고 |
|---|---|---|---|
| Namespace 개요(002) | C4 `namespace/summary` · C5 `namespace/infras` | `nsId*`; summary `infraCount,vmCount,4 status,tumblebugUnavailable` / infras `Page<{infraId,name,tumblebugStatus,vmCount,vmStatus{total,running,error,pending,stop}}>` sort `name|tumblebugStatus|vmCount`, keyword(이름·ID) | 상태 버킷 규칙은 서버(Running→RUNNING, Creating·Rebooting→PENDING, Suspended·Terminated→STOP, Failed·Undefined→ERROR) |
| Infra 개요(003) | C6 `infra/summary` · C7 `infra/node-groups` | `nsId* infraId*`; summary `vmCount,4 status,nodeGroupCount,unclassifiedCount,tumblebugStatus(원문)` / node-groups **배열**(`nodeGroupId,name,unclassified,vmCount,vmStatus`), 미분류 `@unclassified` 마지막 | 배열 → 페이지 UI 없음 |
| NodeGroup·미분류(004) | C8 `node-group/summary` · C9 `node-group/top` · C10 `node-group/vms` | `nsId* infraId* nodeGroupId?`(화면은 항상 전달); top `metric∈CPU|MEMORY|FILE_SYSTEM interval limit=5` → `VmTopResponse[]`; vms `status? searchField∈NAME|ALIAS|IP keyword page size sort=name,asc` → `Page<VmListItemResponse{vmId,name,status,tumblebugStatus,provider,ipAddresses[],3 util,fsFree/TotalGb}>` | 설명은 NAME|IP → 화면 2종 노출 |
| VM 개요·모니터링(005) | G `vm/summary`·`vm/info`·`vm/metrics/trend?metric?&interval` | `nsId* infraId* nodeId*`; summary 카드 5(`cpu,memory,fileSystem,networkTraffic,gpu{utilizationPercent,vramFreeGb,vramTotalGb}`,`lastUpdatedAt`); info 19필드; trend metric 생략 시 6종 | interval만(from/to 없음) |
| VM CPU/Memory/Network(005) | `vm/cpu/metrics/trend`(9종 %) · `vm/memory/metrics/trend`(9종 GB/% — Free=MemFree, Available=MemAvailable) · `vm/network/metrics/trend`(8종 원시 단위) | `interval` 6종 | `vm/cpu/summary`·`devices` 빈 스키마 → 미사용(DIFF-037) |
| 노드 가상머신 탭(006) | D4 `node/{nodeId}/vms` | `status? keyword? page size sort=name,asc` → `Page<{vmId,name,alias,status,ipAddresses[],cpu/memory/diskUtilization}>` | searchField 없음 |
| 노드 자원 사용 현황(007) | D5 `node/{nodeId}/usage` | `interval=LAST_30D(6종) page size sort=date,desc` → `Page<{date(date),maxCpu/Memory/FileSystemUtilization,maxVmCount}>` | 일 단위 행 |
| Memory·Network 모니터링(008) | E4 `memory/metrics/trend`(5종) · E5 `network/metrics/trend`(9종) | `metric from? to? step=300s`, 미지정 시 오늘 00시~현재 | 값 원시 단위 |
| FS/GPU 모니터링(009) | E8 `file-system/metrics/trend`(6종) · E11 `file-system/mount/metrics/trend?mountPath*` · E15 `gpu/metrics/trend`(6종, GPU별 시리즈) · E19 `gpu/devices/{gpuId}/metrics/trend` | `metric from to step` | "지표 세트 변경 가능" 명시(DIFF-033) |
| 상태 도넛(010) | B `root/summary`·`role/{roleName}/summary` | `running/pending/stop/errorCount`(노드+VM 합산) | 분리 없음(DIFF-038) |
| 트리 표식(011) | A1 `tree` | `monitoringStatus∈NOT_CONFIGURED|COLLECTING|UNAVAILABLE|NO_DATA` | 실서버 응답에서 필드 누락 관찰 |
| 그룹 루트(012) | B `role/{roleName}/areas` | kind 필터 없음(B-2) | 전체 kind 표시 |
| 수집 서비스 변경(013) | F `GET services/discovered` · `POST services/validate` · `POST services` · `PUT services/{serviceId}` · `DELETE services/{serviceId}` | body `CollectServiceRequest{serviceName,description,logCollection{enabled,syslogEnabled,logPaths[]},traceCollection{enabled,ports[]}}`; validate → `{valid,issues[{field,message}]}`; discovered → `[{serviceName,description,pid,port,capabilities[]}]`; 응답 `CollectServiceResponse{…,logStatus∈RECENT_LOGS|NO_RECENT_LOGS|UNKNOWN|UNCONFIGURED,logCollection,traceCollection}` | 검증 시 실서버 호출 금지 |
