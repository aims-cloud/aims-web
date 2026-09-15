# Data Model: GPU 대시보드

**Date**: 2026-08-31 | **Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

이 문서는 **mock 데이터 모델과 페이지 ViewModel만** 정의한다. API 계약(endpoint, request/response DTO)은
의도적으로 정의하지 않는다 — 백엔드 명세가 제공될 때 adapter 계층에서 매핑한다(spec FR-014).

배치: 타입은 `src/features/gpu-dashboard/types/`, fixture와 provider는 `src/features/gpu-dashboard/model/`.

## 1. 공통 기본 타입

```ts
/** GPU 할당 단위 유형. Badge·필터·분포 계열에 공통 사용 (spec Key Entities) */
type GpuAllocationType = 'PassThrough' | 'MIG' | 'vGPU'

/** 필터 드롭다운 선택지 (fixture가 공급) */
interface FilterOption {
  value: string
  label: string
}
```

## 2. 조회 조건 (DashboardFilter) — URL Search Params와 1:1

```ts
/** 미선택(undefined/빈 배열) = 전체 범위 (spec FR-016, Clarifications 2026-08-31) */
interface GpuDashboardFilter {
  role?: string            // 역할 (단일)
  deployZone?: string      // 배포영역 (단일)
  vmIds: string[]          // 가상머신 (다중)
  gpuTypes: GpuAllocationType[]  // 유형 (다중)
  period?: string          // 기간 (단일, fixture가 정의한 프리셋 value)
}

/** 드롭다운 5종의 선택지 묶음 (mock 계층이 공급) */
interface GpuDashboardFilterOptions {
  roles: FilterOption[]
  deployZones: FilterOption[]
  vms: FilterOption[]
  gpuTypes: FilterOption[]   // value는 GpuAllocationType
  periods: FilterOption[]
}
```

## 3. 임계값 (ThresholdSettings) — 페이지 로컬 상태

```ts
/** 초기값은 Figma 규칙 문구 기준: 활성 >10%, 유휴 <10%(1:22995 확인), 고활용 >60%&>60% */
interface ThresholdSettings {
  active: { gpuUtil: number }
  idle: { gpuUtil: number }
  highUsage: { gpuUtil: number; vramUtil: number }
}
```

상태 전이: 팝업 열기 → 슬라이더 조정(draft, 로컬) → `적용` 시 ThresholdSettings에 커밋되어
요약 지표 재집계 → `취소`/닫기 시 draft 폐기 (spec FR-008). 세션 한정, 저장 없음.

## 4. 요약 지표 (SummaryMetrics)

```ts
interface GpuSummaryMetrics {
  activeGpuCount: number        // 활성 GPU 수 (GPU Util > thresholds.active.gpuUtil)
  idleGpuCount: number          // 유휴 GPU 수 (GPU Util < thresholds.idle.gpuUtil)
  highUsageGpuCount: number     // 고활용 GPU 수 (양쪽 임계값 초과) ※ 명칭은 구현 시 Figma 텍스트 재확인
  vramUtilization: {
    percent: number             // 예: 38.5
    usedGb: number              // 예: 783.3
    totalGb: number             // 예: 1920
  }
  peakVram: {
    valueGb: number             // 예: 85
    vmName: string              // 예: 'VM 01'
  }
}
```

파생 규칙: 앞 3개 값은 fixture 원시 데이터와 ThresholdSettings로부터 provider가 **계산**한다
(임계값 적용 시 즉시 재집계 — spec US4/AS3). 카드의 보조 설명 문구(`GPU Util > 10%` 등)도
임계값에서 파생하므로 별도 필드로 저장하지 않는다.

## 5. 분포 차트 (Distribution)

```ts
/** VM 기준 분포 포인트 (카드 1, 단일 계열 'VM') */
interface VmDistributionPoint {
  vmId: string
  vmName: string
  gpuUtil: number    // X축 0~100
  vramUtil: number   // Y축 0~100
  gpuCount: number                             // 툴팁: "GPU: 4개"
  gpuCountByType: Partial<Record<GpuAllocationType, number>>  // 툴팁: "(PassThrough 3 / MIG 1)"
}

/** GPU 할당 단위 기준 분포 포인트 (카드 2, 계열 = 유형 3종) */
interface GpuDistributionPoint {
  gpuId: string
  gpuName: string
  type: GpuAllocationType   // 계열 키 (범례·색상)
  vmName: string            // 툴팁: "가상머신: vm01"
  gpuUtil: number
  vramUtil: number
}
```

빈 상태: 포인트 0개면 축·범례만 렌더 (spec Edge Cases).

## 6. Top5 (순위 리스트 + 시계열)

```ts
/** 6장의 카드를 식별하는 키 */
type TopRankKind =
  | 'vmGpuUtil'        // vm Top5 - GPU Utilization
  | 'vmVramUtil'       // vm Top5 - VRAM Utilization
  | 'gpuGpuUtil'       // GPU 할당 단위 Top5 - GPU Utilization
  | 'gpuVramUtil'      // GPU 할당 단위 Top5 - VRAM Utilization
  | 'gpuVramUsed'      // GPU 할당 단위 Top5 - VRAM Used
  | 'gpuPeakVram'      // GPU 할당 단위 Top5 - Peak VRAM

/** 순위 리스트 1행 (rank는 배열 순서로 표현) */
interface TopRankItem {
  id: string
  name: string                  // 'vm 01' | 'gpu 01'
  type?: GpuAllocationType      // GPU 할당 단위 카드에서만 존재 → Badge
  role: string                  // 메타 "역할: projectA"
  deployZone: string            // 메타 "배포영역: credentialA"
  vmName: string                // 메타 "가상머신: vm1"
  value: number                 // 92 | 94.2
  unit: '%' | 'GB'              // 카드 종류에 따라 고정
}

/** 차트 보기 데이터 — LineChart의 data/categoryKey/valueKeys 형태에 맞춤 */
interface TopRankSeriesPoint {
  time: string                        // categoryKey, 'HH:mm'
  [itemName: string]: string | number // valueKeys = items의 name (LineChartData 호환)
}

interface TopRankCardData {
  kind: TopRankKind
  title: string                 // 'vm Top5 - GPU Utilization'
  items: TopRankItem[]          // 0~5개. 5개 미만이면 UI가 "미수집" 행으로 패딩 (FR-013)
  series: TopRankSeriesPoint[]  // 차트 보기용 시계열
}
```

검증 규칙: `items.length <= 5`, `items`는 value 내림차순, `series`의 동적 키는
`items[].name`과 일치해야 한다(범례·툴팁 정합 — spec SC-003).

## 7. 페이지 ViewModel (mock 공급 계층의 반환 계약)

```ts
/** 페이지가 소비하는 유일한 데이터 형태. UI는 이 타입만 안다. */
interface GpuDashboardViewModel {
  summary: GpuSummaryMetrics
  vmDistribution: VmDistributionPoint[]
  gpuDistribution: GpuDistributionPoint[]
  topRanks: Record<TopRankKind, TopRankCardData>
}
```

## 8. mock 공급 계층 계약 (D-5)

```
fixtures.ts            원시 mock 데이터 (VM·GPU 단위 레코드, 시계열, 필터 선택지)
                       — UI·페이지에서 직접 import 금지
getGpuDashboardData.ts (filter: GpuDashboardFilter, thresholds: ThresholdSettings)
                       => GpuDashboardViewModel
                       순수 동기 함수. 필터로 원시 데이터를 거르고 임계값으로 요약 집계.
getFilterOptions.ts    () => GpuDashboardFilterOptions
hooks/useGpuDashboardData.ts
                       페이지의 유일한 진입점. filter·thresholds를 받아 ViewModel 반환
                       + refresh() 트리거. 이후 API 연동 시 이 훅 내부만 교체.
```

원시 fixture 내부 형태(예: `MockGpuUnit { id, name, type, vmId, role, deployZone, gpuUtil, vramUtil, vramUsedGb, vramTotalGb, peakVramGb, timeseries }`)는
provider 구현 세부이며 ViewModel 밖으로 노출하지 않는다.

## 9. 상태 배치 요약 (D-4)

| 상태 | 위치 | 근거 |
|---|---|---|
| 조회 조건 5종 | URL Search Params (`role,zone,vms,types,period`) | state-management rule: Filter는 URL 우선 |
| 임계값 3종 | 페이지 useState | 세션 한정(spec), 페이지 밖 공유 없음 |
| Top5 보기 모드 ×6 | 카드 컴포넌트 useState | 카드 지역 상태 |
| 자동 갱신 on/off | 페이지 useState | mock 단계 — 폴링 없음(spec Assumptions) |
| ViewModel | useGpuDashboardData 훅 내부 파생값 | 파생 상태 중복 저장 금지 |
```

---

# Phase 2 데이터 모델 초안 (2026-09-15, API 연동 — 계획 단계에서 확정)

계약: [contracts/api-contract.md](./contracts/api-contract.md) · 차이: [api-ui-differences.md](./api-ui-differences.md). Phase 1 §1~§9는 mock 기준 기록으로 보존한다.

## P2-1. DTO → ViewModel 매핑 (mapper 책임)

| DTO | ViewModel | 변환 |
|---|---|---|
| `GpuSummaryResponse.allocatedGpuCount` | `summary.allocatedGpuCount` | 그대로(카드1 "할당 GPU 수" — DIFF-007) |
| `idleGpuCount` / `highUtilizationGpuCount` | `summary.idleGpuCount` / `highUsageGpuCount` | 그대로 |
| `vramUtilization` | `summary.vramUtilization.percent` | 그대로(%) |
| `vramUsedMb` / `vramTotalMb` / `peakVramMb` | `usedGb` / `totalGb` / `peakVram.valueGb` | MB→GB(`/1024`, 소수 1자리 — DIFF-009). null → null |
| — | `summary.peakVram.vmName` | **삭제**(계약 없음 — DIFF-010) |
| `GpuDistributionResponse[]`(vms) | `VmDistributionPoint{ id, name, gpuUtil, vramUtil, gpuCount }` | `gpuCountByType` 삭제(DIFF-011) |
| `GpuDistributionResponse[]`(types) | `GpuTypeDistributionPoint{ id, name, gpuUtil, vramUtil, gpuCount }` | 기존 `GpuDistributionPoint{gpuId,gpuName,type,vmName}` 대체(DIFF-012) |
| `GpuRankingResponse[]` | `TopRankItem{ id, name, value: number \| null, unit(서버 문자열), role←projectName, deployZone←credentialName, vmId, vmName(옵션 조회, 실패 시 vmId), allocationType, gpuType }` | `unit` 고정 타입 → `string`. `value null` = 미수집(`-`/"미수집"), 0 = `0`. 5개 미만은 "-" 빈 행 패딩(DIFF-013~015·017·022) |
| `GpuTrendResponse[]` | `TopRankSeriesPoint{ time: 'HH:mm', [name]: value }` | timestamp(초)×1000 → 로컬 HH:mm. 계열 키 = trends `name`(DIFF-016) |
| `GpuFilterOptionsResponse` | `GpuDashboardFilterOptions{ roles, deployZones(라벨=ID), vms, gpuTypes, periods(클라이언트 프리셋) }` | `allocationTypes`는 보존만(Q-1) |
| `GpuThresholdResponse` | `ThresholdSettings{ idle.gpuUtil, highUsage.gpuUtil, highUsage.vramUtil }` | `active` **삭제**(DIFF-007·008) |
| `dataSource` | — | 미매핑(DIFF-020) |

## P2-2. 조회 조건 → 요청 파라미터

| 상태(URL) | 파라미터 | 규칙 |
|---|---|---|
| `role` | `role[]` | 단일 선택 → 원소 1개 |
| `zone` | `deploymentId[]` | 단일 → 원소 1개, 값은 ID |
| `vms` | `vmId[]` | 콤마 URL → 배열 |
| `types` | `gpuTypes[]` | Q-1 확정 전 서버 옵션 값 그대로 |
| `period` | `from`·`to` | 요청 시점 계산(ISO 8601). **기본값 "최근 1시간" 선택 시작**(Clarify 2026-09-15) — 항상 전송 |

미선택 필터는 파라미터를 생략한다(서버 전체 범위). 클라이언트 필터링 없음.

## P2-3. 조회 단위(query) 초안

| 쿼리 | endpoint | key 구성 | 활성 조건 |
|---|---|---|---|
| filterOptions | `/filter-options` | 고정 | 진입 시 |
| thresholds | `/thresholds` | 고정 | 진입 시 |
| dashboard | `/dashboards/gpu` | 필터 + from/to | 진입·필터 변경·새로고침 |
| rankingsExtra | `/rankings/gpus` ×2 | metric + 필터 | 진입·필터 변경·새로고침 |
| trends(card) | `/trends/{vms or gpus}` | kind + metric + 필터 + from/to | 카드가 차트 보기일 때만 |
| updateThresholds (mutation) | `PUT /thresholds` | — | 적용 클릭 |

자동 갱신은 토글 ON일 때 `refetchInterval: 60_000`(Clarify 2026-09-15, `refetchIntervalInBackground: false`). 세부 key factory·staleTime·오류 분류는 `/speckit-plan`에서 contracts/api-query-contract.md로 확정한다.

## P2-4. 화면 모델 확정 (계획 단계, `types/dashboard.ts`)

```ts
type PeriodPreset = '1h' | '6h' | '24h' | '7d'            // 기본 '1h' (Clarify 2026-09-15)

interface AppliedFilter { role: string | null; deploymentId: string | null; vmIds: readonly string[]; gpuTypes: readonly string[]; period: PeriodPreset }
interface AppliedRange  { from: string; to: string }       // ISO 8601 UTC, 새로고침 시점 1회 계산

interface GpuSummary {
  allocatedGpuCount: number | null      // 카드1 "할당 GPU 수" (DIFF-007)
  idleGpuCount: number | null
  highUsageGpuCount: number | null
  vramUtilizationPercent: number | null // 0~100
  vramUsedMb: number | null             // 표시 시 formatGb
  vramTotalMb: number | null
  peakVramMb: number | null             // 대상 VM 없음 (DIFF-010)
}
interface DistributionPoint { id: string; name: string | null; gpuUtil: number | null; vramUtil: number | null; gpuCount: number | null }
                                        // vmDistribution·typeDistribution 공통 (DIFF-011·012). util null → 포인트 제외
interface TopRankItem {
  id: string; name: string | null
  value: number | null                  // null = 미수집 (DIFF-022)
  unit: string | null                   // 서버 문자열 (DIFF-013)
  role: string | null; deployZone: string | null
  vmId: string | null; vmName: string | null   // vmName = filter-options vms 조회, 실패 시 null → vmId 표시 (DIFF-014)
  allocationType: string | null; gpuType: string | null
}
interface TrendSeries { id: string; name: string | null; points: { timestamp: number; value: number | null }[] }  // 정렬 후, 결측 보존
interface ThresholdSettings { idleGpuUtil: number | null; highGpuUtil: number | null; highVramUtil: number | null }  // active 없음
interface GpuDashboardFilterOptions { roles: FilterOption[]; deployZones: FilterOption[]; vms: FilterOption[]; gpuTypes: FilterOption[]; allocationTypes: string[]; periods: FilterOption[] }
```

- Phase 1 `GpuSummaryMetrics.activeGpuCount`·`peakVram.vmName`·`VmDistributionPoint.gpuCountByType`·`GpuDistributionPoint{gpuId,type,vmName}`·`TopRankItem.unit: '%'|'GB'`·`ThresholdSettings.active`·`TopRankSeriesPoint(LineChart 형태)`는 삭제·대체한다. LineChart 입력은 `TrendSeries[]`에서 컴포넌트가 만든다(가짜 값 없음, 결측은 undefined 유지).
- 상태 표시 판정은 `null`(미수집)·`[]`(조회 결과 없음)·`isError`(오류)로 하며 값 생성이 없다.
