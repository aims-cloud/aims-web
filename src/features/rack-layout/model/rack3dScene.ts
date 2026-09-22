import type { RackLayout, RackSummary } from '../types/rackLayout'
import type {
  Device3dPlacement,
  Rack3dScene,
  Rack3dSceneRack,
  RackWorldPlacement,
} from '../types/rack3d'
import { RACK_3D_DEFAULTS, type Rack3dDefaults } from './rack3dDefaults'
import { unitToLocalY, unitsToHeight } from './rackLayoutGeometry'
import { modelKindForDevice } from './rackPresentation'

/**
 * 3D 장면 파생 — React·three 의존 없는 순수 함수 (data-model §17·§19, 3d-view-contract §2).
 * 입력은 2D `RackViewport` 와 같은 `filteredRacks` + `layoutByRackId` 다(FR-029).
 * 난수·현재 시각을 쓰지 않는다.
 */

/** RACK-LAYOUT-API-UI-DIFF-027: 목록 순서대로 X축 일렬. 열·통로·층 평면을 만들지 않는다. */
export function placeRacks(
  racks: RackSummary[],
  d: Rack3dDefaults = RACK_3D_DEFAULTS,
): RackWorldPlacement[] {
  const pitch = d.rackWidthM + d.rackGapM
  return racks.map((rack, index) => ({
    rackId: rack.id,
    index,
    position: [index * pitch, 0, 0] as const,
    rotationY: 0,
  }))
}

/** 랙 프레임 전체 높이(베이스 + U + 상판) */
export function rackFrameHeight(totalUnits: number, d: Rack3dDefaults = RACK_3D_DEFAULTS): number {
  return d.baseHeightM + unitsToHeight(totalUnits, d) + d.topHeightM
}

function placeDevices(layout: RackLayout, d: Rack3dDefaults): Device3dPlacement[] {
  return layout.devices.map((device) => {
    const { kind, isFallback } = modelKindForDevice(device)
    return {
      unitId: device.unitId,
      kind,
      isFallback,
      localY: unitToLocalY(device.startUnit, d),
      heightM: unitsToHeight(device.unitSize, d),
      device,
    }
  })
}

export function buildRack3dScene(
  racks: RackSummary[],
  layoutByRackId: ReadonlyMap<number, RackLayout>,
  d: Rack3dDefaults = RACK_3D_DEFAULTS,
): Rack3dScene {
  const placements = placeRacks(racks, d)
  const sceneRacks: Rack3dSceneRack[] = racks.map((rack, i) => {
    const layout = layoutByRackId.get(rack.id) ?? null
    const totalUnits = layout?.totalUnits ?? rack.totalUnits
    return {
      rack,
      placement: placements[i],
      layout,
      devices: layout === null ? [] : placeDevices(layout, d),
      excludedUnitCount: layout?.excludedUnitCount ?? 0,
      totalUnits,
    }
  })

  const maxUnits = sceneRacks.reduce((max, r) => Math.max(max, r.totalUnits), 0)
  const width =
    racks.length === 0 ? d.rackWidthM : (racks.length - 1) * (d.rackWidthM + d.rackGapM) + d.rackWidthM
  return {
    racks: sceneRacks,
    extent: { width, height: rackFrameHeight(maxUnits, d), depth: d.rackDepthM },
  }
}

/** 장면에 놓인 장비 1개 — 월드 좌표(랙 위치 + 로컬 Y) 포함 */
export interface PlacedDevice {
  rack: RackSummary
  rackId: number
  placement: Device3dPlacement
  world: readonly [number, number, number]
}

/** 장면의 모든 장비를 평탄화한다 — 인스턴싱 템플릿 그룹화 입력 */
export function collectDevices(racks: Rack3dSceneRack[]): PlacedDevice[] {
  const out: PlacedDevice[] = []
  racks.forEach((r) => {
    const [rx, ry, rz] = r.placement.position
    r.devices.forEach((p) => {
      out.push({ rack: r.rack, rackId: r.rack.id, placement: p, world: [rx, ry + p.localY, rz] })
    })
  })
  return out
}
