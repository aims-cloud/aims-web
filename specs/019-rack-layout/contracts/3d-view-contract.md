# Contract: 3D 랙 실장도 뷰 (019 확장, 2026-09-22 — 구현 전)

**대상**: `RackLayoutPage` ↔ `Rack3dPanel`(lazy) 경계, 모델 계층 순수 함수, 자산 매니페스트.
**근거**: spec FR-029~048·SC-012~024, data-model §16~§21, research R-8~R-17, ui-contract §11. 시각 요소별 계약은 ui-contract §11 이 소유하고 이 문서는 **코드 경계**를 정한다.

---

## 1. 페이지 → 3D 패널 props (2D `RackViewport` 와 대칭)

```ts
interface Rack3dPanelProps {
  racks: RackSummary[]                              // filteredRacks — 2D 와 동일 배열
  layouts: {                                        // useRackLayoutsQueries 반환 그대로
    layoutByRackId: Map<number, RackLayout>
    pendingRackIds: Set<number>
    errorByRackId: Map<number, unknown>
    retry: (rackId: number) => void
  }
  onSelectDevice: (rack: RackSummary, device: RackDevice) => void   // 2D 와 동일 콜백 → Modal
  onBackTo2d: () => void                            // 폴백 안내의 "2D 로 보기"
  visible: boolean                                  // hidden 유지용(언마운트 금지 — 카메라 보존)
}
```

- 패널은 API·store·router 를 import 하지 않는다. 데이터는 props 만.
- `selectedUnit`·Modal 은 페이지 소유(2D 공유).

## 2. 모델 계층 순수 함수 (React·three 의존 없음)

| 함수 | 시그니처 | 규칙 |
|---|---|---|
| `unitToLocalY` | `(startUnit: number, d = RACK_3D_DEFAULTS) => number` | `d.baseHeightM + (startUnit − 1) × d.unitHeightM` |
| `unitsToHeight` | `(unitSize: number, d) => number` | `unitSize × d.unitHeightM` |
| `placeRacks` | `(racks: RackSummary[], d) => RackWorldPlacement[]` | index 순 X축: `x = i × (rackWidthM + rackGapM)`, `rotationY 0` |
| `modelKeyForDevice` | `(device: RackDevice) => { key: DeviceModelKey; isFallback: boolean }` | §18 규칙. 유형 집합은 `ASSET_TYPE_COLOR_KEYS` 와 동일 키 사용 |
| `buildRack3dScene` | `(racks, layoutByRackId, d) => Rack3dScene` | §19. `layout` 없으면 `null`, `devices` 는 sanitize 완료본만 |

- 테스트 가능성: 입력 → 출력 결정적. 난수·시각 없음.
- 2D `buildRackSegments` 와 같은 `RackDevice` 를 입력으로 받는다(FR-031).

## 3. 3D 패널 지역 상태

| 상태 | 타입 | 전이 |
|---|---|---|
| `renderSupport` | `'checking'→'ok'\|'unsupported'\|'error'` | 마운트 시 `WebGL.isWebGL2Available()`; Canvas `onCreated` 실패 → `error` |
| `qualityTier` | `'high'\|'standard'` | 초기 `useDetectGPU`(tier≥2 & !isMobile → high), `PerformanceMonitor onFallback` → standard(자동 상향 없음), 수동 토글은 최우선 |
| `focusedRackId` | `number\|null` | 랙 프레임/헤더 click → id; "전체 보기"·Esc → null. 필터 결과에서 사라지면 null |
| `hoveredUnitId` | `number\|null` | 장비 pointerover/out |

`qualityTier` 변경은 `Canvas` 재마운트 없이 `shadows`·`dpr`·LOD 거리 props 로만 반영된다.

## 4. 카메라 계약

| 항목 | 값 |
|---|---|
| 초기 시점 | 전체 랙 바운딩 박스를 `fitToBox(box, false, padding)` — 정면 3/4(azimuth +30°, polar 70°) |
| 범위 | `minDistance 0.8m`, `maxDistance = 장면 폭 × 3`, `maxPolarAngle 88°`(바닥 아래 금지), `setBoundary(장면 박스 × 1.5)` |
| 포커스 | `fitToBox(rackMesh, true, {paddingTop:0.2,…})` 후 정면 azimuth 0 → 완료 ≤1초(`smoothTime ≤ 0.5`) |
| 복귀 | "전체 보기"·Esc → 초기 시점 `setLookAt(…, true)` |
| 입력 | 드래그 회전 / 휠 돌리 / Shift+드래그 이동 / 화살표 이동(키보드) — `mouseButtons`·`touches` 로 지정 |
| 조작 중 | `regress` → `AdaptiveDpr` 로 dpr 축소, 정지 시 복원 |

## 5. 상호작용 계약

- **hover**: 장비 인스턴스만 대상. `Outlines`(또는 emissive) + `Html` 툴팁 `{assetName} · {assetType} · U{start}~U{end}` (+ `isFallback` 이면 " · 대체 표현"). 랙 프레임·빈 U·바닥은 대상 아님.
- **click 장비**: `onSelectDevice(rack, device)` — 2D 와 동일 → `RackUnitHardwareModal` 3분기.
- **click 랙 프레임/헤더**: 포커스 모드. 다른 랙 `opacity 0.35`(재질 `transparent` 인스턴스 속성) — 포커스 랙 장비 hover/click 유지.
- **금지**: 드래그 이동·편집·전원·PDF·다중 선택 박스(drei `Select` 미사용).

## 6. 자산 매니페스트 (`public/3d/manifest.json`)

```json
{
  "generatedAt": "YYYY-MM-DD",
  "assets": [
    { "path": "/3d/models/server-1u.glb", "kind": "model", "modelKey": "server-1u",
      "source": "https://…", "license": "CC0", "attribution": null, "bytes": 0,
      "faces": { "front": true, "rear": true }, "checks": { "noLogo": true, "noLedLit": true, "pbrMaps": ["base","normal","roughness","metalness"] } },
    { "path": "/3d/hdri/studio_small_03_1k.hdr", "kind": "hdri", "source": "https://polyhaven.com/a/studio_small_03", "license": "CC0", "attribution": null, "bytes": 1686299 },
    { "path": "/3d/decoders/draco/draco_decoder.wasm", "kind": "decoder", "source": "three/examples/jsm/libs/draco/gltf", "license": "Apache-2.0", "attribution": null, "bytes": 0 }
  ]
}
```

규칙: `license ∈ {CC0, CC-BY-4.0, MIT, Apache-2.0}`; `CC-BY-4.0` 이면 `attribution` 필수 → 범례 자동 표시(FR-041). `checks.noLogo`·`noLedLit` 가 false 인 자산은 사용 금지(FR-048). `bytes` 합 ≤ 15,728,640(FR-039). 매니페스트에 없는 파일이 `public/3d/**` 에 있으면 SC-017 실패.

## 7. 표현용 기본값 표기 계약

범례(캔버스 밖, 항상 표시) 4문장 고정 — ui-contract §11.5. 툴팁·상태 텍스트에 치수(mm)·제조사·모델을 **표시하지 않는다**(데이터 아님). `RedfishSystem.manufacturer/model` 은 기존 Modal 안에서만.

## 8. 변하지 않는 것

`api/`·`hooks/`·`rackLayoutFilters`·`rackLayoutValidation`·`RackViewport`·`RackFrame`·`RackUnitGrid`·`RackDeviceBlock`·`RackUnitHardwareModal`·`RackLayoutToolbar`·router·`index.css` 토큰. `RackLayoutTabs` 는 `value/onChange` 추가만.
