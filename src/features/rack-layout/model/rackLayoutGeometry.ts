import type { RackDevice } from '../types/rackLayout'

/**
 * 랙 좌표계·치수 규칙 (specs/019 research R-3c, data-model §4).
 * React 밖 순수 함수 — startUnit=1은 랙 최하단 U, 화면 최상단이 totalUnits.
 * 치수는 Figma 13:148416(220×701) 근사값이며 화면 폭에 따라 축소하지 않는다(FR-008).
 */

export const RACK_WIDTH = 220
export const RACK_GAP = 32
export const UNIT_HEIGHT = 13
export const UNIT_GAP = 2
export const RAIL_WIDTH = 14

/** 장비 블록 높이 — 종류와 무관한 단일 배치 공식(FR-011). */
export function deviceBlockHeight(unitSize: number): number {
  return unitSize * UNIT_HEIGHT + (unitSize - 1) * UNIT_GAP
}

export type RackSegment =
  | { kind: 'device'; device: RackDevice }
  | { kind: 'empty'; unit: number }

/**
 * 화면 상단(unit = totalUnits)부터 하단(1)까지의 렌더 세그먼트.
 * 장비는 점유 최상단 U 위치에서 한 번만 등장하고, 점유 범위에는
 * 빈 슬롯을 생성하지 않는다(FR-011). devices는 sanitize 결과여야 한다.
 */
export function buildRackSegments(totalUnits: number, devices: RackDevice[]): RackSegment[] {
  const deviceByTopUnit = new Map<number, RackDevice>()
  const occupied = new Set<number>()
  devices.forEach((device) => {
    const topUnit = device.startUnit + device.unitSize - 1
    deviceByTopUnit.set(topUnit, device)
    for (let u = device.startUnit; u <= topUnit; u += 1) {
      occupied.add(u)
    }
  })

  const segments: RackSegment[] = []
  for (let unit = totalUnits; unit >= 1; unit -= 1) {
    const device = deviceByTopUnit.get(unit)
    if (device !== undefined) {
      segments.push({ kind: 'device', device })
      continue
    }
    if (!occupied.has(unit)) {
      segments.push({ kind: 'empty', unit })
    }
  }
  return segments
}

// ---------------------------------------------------------------------------
// 3D 좌표 (specs/019 FR-031·047, data-model §18, 3d-view-contract §2)
// 2D `buildRackSegments` 와 같은 `startUnit`·`unitSize` 를 읽는다 — 좌표계는 이 파일 한 곳.
// U1 = 랙 최하단(DIFF-024). 치수는 표현용 기본값(rack3dDefaults, DIFF-026)이며 데이터 사실이 아니다.
// ---------------------------------------------------------------------------

import { RACK_3D_DEFAULTS, type Rack3dDefaults } from './rack3dDefaults'

/** 장비 하단의 랙 로컬 Y(m) = baseHeightM + (startUnit − 1) × unitHeightM */
export function unitToLocalY(startUnit: number, d: Rack3dDefaults = RACK_3D_DEFAULTS): number {
  return d.baseHeightM + (startUnit - 1) * d.unitHeightM
}

/** U 수 → 높이(m). 렌더 높이는 항상 데이터 `unitSize` 를 따른다(FR-047). */
export function unitsToHeight(unitSize: number, d: Rack3dDefaults = RACK_3D_DEFAULTS): number {
  return unitSize * d.unitHeightM
}
