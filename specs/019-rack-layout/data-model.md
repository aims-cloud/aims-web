# Data Model: 랙실장도 UI (019-rack-layout)

**Date**: 2026-09-04 | **Source**: spec.md Key Entities + research.md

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
