# Data Model: 자원 탐색기 UI

**Date**: 2026-09-01 | **Plan**: [plan.md](./plan.md)

전부 **화면 표시용 ViewModel**이다 — 실제 API 계약이 아니며 서버 스키마를 암시하지 않는다(FR-030). 파일 위치: `src/features/resource-explorer/types/explorer.ts`, fixture: `model/fixtures.ts`.

## 판별 유니언

```ts
type ExplorerNodeKind =
  | 'role'            // 역할 (관리자, 역할 A) → RoleOverview (US8)
  | 'resource-group'  // 노드/가상머신 그룹 → NodeGroupOverview·알람 (US2·6·7) / 가상머신은 빈 상태(FR-029)
  | 'resource'        // node 01, vm 01 → NodeOverview (US3) / vm은 빈 상태
  | 'metric-category' // CPU·File system·Memory·Network·GPU → 카테고리 개요 (US4) / Memory·Network는 빈 상태
  | 'metric-item'     // /data, GPU 01 → 항목 개요 (US4)

type NodeStatus = 'running' | 'stop' | 'error'
type AlarmLevel = 'critical' | 'warning' | 'info'        // 심각·주의·정보
type HealthLevel = 'normal' | 'partial' | 'critical'      // 정상·일부 이상·이상
type TopMetricKey = 'cpu' | 'memory' | 'fileSystem'       // Top5 지표 탭
```

## 트리 (US1)

**ExplorerTreeItem** — Tree(parentId 평면 배열) 입력. 트리·우측 화면 전환의 근원.

| 필드 | 타입 | 비고 |
|---|---|---|
| id | string | 고유 |
| label | string | 표시 이름. resource-group은 "노드 (배포영역: Openstack-GPU)" 형식으로 조립 |
| parentId | string \| null | 루트(전체 자원)는 null |
| kind | ExplorerNodeKind | 아이콘·우측 화면 결정 |
| iconKey | string | assets 아이콘 매핑 키 (R-10) |
| defined | boolean | false면 선택 시 빈 상태(FR-029 — 가상머신 계열·Memory·Network·전체 자원) |

파생: `ContextPath` — 선택 노드의 조상 라벨 체인(우측 헤더 보조 경로, FR-008). fixture에서 계산.

## 노드 (US2·US3·US8 공유 — spec Clarifications: 단일 fixture 파생)

**NodeSummaryViewModel** — 트리 resource 노드·노드 목록 행·Top5·상태 카드 집계의 공통 근원.

| 필드 | 타입 | 비고 |
|---|---|---|
| id / name / alias | string / string / string \| null | alias 없으면 "-" 표시 |
| status | NodeStatus | 칩: running=important(초록)·stop=neutral·error=error |
| ip | string | |
| cpuPercent | number \| null | null=미수집 (Q4 — 지표별 수집 차등) |
| memory | { usedCount: number; totalCount: number; percent: number } \| null | 게이지 셀 "14 / 254 · 5%" |
| fileSystem | 동일 구조 \| null | 일부 노드만 null로 두어 Top5 미수집 재현 |

파생 규칙: 상태 카드 = status별 count, Top5 = 지표값 non-null 상위 5(부족분 "미수집" 행), 목록 = 전체.

**NodeDetailViewModel** (US3, node 01 등 defined 노드별)

| 필드 | 타입 |
|---|---|
| nodeId | string |
| lastUpdatedAt | string ("2026. 03. 10 12:43:10") |
| metrics | { cpuPercent; memoryPercent; memoryFreeGb; memoryTotalGb; fsPercent; fsFreeGb; fsTotalGb; networkRxGb; networkTxGb; gpuPercent; vramPercent } (전부 number) |
| summarySeries | MetricSeriesViewModel[6] — CPU/Memory/File System/Network Traffic/GPU/VRAM |
| info | { name; id; ip; uptimeDays; type; vmCount; cpuAllocation; memoryAllocation; storage } (표시 문자열) |

**MetricSeriesViewModel** — LineChart 입력 소재

| 필드 | 타입 | 비고 |
|---|---|---|
| name | string | 차트 제목 (CPU Used 등) |
| unit | '%' \| 'GB' | %면 valueDomain [0,100] |
| points | { time: string; value: number }[] | |

## 메트릭 카테고리·항목 (US4)

**CpuItemViewModel**: cpuId·socket·vendor·model·coreCount·threadCount·baseClock·collectStatus·lastCollectedAt (표시 문자열·숫자)

**FileSystemItemViewModel**: mountPath·fsType·totalGb·usedPercent·usedGb·freeGb·inodePercent (+id — /data 링크 → metric-item 트리 id)

**FileSystemDetailViewModel**: totalGb·usedPercent·usedGb·freeGb·growth24hGb(부호 포함 표시)·inodePercent + info { mountPath; fsType; collectStatus('정상' 칩); lastCollectedAt }

**GpuOverviewViewModel** (카테고리): totalCount·vramPercent·vramUsedGb·vramTotalGb·powerUsageW·powerPeakW·maxTemperatureC + health: GpuHealthSummaryViewModel + items: GpuItemViewModel[]

**GpuItemViewModel**: gpuId·model·utilCurrent/utilAvg·vramUtilCurrent/vramUtilAvg·vramUsedGb/vramTotalGb·temperatureC·powerW·recentAlarmCount

**GpuDetailViewModel** (GPU 01): utilizationPercent·vramPercent·vramUsedGb·vramTotalGb·powerW·temperatureC·fanSpeedPercent + health + info { model; uuid; pciBusId; cudaVersion; driverVersion; nvmlVersion; vbiosVersion; pState; collectStatus; lastCollectedAt }

**GpuHealthSummaryViewModel** (FR-019 3단계 fixture 재현)

| 필드 | 타입 | 비고 |
|---|---|---|
| level | HealthLevel | normal=초록 문구·partial=노랑 강조·critical=빨강 강조 |
| message | string | "1개 GPU에서 이상 징후가 감지되었습니다." 등 |
| cards | { label: string; value: string; alert: boolean }[4] | 수집 상태·ECC DBE Errors·PCIe Replay Counter·Clocks Event Reasons |

## 알람 (US6·US7 — 노드 참조, 컨텍스트 종속)

**AlarmHistoryViewModel**

| 필드 | 타입 | 비고 |
|---|---|---|
| id / occurredAt | string | |
| level | AlarmLevel | 칩 매핑 R-12b |
| nodeId / nodeName | string | 노드 fixture 참조 — 그룹 스코프 필터 근거 |
| criterion / observedValue | string | "CPU used > 80%" / "92 %" |
| policyName | string | 링크 시각만(FR-026) |
| transmissionCount | number | 링크 시각만 |
| acknowledged | boolean | true="확인 완료" false="미확인" 버튼 표시 — 클릭해도 불변(FR-023) |

**AlarmPolicyViewModel**: id·name·targets: PolicyTargetViewModel[]·criterion·level·creator·createdAt (대상 자원 수 = targets.length — 모달 데이터와 정합)

**PolicyTargetViewModel**: name·alias·resourceId (모달 3컬럼)

## 역할 (US8)

**RoleSummaryViewModel**: roleId·memberCount·zoneCount·nodeCount·vmCount·runningCount·pendingCount·stopCount·errorCount (노드 관련 수치는 노드 fixture 집계와 모순되지 않게 fixture 작성)

## 검색 컬럼 유니언 (R-04 사전 필터링)

```ts
type NodeSearchColumn = 'name' | 'ip' | null            // 노드 목록 (검색 컬럼 Select)
type AlarmHistorySearchColumn = 'nodeName' | 'policyName' | null
type AlarmPolicySearchColumn = 'name' | 'creator' | null
```

(컬럼 집합은 Figma 드롭다운 placeholder만 있고 옵션 미정의 — 표시 컬럼 중 텍스트 컬럼으로 구성, 구현 시 quickstart 대조에서 확정 기록)

## Phase 2 — DTO ↔ 화면 모델 (2026-09-15, 계획 단계 입력)

DTO는 서버 키 그대로(`features/resource-explorer/api/resourceExplorerApi.ts`), 화면 모델은 기존 ViewModel을 **API 필드 기준으로 재정의**한다(전 필드 `| null` 허용, 표시 문자열 fixture 필드 폐기).

| 화면 모델 | DTO | 주요 변경 |
|---|---|---|
| ExplorerTreeItem | `ResourceTreeNodeResponse` | `kind`→`type`(32종), `resourceId`·`roleName`·`mdcId`·`monitoringStatus` 보존, `deploymentZone`·`headerTitle`·`defined` 제거(defined는 type→화면 매핑표로 대체) |
| NodeSummaryViewModel | `NodeListItemResponse` / `NodeTopResponse` | `status` 4종, `ipAddresses: string[]`, `memory`·`fileSystem` → `number \| null`(%만), Top은 `value`·`fsFreeGb`·`fsTotalGb` |
| NodeDetailViewModel | `NodeSummaryResponse`+`NodeInfoResponse`+`NodeMetricTrendResponse[]` | metrics 전부 nullable, network는 B/s 원값, info에 `provider`·`platformType`, `summarySeries` = 6 metric × series[] |
| MetricSeriesViewModel | `Series{name, dataPoints[{timestamp, value}]}` + 상위 `metric·unit` | `points[{timestamp:number, value:number\|null}]`(정렬·결측 보존), `unit` 서버 문자열 |
| CpuItem/FileSystemItem/GpuItem | `CpuDeviceListItemResponse`/`FileSystemMountListItemResponse`/`GpuDeviceListItemResponse` | `baseClockGhz` number, `lastCollectedAt` ISO, `inodeUsagePercent`, `temperatureCelsius`·`powerWatts` |
| FileSystemDetail / GpuDetail | `…MountSummary`+`…MountInfo` / `GpuDeviceSummary`+`GpuDeviceInfo`+`GpuHealthSummary` | `growth24hGb` number(부호 표시는 format) |
| GpuHealthSummaryViewModel | `GpuHealthSummaryResponse` | `level`=anomalyLevel(3종), `message`=anomalyMessage, cards 4 = `HealthCard{level,count}` → 009 `HealthCardViewModel`(status `stopped` 미사용) |
| RoleSummaryViewModel | `RoleSummaryResponse` | `zoneCount` → `mdcCount`·`namespaceCount` 분리 |
| RootSummaryViewModel(신규) | `RootSummaryResponse` | 카드 8 |
| RoleAreaItem(신규) | `RoleAreaListItemResponse` | 종류·이름·노드/VM 수·`StatusSummary` 스택바 |
| RoleListItem(신규) | `RoleListItemResponse` | 전체 자원 화면 역할 목록 |
| Alarm*ViewModel / PolicyTarget | — | **삭제**(010 모델 재사용) |

정규형: `ExplorerTarget{ type, params: { roleName?, mdcId?, nsId?, infraId?, nodeGroupId?, nodeId?, mountPath?, gpuId? } }` — 요청·query key 공통. 기간 `IntervalPreset`(6종)·`TrendRange{from,to,step}`.

### Phase 2 — 선택 문맥·기간·목록 정규형 (plan 2026-09-15)

```ts
type ExplorerSelection = /* contracts/api-query-contract.md §2 판별 유니언 (root·role·mdc·physicalHost·nodeCategory·fsMount·gpuDevice·vmScope·unsupported) */
type ExplorerTab = 'overview' | 'vms' | 'usage' | 'alarm' | 'logs' | 'monitoring'
type IntervalPreset = 'LAST_10M' | 'LAST_1H' | 'LAST_6H' | 'LAST_24H' | 'LAST_30D' | 'LAST_90D'
interface TrendRange { from: string; to: string; step: string }          // ISO Z, step 표(period.ts)
interface ListQuery { page: number /*1-based*/; size: number; sort: string | null; status?: NodeStatus | null; searchField?: 'NAME'|'ALIAS'|'IP' | null; keyword?: string | null }
type NodeStatus = 'running' | 'pending' | 'stop' | 'error'
interface StatusSummaryVM { total: number|null; running: number|null; error: number|null; pending: number|null; stop: number|null }  // 스택바
interface ServiceItemVM { serviceId: string; serviceName: string|null; status: string|null; logStatus: string|null; port: number|null; pid: number|null; description: string|null }
```

- 트리 평면화: `children` 재귀 → `ExplorerTreeItem{ id, parentId, name, type, resourceId, roleName, mdcId, monitoringStatus }[]`(id 중복 시 첫 항목 유지 + 개발 로그 없음·DIFF-003 주석). `/tree`는 서버가 고유 id를 부여하므로 병합 로직은 방어적이다.
- URL 상태: `node`(treeId)·`tab`(ExplorerTab). 지역 상태: 목록 필터 draft, Top5 interval, 요약 차트 interval, 모니터링 `TrendRange`·프리셋, 자동 갱신 토글.


## Phase 3 추가 엔티티 (2026-09-15, DTO → ViewModel)

| ViewModel | 원천 DTO | 요점 |
|---|---|---|
| `GroupStatusSummary`(재사용) + `NamespaceSummaryViewModel{infraCount,vmCount,tumblebugUnavailable}` | `NamespaceSummaryResponse` | 상태 4종 재사용 |
| `InfraSummaryViewModel{vmCount,nodeGroupCount,unclassifiedCount,tumblebugStatus}` | `InfraSummaryResponse` | 상태 원문 유지 |
| `InfraListItemViewModel{infraId,name,tumblebugStatus,vmCount,vmStatus}` · `NodeGroupListItemViewModel{nodeGroupId,name,unclassified,vmCount,vmStatus}` | `InfraListItemResponse` · `NodeGroupListItemResponse` | 스택바 입력 `vmStatus` |
| `VmListItemViewModel`(NodeSummaryViewModel 확장: `tumblebugStatus,provider`) | `VmListItemResponse` · `VmTopResponse` | Top5·목록 공용 |
| `VmInfoViewModel` 11항목 + `cspResourceId` | `VmInfoResponse`(19) | 사양은 `specName` + vCPU/GiB/GB 병기 |
| `NodeVmListItemViewModel{vmId,name,alias,status,ipAddresses,cpu,memory,disk}` | `NodeVmListItemResponse` | disk 라벨 유지(DIFF-035) |
| `DailyUsageViewModel{date,maxCpu,maxMemory,maxFs,maxVmCount}` | `NodeDailyUsageResponse` | null 유지 |
| `DiscoveredServiceViewModel` · `CollectServiceDraft{serviceName,description,log{enabled,syslogEnabled,paths[]},trace{enabled,ports[]}}` · `ValidationIssue{field,message}` | `DiscoveredServiceResponse` · `CollectServiceRequest` · `CollectServiceValidationResponse` | draft는 위저드 지역 상태 |
| `ExplorerTreeItem` + optional `nsId·infraId·nodeGroupId·monitoringStatus` | `ResourceTreeNodeResponse` | 필드 제공 전제(DIFF-031) |

## 2026-09-16 재검증 추가 모델 (미구현 — Phase 27)

```ts
// DIFF-040 · DESIGN-016 — root/role 노드·가상머신 상태 분포
interface ResourceStatusDistribution {
  resourceKind: string                 // 서버 원값(노드/가상머신 구분)
  totalCount: number
  statusCounts: { status: 'RUNNING' | 'ERROR' | 'PENDING' | 'STOP'; count: number }[]
}

// DIFF-039 · DESIGN-015 — VM CPU 카테고리 개요
// summary 는 노드 CPU 와 동일한 CpuSummary(usedPercent·ioWaitPercent·systemPercent·stealPercent) 재사용
interface VmCpuListItem {
  socket: number
  vendor: string | null                // node_cpu_info 미수집 시 null
  model: string | null
  coreCount: number
  threadCount: number
  collectStatus: string                // 원값 표시(A-3)
}
```

노드 CPU 목록과 달리 `baseClockGhz`·`lastCollectedAt`이 없으므로 해당 컬럼은 만들지 않는다.

## Phase 5 — 트리 `id` 파싱 결과 모델 (D-57~D-59)

```ts
/** 트리 id에서 파싱한 가상머신 계열 식별자. 파싱 실패는 null — 부분 값을 만들지 않는다. */
export interface VmTreeIdentity {
  roleName: string
  nsId: string
  /** INFRA 이하에서만 존재 */
  infraId: string | null
  /** NODE_GROUP·UNCLASSIFIED에서만 존재 */
  nodeGroupId: string | null
  /** VIRTUAL_MACHINE에서만 존재 */
  vmId: string | null
}

/** 식별자를 어디서 얻었는지 — 조회 파라미터에는 포함하지 않는다(진단·전환 판정용) */
export type IdentitySource = 'field' | 'parsed'
```

`ExplorerSelection`의 가상머신 계열 variant(`namespace`·`infra`·`nodeGroup`·`vm`·`vmCategory`)에 `identitySource: IdentitySource`를 추가한다.
`'field'` = 서버가 `nsId` 등을 내려준 경우(B-1 반영 후 기대값), `'parsed'` = 트리 `id`에서 파싱한 경우(현재).

**불변 조건**
- 파싱 결과의 각 필드는 비어 있지 않은 문자열이거나 `null`이다. 빈 문자열은 `null`로 정규화하지 않고 **파싱 전체를 실패시킨다**.
- 세그먼트 수가 접두사에 대해 기대치와 다르면 `null`을 반환한다 — 값에 `:`가 섞인 경우가 여기서 걸린다.
- 물리 노드 계열(`PHYSICAL_HOST`·마운트·GPU 장치)은 이 모델을 쓰지 않는다. 기존 `resourceId` 필드 경로 유지.

---

## Phase 6 모델 (2026-09-17 — Swagger 재조사 반영, 미구현)

### 1. 스코프 (DESIGN-020 · D-65)

```ts
/** 카테고리 조회 스코프 — 물리 노드와 VM의 유일한 차이. 화면 컴포넌트는 이 타입만 안다. */
export type CategoryScope =
  | { kind: 'node'; nodeId: string }
  | { kind: 'vm'; roleName: string; nsId: string; infraId: string; vmId: string }

/** RESOURCE-EXPLORER-API-UI-DIFF-047: 계약 파라미터명 vmId(구 nodeId). 값은 순수 id(api-contract §13) */
export interface VmScope extends InfraScope { vmId: string }
```

### 2. 기간 (DIFF-050 · D-64)

```ts
export type IntervalCode = 'LAST_10M' | 'LAST_1H' | 'LAST_6H' | 'LAST_24H' | 'LAST_30D' | 'LAST_90D'

export type TrendPeriod =
  | { mode: 'interval'; interval: IntervalCode }                 // 노드·VM 전 카테고리
  | { mode: 'range'; from: number; to: number; step: string }    // 노드 GPU(그룹·장치) 뿐
```

### 3. 신규 카테고리 DTO ↔ ViewModel (노드·VM 공유 — DIFF-055)

| DTO (응답) | 필드 | ViewModel 표기 규칙 |
|---|---|---|
| `DiskIoSummaryDto` | `deviceCount, readBytesPerSec, writeBytesPerSec, readIops, writeIops, readLatencyMs, writeLatencyMs, utilizationPercent` | B/s → 자동 단위(DIFF-013 재사용) · IOPS 정수 · 지연 소수1 `ms` · 사용률 `%`. `null`→`-` |
| `DiskIoDeviceListItemDto` | `device, readBytesPerSec, writeBytesPerSec, readIops, writeIops, readLatencyMs, writeLatencyMs, utilizationPercent` | 사용률만 `GaugeCell`. 지연 `null`(구간 I/O 없음)은 `-` — **0으로 쓰지 않는다** |
| `SwapSummaryDto` | `totalGb, usedGb, freeGb, usedPercent, swapInPerSec, swapOutPerSec` | GB 소수1 · `%` · `pages/s`. `totalGb===0 && usedPercent===null` → "스왑 미구성" 배지(DESIGN-022) |
| `SystemSummaryDto` | `uptimeSeconds, load1, load5, load15, coreCount, contextSwitchesPerSec, interruptsPerSec` | `uptimeSeconds`(**초**) → `formatUptime()` `N일 N시간`. 노드 정보의 `uptimeDays`와 **다른 필드**(포맷 공유 금지). load 단위 없음 |
| `SystemInfoDto` | `hostname, osName, osVersion, kernelRelease, architecture, bootTime, collectStatus, lastCollectedAt` | 정보 표 8행. `bootTime`·`lastCollectedAt` ISO→`YYYY-MM-DD HH:mm:ss`(DIFF-029). `collectStatus==='UNAVAILABLE'` → 배지 + 값 `-` |
| `ProcessSummaryDto` | `runningCount, blockedCount, processCount, threadCount, forksPerSec, processesByState: {state,count}[]` | `processesByState`는 **서버 코드 원값 칩**(R/S/D/Z/T…) — 한글 번역 금지(D-67). `processCount`·`threadCount` `null` → 콜렉터 미탑재 배지(D-68) |
| `ServiceStatusSummaryDto` | `totalCount, activeCount, inactiveCount, failedCount, activatingCount, deactivatingCount` | 전 필드 `null` → "systemd 수집 미탑재" 배지 + `-`(0 아님). `failedCount>0` → `Badge(error)` |
| `ServiceUnitListItemDto` | `name, type, state ∈ ACTIVE\|INACTIVE\|FAILED\|ACTIVATING\|DEACTIVATING` | 상태 `Badge` **원값**(systemd 표준 용어 — 번역 금지) |
| `FileSystem*` 4종 | (노드와 동일) | **노드 화면 그대로 재사용**(DESIGN-026) |

### 4. 그룹 루트 (DIFF-056·057)

```ts
export interface PhysicalRootSummaryDto {
  mdcCount?: number | null
  nodeCount?: number | null
  /** 호스트 위 **1세부 가상자원** 수 — Tumblebug VM이 아니다(D-72). 라벨 "가상자원" */
  vmCount?: number | null
  runningCount?: number | null; pendingCount?: number | null; stopCount?: number | null; errorCount?: number | null
}

export interface PhysicalRootMdcListItemDto {
  mdcId?: string | null; name?: string | null
  nodeCount?: number | null; nodeStatus?: ResourceStatusSummaryDto | null
  vmCount?: number | null;  vmStatus?: ResourceStatusSummaryDto | null
}

export interface VmRootSummaryDto {
  namespaceCount?: number | null; infraCount?: number | null
  /** **Tumblebug VM 수** — 물리 그룹의 vmCount와 모수가 다르다(D-72) */
  vmCount?: number | null
  runningCount?: number | null; pendingCount?: number | null; stopCount?: number | null; errorCount?: number | null
  /** RESOURCE-EXPLORER-API-UI-DIFF-058: 부분 최신성 경고 — 오류 아님(DESIGN-029) */
  tumblebugUnavailable?: boolean | null
}

export interface VmRootNamespaceListItemDto {
  nsId?: string | null; name?: string | null
  infraCount?: number | null; vmCount?: number | null
  vmStatus?: ResourceStatusSummaryDto | null
  tumblebugUnavailable?: boolean | null
}

/** 스택바 4버킷 + 총계 — 자원 없으면 0/0/0/0 */
export interface ResourceStatusSummaryDto {
  total?: number | null; running?: number | null; error?: number | null; pending?: number | null; stop?: number | null
}
```

`node-status`·`vm-status`는 기존 `ResourceStatusDistributionDto{resourceKind,totalCount,statusCounts[]}`를 재사용한다(DESIGN-016에서 이미 정의).

### 5. 트리 DTO 확장 (DIFF-048)

```ts
export interface ExplorerTreeItem {
  // … 기존 필드 …
  /** 2026-09-17 신설 — B-1 충족. **값 형식 미확인(A-12)** → parseTreeId fallback 유지(DESIGN-030) */
  nsId: string | null
  infraId: string | null
  nodeGroupId: string | null
  vmId: string | null
}
```

`nsId`·`infraId`·`nodeGroupId`는 기존에도 optional로 선언돼 있었다(DIFF-031 "필드 제공 전제") → **`vmId`만 신규 추가**된다.

### 6. 선택 유니언 확장

`NodeCategory` +5(`diskIo·process·serviceStatus·swap·system`), `VmCategoryKind` +6(`diskIo·fileSystem·process·serviceStatus·swap·system`),
신규 kind `vmFsMount`. 상세는 api-query-contract §11-2.

**`unsupported('no-api')`로 남는 것**(DIFF-054): 트리 `DISK` 단독 · `HARDWARE`·`HW_TEMPERATURE`·`HW_FAN`·`HW_POWER`·`HW_VOLTAGE`·`HW_HEALTH`·`HW_EVENTS`.
**`vmGpu`(구현 전 501)로 남는 것**(DIFF-053): VM 하위 `GPU_GROUP`·`GPU_DEVICE`.
