# Data Model: 랙실장도 UI (019-rack-layout)

**Date**: 2026-09-04 | **Updated**: 2026-09-17 (API 연동) | **Source**: spec.md Key Entities + research.md + [contracts/api-contract.md](./contracts/api-contract.md)

> **§1~§8 은 fixture 단계(2026-09-04) 모델이다.** API 연동 후 유효한 모델은 **§9 이후**이며, 충돌 시 §9 이후가 기준이다. §4(좌표계·치수)·§5(검증)는 변경 없이 유지된다.

## 1. RackDeviceColorKey · RackDevice

```ts
/** 색은 rackPresentation의 매핑 상수 1곳에서만 해석한다 — 데이터에 raw color 금지(Clarifications 18) */
export type RackDeviceColorKey = 'green' | 'blue' | 'purple'

export interface RackDevice {
  id: string
  /** innogrid, host_001, host_002 … — fixture 리터럴 */
  name: string
  /** 의미 전달용 분류(서버·스토리지·네트워크 등) — 색상 비의존(FR-013) */
  type: string
  /** 점유 시작 U — 1 = 랙 최하단(전 화면 단일 규칙, research R-3c) */
  startUnit: number
  /** 점유 U 수(≥1) — 장비 높이 계산 기준 */
  unitSize: number
  colorKey: RackDeviceColorKey
}
```

## 2. RackLayout

```ts
export interface RackLayout {
  id: string   // 고유(Clarifications 17)
  /** "[DCOJ]2F-Z1-01-01" — 위치 필드와 일관된 fixture 리터럴(파싱·생성 로직 없음) */
  name: string
  classification: string   // 분류(독립 필터)
  place: string            // 장소 — 종속 계층 1
  floor: string            // 층 — 2
  zone: string             // 구역 — 3
  row: string              // 열 — 4
  position: string         // 위치 — 5
  totalUnits: number       // 기본 42
  devices: RackDevice[]    // fixture는 겹침·범위 초과 없이 구성(FR-012)
}
```

## 3. RackFilter (rackLayoutFilters.ts)

```ts
export interface RackFilter {
  classification: string | null
  place: string | null
  floor: string | null
  zone: string | null
  row: string | null
  position: string | null
}
export const LOCATION_FILTER_ORDER = ['place', 'floor', 'zone', 'row', 'position'] as const
```

규칙(FR-004/005, 단일 관리 — 사용자 지시):

- `applyLocationChange(filter, key, value)`: key 설정 + LOCATION_FILTER_ORDER에서 key **하위 필터 전부 null**(상위 변경 시 초기화). 분류는 독립(`{ ...filter, classification }`).
- `locationOptionsFor(racks, filter, key)`: key 상위 선택과 일치하는 랙들의 고유값 파생(정렬) — 옵션은 repository 데이터에서 파생. `classificationOptions(racks)`도 파생.
- `matchesRackFilter(rack, filter, keyword)`: 선택된 모든 조건 AND + 검색어(랙 이름 또는 devices[].name 소문자 부분 일치 — FR-006).

## 4. RackSegment (rackLayoutGeometry.ts — 렌더 전용 파생)

```ts
export type RackSegment =
  | { kind: 'device'; device: RackDevice }
  | { kind: 'empty'; unit: number }
```

- `buildRackSegments(totalUnits, devices)`: **상단(unit = totalUnits)부터 하단(1)** 순서의 세그먼트 목록. 장비는 점유 최상단 U 위치에서 한 번만 등장(점유 범위에 empty 미생성 — FR-011), 입력 devices는 sanitize 결과.
- 치수 상수: `RACK_WIDTH = 220`, `RACK_GAP = 32`, `UNIT_HEIGHT = 13`, `UNIT_GAP = 2`, `RAIL_WIDTH = 14`(Figma 220×701 근사 — 구현 시 시각 대조 조정). 장비 블록 높이 = `unitSize × UNIT_HEIGHT + (unitSize − 1) × UNIT_GAP`. 화면 폭에 따른 축소 없음(FR-008).

## 5. 검증 (rackLayoutValidation.ts — 순수 함수, FR-012)

- `sanitizeRackDevices(totalUnits, devices)`: 렌더 전 방어 —
  ① 범위: `startUnit ≥ 1 && startUnit + unitSize − 1 ≤ totalUnits` 위반 장비 제외.
  ② 겹침: startUnit 오름차순 순회하며 점유 U 교집합 발생 장비 제외(선행 장비 우선).
- fixture 자체는 위반 없이 구성한다 — sanitize는 방어 계층(SC-003: 빈 슬롯 + 장비 U 합 = totalUnits).

## 6. 색 매핑 (rackPresentation.ts — 단일 관리)

```ts
export const DEVICE_COLOR_CLASSES: Record<RackDeviceColorKey, string> = {
  green: 'bg-[#1dd1a2]',   // Figma 13:148416 추출값 — 기존 토큰·CHART_COLORS 대응 없음(R-3d)
  blue: 'bg-[#58bbf8]',
  purple: 'bg-[#d6a8ff]',
}
```

## 7. RackLayoutRepository (FR-021 — 읽기 전용)

```ts
export interface RackLayoutRepository {
  listRacks(): RackLayout[]
}
```

- 필터 옵션은 별도 메서드 없이 `listRacks()` 결과에서 파생한다(§3 — 사용자 지시 "필터 option은 repository 데이터에서 파생").
- 구현 `fixtureRackLayoutRepository`: 동기·읽기 전용, subscribe 없음(013/016/018 선례). 페이지 단일 주입 1줄.

## 8. Fixture 데이터 규칙

- 랙 **8개**(최소 7 충족 + 필터 검증 여유): 장소 2곳(DCOJ·DCOB), 층·구역·열·위치 조합으로 이름 구성(예: `[DCOJ]2F-Z1-01-01` ~ `[DCOJ]2F-Z2-02-01`, `[DCOB]1F-Z1-01-01` …). id는 이름과 1:1 고유.
- classification 2종(예: 서버랙·네트워크랙) — 독립 필터 검증.
- 장비: 랙마다 다른 결정적 배치(Figma처럼 대형 9U·중형 3~5U·1U 혼합, 색 3종 모두 등장, innogrid·host_00x 이름). 겹침·범위 초과 없음. 42U를 다 채우지 않음(빈 슬롯 표현).
- 검색 검증: 특정 랙에만 있는 장비명(예: host_008) 1개 포함 — 장비명 검색 시 해당 랙만 남는지 확인용.
- Math.random·현재 시각 사용 금지 — 전부 리터럴 또는 고정 파라미터.

---

# API 연동 모델 (2026-09-17)

## 9. API DTO (features/rack-layout/api/rackLayoutApi.ts)

Swagger 에 required 표기가 없고 layout 은 무형식이므로 DTO 필드는 **전부 optional** 로 정의하고 검증은 mapper 가 한다(024 선례).

```ts
export interface RackResponse {
  id?: number
  name?: string
  mdcId?: string          // 미사용 — RACK-LAYOUT-API-UI-DIFF-007
  totalUnits?: number
  powerCapacityKw?: number // 미렌더 — DIFF-012
  category?: string
  location?: string
  floorNo?: string
  zoneName?: string
  rowNo?: string
  positionNo?: string
  createdAt?: string       // 미렌더 — DIFF-012
}

/** DIFF-009: Swagger 는 Map<String,Object>. 실측 형태를 계약으로 채택한다. */
export interface RackLayoutUnitResponse {
  unit?: number
  occupied?: boolean
  unitId?: number          // occupied=false 면 없음 — 하드웨어 상세 경로 파라미터
  assetName?: string
  assetType?: string       // 자유 문자열(Asset.type enum 밖 값 실측) — DIFF-011
  bmcEndpointId?: string | null
}

export interface RackLayoutResponse {
  rackId?: number
  name?: string
  totalUnits?: number
  usedUnits?: number       // 미렌더 — DIFF-012
  freeUnits?: number       // 미렌더 — DIFF-012
  placement?: Record<string, string>  // 미사용 — DIFF-012 / 3D 근거 아님 DIFF-021
  units?: RackLayoutUnitResponse[]
}

export interface RedfishSystemResponse {
  endpointId?: string
  manufacturer?: string
  model?: string
  serialNumber?: string
  hostName?: string
  powerState?: string
  health?: string
  cpuModel?: string
  cpuCount?: number | null   // DIFF-016: 실측 coreCount=null
  coreCount?: number | null
  threadCount?: number | null
  memoryGiB?: number | null
}

export interface UnitHardwareResponse {
  live?: boolean
  collectedAt?: string
  hardware?: RedfishSystemResponse
}
```

fetch 함수(공통 `apiClient` 사용 — FR-022):

```ts
const BASE = '/api/v1/racks'
fetchRacks(signal?)                       // GET /api/v1/racks           (무필터 — DIFF-006)
fetchRackLayout(rackId: number, signal?)  // GET /api/v1/racks/{rackId}/layout
fetchUnitHardware(rackId: number, unitId: number, signal?) // .../units/{unitId}/hardware
```

## 10. 도메인 타입 (types/rackLayout.ts — 개정)

```ts
/** DIFF-011: 매핑 밖 assetType 은 gray */
export type RackDeviceColorKey = 'green' | 'blue' | 'purple' | 'gray'

export interface RackDevice {
  /** layout units[].unitId — 하드웨어 상세 키(자산 id 아님). DIFF-003 */
  unitId: number
  /** assetName */
  name: string
  /** assetType 원문 — 색상 비의존(FR-013) */
  type: string
  /** 병합 구간 최소 U (1 = 최하단) — DIFF-010 */
  startUnit: number
  /** 병합 구간 길이(기본 1) — DIFF-010 */
  unitSize: number
  colorKey: RackDeviceColorKey
  /** null 이면 BMC 미연동 — 상세는 200 + data 없음(DIFF-014) */
  bmcEndpointId: string | null
}

export interface RackSummary {
  id: number            // DIFF-003
  name: string          // 서버 값 그대로 — DIFF-002
  category: string      // 분류
  location: string      // 장소
  floorNo: string       // 층
  zoneName: string      // 구역
  rowNo: string         // 열
  positionNo: string    // 위치
  totalUnits: number    // 서버 값 — DIFF-004
}

export interface RackLayout {
  rack: RackSummary
  totalUnits: number    // layout 응답 기준(불일치 시 units[] 길이가 권위 — DIFF-004)
  devices: RackDevice[] // sanitize 완료
  /** sanitize 로 제외된 이상 슬롯 수 — 0 초과면 랙에 경고 표시(DIFF-023) */
  excludedUnitCount: number
}

export interface RackUnitHardware {
  live: boolean
  collectedAt: string | null
  hardware: {
    endpointId: string | null
    manufacturer: string | null
    model: string | null
    serialNumber: string | null
    hostName: string | null
    powerState: string | null
    health: string | null
    cpuModel: string | null
    cpuCount: number | null
    coreCount: number | null
    threadCount: number | null
    memoryGiB: number | null
  }
}
```

## 11. Mapper (api/rackLayoutMapper.ts)

`MappingError`(024 선례)를 두고 계약 위반을 오류로 노출한다 — 빈 데이터 위장 금지(FR-025).

1. **랙 목록**: `id`·`name`·`totalUnits` 누락 시 `MappingError`. 위치·분류 문자열은 누락 시 `''` 로 두고 옵션 파생에서 제외한다.
2. **layout**: `units` 가 배열이 아니면 `MappingError`. 각 원소의 `unit:number`·`occupied:boolean` 필수.
3. **좌표계(DIFF-024)**: `unit` 값을 그대로 U 번호로 쓰고 **U1 = 랙 최하단**(화면 상단 = totalUnits)으로 고정한다. API 에 방향·면(front/rear) 필드가 없으므로 방향을 데이터에서 추론하지 않는다.
4. **장비 병합(DIFF-010, 미확정 — 백엔드 확인)**: `occupied=true && unitId != null` 인 원소를 `unit` 오름차순으로 훑어 **연속 U + 동일 `unitId`** 를 한 구간으로 묶는다 → `startUnit = min(unit)`, `unitSize = 구간 길이`, `name = assetName ?? '-'`, `type = assetType ?? ''`.
5. **colorKey(DIFF-011)**: `rackPresentation.colorKeyForAssetType(assetType)` 단일 함수로 결정.
6. **검증**: 결과 devices 를 기존 `sanitizeRackDevices(totalUnits, devices)` 에 통과시키고, **제외된 개수를 `excludedUnitCount` 로 함께 반환**한다(FR-012 개정 — 대상이 API 응답, 경고 표시 DIFF-023). 조용히 버리지 않는다.
7. **하드웨어**: `data === undefined` 는 mapper 를 거치지 않고 "미연동" 상태로 전달한다(DIFF-014). 값 필드는 `?? null`.

## 12. 색 매핑 (rackPresentation.ts — 개정, 단일 관리)

```ts
const ASSET_TYPE_COLOR_KEYS: Record<string, RackDeviceColorKey> = {
  SERVER: 'green', GPU_SERVER: 'green',
  SWITCH: 'blue', SAN_SWITCH: 'blue', FIREWALL: 'blue',
  STORAGE: 'purple', NAS: 'purple',
}
// 매핑 밖(UPS·PDU·OTHER·미지 문자열·누락) → 'gray' (DIFF-011)
export const DEVICE_COLOR_CLASSES: Record<RackDeviceColorKey, string> = {
  green: 'bg-[#1dd1a2]', blue: 'bg-[#58bbf8]', purple: 'bg-[#d6a8ff]', gray: 'bg-gray-200',
}
```

## 13. 필터 (rackLayoutFilters.ts — 필드명 개정)

`RackFilter` 의 키를 API 필드명과 일치시킨다(DIFF-005): `category` / `location` / `floorNo` / `zoneName` / `rowNo` / `positionNo`.

```ts
export const LOCATION_FILTER_ORDER = ['location', 'floorNo', 'zoneName', 'rowNo', 'positionNo'] as const
```

- `applyLocationChange`·`locationOptionsFor`·`classificationOptions` 의 **로직은 그대로**, 입력이 `RackSummary[]` 로 바뀐다.
- `matchesRackFilter(rack, filter, keyword, deviceNames)`: 장비명은 더 이상 랙 객체에 없으므로 **조회된 layout 의 장비명 목록**을 인자로 받는다(DIFF-008). layout 미로딩 랙은 빈 배열 → 이름만으로 판정하고, **미로딩 랙이 하나라도 있으면 페이지가 "검색 결과 미확정" 안내를 표시한다**(Clarification 2026-09-17).

## 14. 쿼리 (api/rackLayoutQueries.ts · hooks/useRackLayoutQueries.ts)

- 키·재시도·오류 분류·오류 문구: contracts/api-contract.md §5.
- `useRacksQuery()` → 무필터 목록.
- `useRackLayoutsQueries(rackIds, { visibleRackIds, loadAll })` → `useQueries` + **입장 큐**(DIFF-025): `loadAll=false` 면 `visibleRackIds` + 좌우 여유 2개, `loadAll=true`(장비명 검색 중)면 전체를 대상으로 하되 **동시 `enabled` 최대 4건**. settle 시 다음 입장. 반환: `layoutByRackId`, `pendingRackIds`, `errorByRackId`, `retry(rackId)`, `allLoaded`.
- `useVisibleRackIds()` → `IntersectionObserver` 로 뷰포트에 걸친 랙 id 집합(브라우저 API, 라이브러리 아님).
- `useUnitHardwareQuery(rackId, unitId)` → Modal 열릴 때만 `enabled`.
- 화면 상태 파생: `loading | error | empty-server | empty-filter | ready` (FR-007 개정, DIFF-022).
- 하드웨어 상세 상태 파생: `live | snapshot | not-connected | error`(plan H).
- 경합: 필터·검색이 클라이언트 파생이라 요청 경합이 없다. layout 은 `rackId` 별 독립 key. 서버 필터로 전환하면 필터 값을 key 에 포함해야 한다(plan F-3).

## 15. 제거 대상

- `repository/rackLayoutRepository.ts`, `repository/fixtureRackLayoutRepository.ts` (FR-021 폐기)
- `RackLayoutPage` 의 저장소 주입 1줄과 관련 주석
