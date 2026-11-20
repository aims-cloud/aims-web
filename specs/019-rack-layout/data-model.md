# Data Model: 랙실장도 UI (019-rack-layout)

**Date**: 2026-09-04 | **Updated**: 2026-09-22 (3D 표현 모델 §16~§21) · 2026-09-17 (API 연동) | **Source**: spec.md Key Entities + research.md + [contracts/api-contract.md](./contracts/api-contract.md)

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


---

# 3D 표현 모델 (2026-09-22 — 명세 갱신, 미구현)

§9~§14 의 API·도메인 모델은 **변경 없이** 3D 의 입력이다. 아래는 3D 뷰가 추가로 갖는 **파생·표현 계층**이며, 데이터 사실과 표현용 기본값을 타입 수준에서 분리한다(FR-033·034).

## 16. Rack3dDefaults — 표현용 기본값 (model/rack3dDefaults.ts, 신설 예정)

```ts
/**
 * 표현용 기본값 — API 에 없는 물리 치수·배치 규칙. 데이터 사실이 아니다(FR-033).
 * 근거: EIA-310 19인치 랙 규격. 실제 랙이 다를 수 있음을 범례에 표기한다.
 */
export const RACK_3D_DEFAULTS = {
  unitHeightM: 0.04445,      // 1U = 44.45mm
  rackWidthM: 0.6,           // 외폭(600mm 캐비닛 기본)
  rackDepthM: 1.0,           // 깊이(1000mm 기본)
  railInnerWidthM: 0.4826,   // 19인치 = 482.6mm
  baseHeightM: 0.1,          // 하단 베이스/캐스터 여유
  topHeightM: 0.05,
  rackGapM: 0.15,            // 랙 간 간격(표현용)
  deviceDepthM: 0.7,         // 범용 장비 깊이(표현용)
} as const
```

- 값을 데이터에서 읽지 않는다. 백엔드가 치수 필드를 추가하면 이 상수 대신 데이터 값을 쓰도록 교체 지점을 한 곳(`rackToWorld`)으로 한정한다.

## 17. RackWorldPlacement — 랙 배치(파생)

```ts
/** 필터·검색 결과 목록 순서(index)에서 파생 — placement 문자열을 좌표로 해석하지 않는다(DIFF-021·027). */
export interface RackWorldPlacement {
  rackId: number
  index: number          // filteredRacks 순서
  position: [x: number, y: number, z: number]   // x = index × (rackWidthM + rackGapM), y = 0, z = 0
  rotationY: number      // 0 — 앞면이 카메라 초기 방향을 향함. 카메라는 360° 회전 허용(clarify Q3), 장비는 전부 앞면 실장(DIFF-024)
}
```

- `placeRacks(racks: RackSummary[]): RackWorldPlacement[]` 순수 함수. 열·통로·층은 만들지 않는다.

## 18. DeviceModelKey · Device3dPlacement — 장비 외형·위치(파생)

```ts
/** 유형별 범용 모델 키 — 실제 제조사·모델 외형이 아니다(FR-032·034). */
export type DeviceModelKey =
  | 'server-1u' | 'server-2u' | 'server-4u'
  | 'switch-1u'
  | 'storage-4u'
  | 'blank'          // 매핑 밖 유형·모델 로딩 실패 대체

export interface Device3dPlacement {
  unitId: number
  modelKey: DeviceModelKey
  /** 대체 모델을 썼는지 — 툴팁·범례 "대체 표현" 표기(US9-6) */
  isFallback: boolean
  /** 랙 로컬 좌표: y = baseHeightM + (startUnit − 1) × unitHeightM, 높이 = unitSize × unitHeightM */
  localY: number
  heightM: number
  device: RackDevice     // 원본 그대로(unitId·name·type·startUnit·unitSize·colorKey·bmcEndpointId)
}
```

- `modelKeyForDevice(device: RackDevice): { key: DeviceModelKey; isFallback: boolean }` — `rackPresentation` 에 두어 `colorKeyForAssetType` 과 같은 자리에서 관리한다. 규칙 초안: `assetType ∈ {SERVER, GPU_SERVER}` → `unitSize ≤ 1 ? server-1u : ≤ 2 ? server-2u : server-4u`; `{SWITCH, SAN_SWITCH, FIREWALL}` → `switch-1u`; `{STORAGE, NAS}` → `storage-4u`; 그 외 → `blank`(isFallback=true). 유형 집합은 §12 색 매핑과 동일하게 유지한다.
- `unitToLocalY(startUnit, defaults)`·`unitsToHeight(unitSize, defaults)` 는 `rackLayoutGeometry` 에 추가하는 순수 함수 — 2D `buildRackSegments` 와 같은 입력(FR-031).
- **형상 템플릿 vs 실제 높이(tasks T070 메모)**: `DeviceModelKey` 의 U 표기(`server-4u`·`storage-4u`)는 **형상 템플릿**일 뿐이며 렌더 높이는 항상 `unitsToHeight(device.unitSize)` 다. 템플릿과 데이터 높이가 다르면 템플릿을 스케일/크롭해 데이터 높이에 맞춘다 — 데이터가 준 `unitSize` 가 우선(FR-047). 예: 실측 `Storage` 는 1U 점유 → `storage-4u` 형상을 1U 로 그린다.

## 19. Rack3dScene — 3D 패널 입력(파생, 저장하지 않음)

```ts
export interface Rack3dScene {
  racks: Array<{
    placement: RackWorldPlacement
    layout: RackLayout | null           // null = 로딩·오류·대기(2D 와 같은 상태 표시, US9-9)
    devices: Device3dPlacement[]        // layout?.devices 파생
    excludedUnitCount: number           // 2D 경고와 동일(DIFF-023)
  }>
  legend: {
    genericModelNotice: true            // "장비 외형은 유형별 범용 모델" (FR-034)
    defaultsNotice: true                // "랙 규격은 EIA-310 기본값"
    attributions: string[]              // CC-BY 자산 저작자 표기(FR-041) — CC0 만 쓰면 빈 배열
  }
}
```

- `buildRack3dScene(filteredRacks, layoutByRackId)` 순수 함수. 페이지가 2D `RackViewport` 에 주는 것과 같은 입력에서 파생한다(FR-029).

## 20. 3D 상호작용 상태 (지역 state, 3D 패널)

| 상태 | 타입 | 규칙 |
|---|---|---|
| `hoveredUnitId` | `number \| null` | 장비 hover 하이라이트·툴팁. 저장 안 함 |
| `selectedUnit` | 기존 `SelectedRackUnit` | **2D 와 공유**(페이지 state) — 2D 슬롯 클릭 → `RackUnitHardwareModal`. **[Phase 3 개정 §22]** 3D 장비 클릭은 `selectedTarget` 을 바꾸고, Modal 은 패널 "하드웨어 상세" 가 `setSelectedUnit` 호출 |
| `cameraState` | 라이브러리 컨트롤 내부 | 탭 전환 시 유지(언마운트하지 않고 `display` 전환 또는 상태 보존 — plan 결정) |
| `renderSupport` | `'checking' \| 'ok' \| 'unsupported' \| 'error'` | WebGL2 검사·Canvas 오류 경계(SC-018) |
| `focusedRackId` | `number \| null` | 포커스 모드 대상 랙(clarify Q2). null = 전체 보기. 카메라 타깃·다른 랙 불투명도 파생 |
| `qualityTier` | `'high' \| 'standard'` | GPU 감지 초기값 + 수동 토글(clarify Q5). 그림자·픽셀 비율·LOD 거리 결정 |

## 21. 자산 매니페스트 (public/3d/manifest — 문서·검증용)

```ts
interface Asset3dManifestEntry {
  path: string          // /3d/models/server-1u.glb 등
  kind: 'model' | 'hdri' | 'texture' | 'decoder'
  source: string        // 출처 URL
  license: 'CC0' | 'CC-BY-4.0' | 'MIT' | 'Apache-2.0'
  attribution?: string  // CC-BY 필수
  bytes: number
}
```

- research R-12 표와 1:1. `SC-017`("표에 없는 자산 0개") 검증 기준. 실제 파일은 구현 단계에서 추가한다.


# 운영 정보 모델 (2026-11-19 — Phase 3, 구현 전)

3D 장면 모델(§16~21)과 **분리**된 계층이다. `types/rackOperations.ts`·`model/rackOperations*.ts` 에 두며 three/R3F 를 import 하지 않는다. 원천·Tier 는 `contracts/operational-data-contract.md`.

## 22. 선택 모델 — `SelectedTarget` (페이지 state, 2D/3D 공유 X — 3D 전용)

```ts
export type SelectedTarget =
  | { kind: 'none' }
  | { kind: 'rack'; rackId: number }
  | { kind: 'device'; rackId: number; unitId: number }
```

- `focusedRackId`(§20) 는 `selectedTarget.kind !== 'none' ? selectedTarget.rackId : null` 로 **파생**(독립 state 폐지). 카메라 포커스 동작(FR-035)은 그대로.
- 전이: 랙 클릭 → `rack`; 장비 클릭 → `device`(랙 포함); Esc/빈 공간/전체 보기 → 한 단계 위(`device→rack→none`); 필터 결과에서 대상 이탈 → `none` + 안내 1회(FR-052). 탭 전환·품질 전환·리사이즈는 불변.
- 기존 `selectedUnit`(Modal) 은 유지 — 3D 에서는 패널 "하드웨어 상세" 버튼이 `setSelectedUnit` 을 호출하고, 2D 슬롯 클릭 경로는 변경 없음(FR-052a·068).

## 23. 상태·신선도 enum

```ts
export type HealthLevel = 'normal' | 'warning' | 'critical' | 'unknown'
export type DataFreshness = 'fresh' | 'stale' | 'unavailable' | 'unknown'
//  fresh       live=true
//  stale       live=false (서버 스냅샷) — collectedAt 필수
//  unavailable 값 없음(미연동·실패·미제공)
//  unknown     값은 있으나 수집 시각을 서버가 주지 않음(scheduler 노드) — 권장 3값에 추가(R-24)
export type UnavailableReason =
  | 'bmc-not-linked' | 'fetch-failed' | 'contract-error' | 'not-linked' | 'not-provided'
export type SectionStatus = 'idle' | 'loading' | 'success' | 'error' | 'unavailable'
```

- `HEALTH_BY_REDFISH: Record<string, HealthLevel>` = `{ OK: 'normal', Warning: 'warning', Critical: 'critical' }` 단일 상수(`model/rackOperationsPresentation.ts`). 미등록 → `unknown` + `rawHealth` 병기. 정상 간주 금지(FR-055).
- 라벨·배지 색(설치 Badge 7색): `normal→'normal'(파랑)`, `warning→'warning'`, `critical→'error'`, `unknown→'neutral'`. 라벨 "정상/경고/장애/미수집". 텍스트 라벨 항상 병기(FR-065).

## 24. 장비 상태 판독 — `DeviceHealthReading`

```ts
export interface DeviceHealthReading {
  rackId: number; unitId: number
  health: HealthLevel
  rawHealth: string | null        // 서버 원문(unknown 시 표시)
  powerState: string | null       // 원문 그대로
  freshness: DataFreshness
  collectedAt: string | null      // ISO. stale 이면 필수, fresh 면 있으면 표시
  unavailableReason: UnavailableReason | null
}
```

- 파생 함수 `toDeviceHealthReading(device: RackDevice, result: UnitHardwareResult | 'error', errorKind?)` — 순수. `device.bmcEndpointId === null` 이면 **조회 없이** `unavailable/bmc-not-linked`.
- 경과 시간 `elapsedLabel(collectedAt, now: Date): string` 순수 함수("n분 전"/"n시간 전"/"n일 전"); `now` 는 훅에서 60s 틱으로 공급. 임계 판정 없음(clarify Q6).

## 25. 용량·구성 요약 — `RackCapacitySummary` · `RackCompositionSummary`

```ts
export interface RackCapacitySummary {
  totalUnits: number
  usedUnits: number                 // 슬롯 집계(권위)
  freeUnits: number
  occupancyPercent: number | null   // totalUnits 0 → null("—")
  serverUsedUnits: number | null    // layout usedUnits(대조용)
  serverFreeUnits: number | null
  capacityMismatch: boolean
  powerCapacityKw: number | null    // Rack.powerCapacityKw, 0 유지
  powerCapacityInvalid: boolean     // 음수·NaN
}
export interface RackCompositionSummary {
  deviceCount: number
  byType: Array<{ type: string; label: string; colorKey: RackDeviceColorKey; count: number }>  // type 없음 → '유형 미지정'
  excludedUnitCount: number
}
export interface HealthCounts { normal: number; warning: number; critical: number; unknown: number; pending: number }
```

- `summarizeRackCapacity(layout: RackLayout, raw: { usedUnits?: number; freeUnits?: number }, rack: RackSummary & { powerCapacityKw: number | null })` — mapper 에서 `usedUnits/freeUnits/powerCapacityKw` 를 `RackLayout` 에 **추가 보존**해야 한다(§27 참조).
- `aggregateCapacity(summaries[])` — 선택 없음 단계 합계. 점유율 = Σused / Σtotal. 전력 용량 합계는 `null` 포함 시 "일부 미제공" 플래그.
- `countHealth(readings[])` — `pending` 은 로딩 중 건수(집계 제외·별도 표기).

## 26. 센서·전력·알람 (Tier B — 연결 키 있을 때만 값 존재)

```ts
export interface SensorReading {
  key: 'temperature' | 'gpuTemperature' | 'powerWatts' | 'gpuPowerWatts' | 'powerCapacityWatts'
  label: string; value: number | null; unit: '°C' | 'W'
  status: HealthLevel                // 항상 'unknown'(서버 센서 상태 enum 없음 — FR-058) + rawStatus
  rawStatus: string | null           // thermalState 등 원문
  freshness: DataFreshness           // 'unknown'(수집 시각 없음) | 'unavailable'
  collectedAt: string | null         // 현재 원천은 항상 null
}
export interface ActiveAlarmItem {                       // features/alarm 뷰모델에서 파생
  id: string; level: AlarmLevel; occurredAtText: string
  policyName: string; criterion: string; observedValue: string
  status: 'OPEN' | 'ACKNOWLEDGED'; acknowledged: boolean
}
export interface ActiveAlarmSummary {
  items: ActiveAlarmItem[]; totalActive: number           // 서버 totalElements 기반(100건 초과 표기)
  byLevel: Record<AlarmLevel, number>
  excludedUnknownStatus: number                           // status 누락 행 수(활성 아님, 별도 표기)
}
```

- `isActiveAlarm(dto): boolean` = `status∈{OPEN,ACKNOWLEDGED} && inhibited!==true` — rack-layout `model/` 순수 함수(clarify Q4). 알람 feature 의 `mapHistoryItem` 에는 `status`·`inhibited` 필드를 **추가**(가산 변경, 010 영향 기록).
- `nodeId` 해석: `resolveNodeId(device)`(contract §3.1). `null` → 섹션 `unavailable('not-linked')`, 쿼리 `enabled:false`.

## 27. 기존 타입 개정

| 타입 | 변경 | 사유 |
|---|---|---|
| `RackLayout` | `serverUsedUnits: number \| null`, `serverFreeUnits: number \| null`, `powerCapacityKw: number \| null` 추가(mapper 보존, DIFF-012 개정) | 용량 대조·전력 용량 표시 |
| `RackLayoutResponse`(DTO) | `powerCapacityKw?: number` 추가(실측 09-17 에 존재) | 동일 |
| `RackDevice` | 변경 없음. 연결 키가 생기면 `nodeId: string \| null` 추가 예정(Tier B 활성 시) | FR-060 |
| `AlarmHistoryItemViewModel`(features/alarm) | `status: 'OPEN'\|'ACKNOWLEDGED'\|'RESOLVED'\|null`, `inhibited: boolean \| null` 추가 | 활성 판정 |
| §20 `focusedRackId` | 독립 state → `selectedTarget` 파생 | §22 |

## 28. 섹션 상태 모델 (훅 반환)

```ts
export interface SectionResult<T> {
  status: SectionStatus
  data: T | null                 // error 시 이전 성공값 유지(useWidgetQuery 선례)
  errorMessage: string | null
  unavailableReason: UnavailableReason | null
  lastSuccessAt: Date | null     // "마지막 갱신 HH:mm · 갱신 실패" 표기용
  retry: () => void
}
```

- 섹션 6종(capacity·composition·health·power·sensor·alarm)이 각자 `SectionResult` 를 가진다. 어느 섹션의 `error` 도 다른 섹션·`layouts`·Canvas 상태에 영향이 없다(FR-061).
