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
