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
