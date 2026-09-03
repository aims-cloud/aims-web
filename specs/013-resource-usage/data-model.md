# Data Model: 리소스 사용률 UI

모든 타입은 `src/features/resource-usage/types/resourceUsage.ts`. API 미연동 — 화면 ViewModel + fixture 전용.

## Union·기본 타입

```text
ResourceUsageKind = 'node' | 'virtual-server' | 'pod'   // URL ?tab= 값과 동일(Clarifications)

UsageMetric = { used: number; total: number }           // percentage는 파생(R-4) — 저장 금지
// 값 없음은 필드 자체를 null로 표현 (UsageMetric | null)
```

- `metricPercent(metric)`: `total > 0 ? Math.round(used/total*100) : 0` — total 0 안전(FR-007).
- `metricSortValue(metric | null)`: null → -1(정렬 최하위), 그 외 percent.

## ResourceUsageItem (상단 목록 행)

| 필드 | 타입 | 비고 |
|------|------|------|
| id | string | 행 고유 ID(getRowId) |
| kind | ResourceUsageKind | 탭 구분 |
| resourceType | string | 리소스 종류 라벨(VMWARE/OPENSTACK 등 — fixture 값, 필터 옵션 파생) |
| displayName | string | 호스트명/가상서버명/파드명(탭별 헤더 라벨만 다름) |
| deploymentZone | string | 배포영역(노드·파드 필터) |
| tags | string[] | 태그(가상서버 필터) |
| observedDate | string | 관측일 `YYYY-MM-DD`(날짜 필터 일치 기준 — R-5) |
| cpuMax/cpuAvg/cpuMin | UsageMetric | 전 탭 |
| memMax/memAvg/memMin | UsageMetric | 전 탭 |
| diskMax/diskAvg/diskMin | UsageMetric \| null | **파드 null** — 파드 컬럼 정의에서 미노출(FR-006) |
| gpuMax | UsageMetric \| null | 파드 null·GPU 없는 노드/VM도 null 가능(셀 "-") |

## PeriodUsageItem (하단 기간별 행)

| 필드 | 타입 | 비고 |
|------|------|------|
| id | string | |
| resourceId | string | ResourceUsageItem.id 참조 |
| targetName | string | 대상 이름(선택 리소스의 displayName과 일치) |
| period | string | 기간 표기(표본 `2025-07-01` — 일 단위) |
| cpuMax/cpuAvg/cpuMin, memMax/memAvg/memMin | UsageMetric | |
| diskMax/diskAvg/diskMin, gpuMax | UsageMetric \| null | 파드 리소스면 null — 하단 컬럼도 kind별 factory 사용(FR-009) |

## 필터 상태 (model/resourceUsageFilters.ts)

```text
ResourceUsageFilter = {
  resource: string        // '전체'('all') 기본 — 노드·가상서버 탭
  zone: string            // 노드·가상서버·파드
  tag: string             // 가상서버
  dateSetting: string     // 전 탭 — 옵션 fixture 상수(현재 '전체' 1개, R-5)
  date: string | null     // 단일 YYYY-MM-DD — observedDate 일치
  keyword: string         // displayName 부분 일치(대소문자 무시)
}
```

- `matchesUsageFilter(item, filter)`: AND 결합, 'all'/null/'' 통과.
- 옵션 파생: `resourceOptionsFor(kind)`, `zoneOptionsFor(kind)`, `tagOptions()` — fixture 유니크 + '전체'.
- 탭별 노출 필터: node = resource·zone·dateSetting·date·keyword / virtual-server = resource·zone·tag·dateSetting·date·keyword(**Figma 기준 — R-1e 충돌 기록**) / pod = zone·dateSetting·date·keyword.

## Column factory (model/resourceUsageColumns.ts)

- `usageListColumns(kind): ColDef<ResourceUsageItem>[]` — 공통: 리소스 종류(ResourceTypeCell)·이름(라벨 kind별: 호스트명/가상서버명/파드명), 지표 컬럼은 kind별 집합(파드는 CPU/Memory만). 사용률 컬럼: `accessorFn = metricSortValue`, `cell = UsageMetricCell`.
- `periodUsageColumns(kind): ColDef<PeriodUsageItem>[]` — 이름 라벨 + '기간' + 동일 지표 집합.
- 헤더 라벨: `CPU(최대)`/`CPU(평균)`/`CPU(최소)`/`Memory(최대)`…/`Disk(…)`/`GPU 사용률 (최대)` (Figma 표기 그대로).

## Repository (contracts C-1)

```text
ResourceUsageRepository {
  listUsages(kind: ResourceUsageKind): ResourceUsageItem[]
  listPeriodUsages(resourceId: string): PeriodUsageItem[]
}
```

- 구현 `fixtureResourceUsageRepository` — 동기·읽기 전용. 페이지 단일 주입 지점 상수.

## Fixtures

- `mocks/resourceUsages.ts`: kind별 12~15건 — resourceType(VMWARE/OPENSTACK 혼합), 값 다양(정렬 검증 가능: 9%<10% 케이스 포함), gpuMax null 행, total 0 행, 파드는 disk/gpu null. 결정적 생성 helper 허용(난수 금지).
- `mocks/periodUsages.ts`: 일부 리소스에만 기간 행 5~10개(기간별 빈 상태 검증용으로 기간 데이터 없는 리소스 포함), 표본 기간 `2025-07-01`~ 연속 일자.
- 전체 건수·페이지 수는 배열 길이 파생(326/58 하드코딩 금지).
