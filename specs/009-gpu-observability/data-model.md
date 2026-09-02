# Data Model: 자원 탐색기 확장 — GPU 관측·진단

**Date**: 2026-09-02 | **Plan**: [plan.md](./plan.md)

전부 화면 표시용 ViewModel — 실제 API 계약이 아니다(FR-019). 008 `types/explorer.ts`에 추가한다. 자원별 타입은 합치지 않고, 동형인 곳만 별칭·구조 호환으로 재사용하며, 상태·변형은 판별 유니언으로 표현한다(plan R-02, 사용자 지시 11·12).

## 가상머신 계열 (US1~US3)

```ts
/** 노드 요약과 완전 동형(이름·별칭·상태·IP·지표 3종) — 목록·Top5 컴포넌트 재사용을 위한 동형 별칭 */
type VmSummaryViewModel = NodeSummaryViewModel
```

**VmDetailViewModel** (Figma 10:46612)

| 필드 | 타입 | 비고 |
|---|---|---|
| vmId | string | 트리 resource(vm) id 일치 |
| lastUpdatedAt | string | 고정 fixture 값 |
| metrics | { cpuPercent; memoryPercent; memoryFreeGb; memoryTotalGb; fsPercent; fsFreeGb; fsTotalGb; networkRxGb; networkTxGb; gpuPercent } | VRAM 카드 없음(노드와 차이) |
| summarySeries | MetricSeriesViewModel[6] | CPU·Memory·File System·Network Traffic·GPU·VRAM |
| info | { id; deploymentZone; ip; network; image; systemStatus(칩 라벨 — "미수집" 등); vmSystemName(링크 시각); project; specification; nodeName; catalog } | 11필드, "-" 허용은 표시 문자열로 |

**VmGpuGroupViewModel** (Figma 10:46787)

| 필드 | 타입 |
|---|---|
| totalCount / maxUtilPercent / avgUtilPercent / avgMemUtil / maxMemUtil / recentAlarmCount | number |
| items | GpuInstanceItemViewModel[] |

**GpuInstanceItemViewModel** (목록 행)

| 필드 | 타입 | 비고 |
|---|---|---|
| id | string | 트리 metric-item(vm GPU) id 일치 |
| instanceName | string | "GPU-01" |
| gpuType | 'PassThrough' \| 'MIG' | 판별 리터럴 — 목록 "타입" 컬럼·트리 칩 원천(칩은 R-08로 미표시) |
| utilCurrent / utilAvg / memUtilCurrent / memUtilAvg | number | "75% / 50%" 표시 |
| vramUsedGb / vramAllocGb | number | "54.4 / 80GB" |
| collectStatus | GpuCollectHealth | 칩 표시 |
| recentAlarmCount | number | |

**GpuInstanceDetailViewModel** (Figma 10:46948)

| 필드 | 타입 |
|---|---|
| id / utilizationPercent / memUtilPercent / ramUsedGb / ramTotalGb / powerW / temperatureC / fanSpeedPercent | string·number |
| allocation | { instanceName; vmName(링크 시각); gpuType: 'PassThrough' \| 'MIG'; mappedPhysicalGpu; vramAllocGb; vramUsedText("68.2 GB (85%)"); licenseStatus(칩 "활성화") } |
| info | { model; uuid; cudaVersion; driverVersion; collectStatus; lastCollectedAt } |

## 상태 요약 카드 (US4·US5·US7 — FR-009·010)

```ts
type HealthCardKind = 'collect' | 'ecc' | 'pcie' | 'clocks'
type HealthCardStatus = 'normal' | 'count' | 'warning' | 'critical' | 'stopped'  // 판별 유니언 (10:83962)

interface HealthCardViewModel {
  kind: HealthCardKind        // 클릭 → 패널 매핑(ecc → XID 패널, Clarifications Q1)
  label: string               // "수집 상태" 등
  status: HealthCardStatus    // normal=초록 체크 "정상" / count=중립 값 / warning=노랑 배경 / critical=빨강 / stopped=회색 ⊘ "중지"
  value: string               // "정상"·"1개"·"이상"·"중지"
}
```

008 `GpuHealthSummaryViewModel.cards`(label·value·alert)를 `HealthCardViewModel[]`로 교체한다(alert boolean → status 유니언 — 기존 fixture 2건 이관).

## 사이드패널 (US4~US6)

```ts
/** 페이지 보유 열림 상태 — 트리 선택 변경 시 null로 (spec Assumptions) */
type OpenPanel =
  | { kind: 'collect' | 'pcie' | 'clocks' | 'xid'; scope: PanelScope }
  | null
type PanelScope = { type: 'category' } | { type: 'instance'; gpuId: string }  // 인스턴스=해당 GPU 필터(Clarifications)
```

**수집 상태 (FR-013·014)**

```ts
type GpuCollectHealth = 'healthy' | 'failed' | 'no-data'

interface CollectOverviewViewModel {          // 카테고리 변형 상단 표 (10:81578)
  targetGpuCount: number; healthyGpuCount: number; failedGpuCount: number
  lastCollectedAt: string; intervalText: string   // "5초 전"·"10초" 고정 문자열
}
interface GpuCollectStatusViewModel {         // GPU별 카드 + 단일 변형 본문 (10:81986)
  gpuId: string; gpuName: string; model: string
  health: GpuCollectHealth                    // Healthy/Failed/NO DATA 점 3색
  statusChipLabel: string                     // 단일 변형 "성공,완료" 칩
  lastCollectedText: string                   // "3초 전"·"-"
  collectedCount: number | null; totalCount: number | null   // "4 / 7"·"11 / 12"·null="-"
  metrics: { name: string; collected: boolean }[]             // 단일 변형 체크리스트 ✅/❌
}
```

**PCIe Replay Counter (FR-015)**

```ts
interface PcieReplayViewModel {
  perGpu: { gpuId: string; gpuLabel: string; cumulative: number; lastHourDelta: string; lastDayDelta: string }[]  // "+12"·"+0" 표시 문자열
  trendSeries: { gpuLabel: string; points: { time: string; value: number }[] }[]   // LineChart 다중 시리즈, 단위 회/h
}
```

**Clocks Event Reasons (FR-016)**

```ts
interface ClocksEventViewModel {
  eventNames: string[]        // DISPLAY_CLK … GPU_IDLE 9종 (Figma 순서 고정)
  perGpu: { gpuId: string; gpuLabel: string; activeEvents: string[] }[]   // 매트릭스 체크
  guides: { gpuId: string; gpuLabel: string; model: string; reasons: string[]; guideText: string }[]  // 상세 안내 카드
}
```

**XID Errors (FR-017 — 해석 2변형 판별 유니언)**

```ts
type XidInterpretation =
  | { kind: 'candidates'; noticeText: string;                       // "해석 후보 N개 — …"
      candidates: { title: string; subtitle: string; causeTags: string[] }[] }
  | { kind: 'single'; reason: string; immediateAction: string; investigation: string; precisionGuide: string }

interface XidErrorEntryViewModel {
  id: string; xidCode: string;               // "XID 4"
  gpuId: string; gpuLabel: string
  occurredText: string                       // "3시간 전"
  recurrence24hText: string                  // "3회"
  workloadUtilPercent: number; workloadVramPercent: number
  interpretation: XidInterpretation
}
interface XidSummaryViewModel { totalCount: number; lastOccurredText: string; entries: XidErrorEntryViewModel[] }
```

## fixture 정합 규칙 (FR-020)

- 트리 vm 계열 id(`vm-01`·`vm-gpu-01`·`vm-gpu-02` 등)와 VmDetail·GpuInstanceItem·GpuInstanceDetail id 일치.
- vm 그룹 화면의 집계 카드·Top 5·목록은 같은 VmSummary 집합에서 파생(008 노드 원칙 동일). vm 알람 탭은 vm을 참조하는 AlarmHistory fixture 추가(기존 nodeId 필드는 대상 자원 id로 재사용 — vm id 참조 허용, 이름 그대로).
- 패널 fixture의 gpuId는 노드 GPU 계열(gpu-01·gpu-02)을 참조 — 인스턴스 스코프 필터가 성립.
- R-09 배치표에 따라 카드 5종·수집 3종·XID 2변형이 각각 최소 1곳에서 렌더된다.
