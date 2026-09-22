import { BoxGeometry, CylinderGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/**
 * 파라메트릭 형상 조립 도우미 (specs/019 tasks T062 — clarify 2026-09-22 Q3=A).
 *
 * 외부 모델 파일 대신 코드로 형상을 만든다. 재질별로 지오메트리를 모아 한 번에 병합해
 * 인스턴싱 단위(재질 1개 = draw call 1개)를 만든다. 세부(detail) 파트는 별도로 모아
 * 원거리 LOD 에서 숨긴다(FR-037).
 */

export type MaterialId = 'painted' | 'brushed' | 'perforated' | 'plastic' | 'dark'

export interface PartBucket {
  /** 항상 그리는 파트 */
  base: BufferGeometry[]
  /** 근접에서만 그리는 세부 파트(레일 홀·베이 손잡이·포트 등) */
  detail: BufferGeometry[]
}

export type PartBuckets = Record<MaterialId, PartBucket>

export function createBuckets(): PartBuckets {
  const make = (): PartBucket => ({ base: [], detail: [] })
  return { painted: make(), brushed: make(), perforated: make(), plastic: make(), dark: make() }
}

/** 중심 (x, y, z) 에 놓인 상자 */
export function box(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
): BufferGeometry {
  const g = new BoxGeometry(w, h, d)
  g.translate(x, y, z)
  return g
}

/** 축 방향 원기둥 — axis 'y' 기본, 'x'/'z' 는 회전 */
export function cylinder(
  radius: number,
  height: number,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'y' | 'z' = 'y',
  segments = 16,
): BufferGeometry {
  const g = new CylinderGeometry(radius, radius, height, segments)
  if (axis === 'x') g.rotateZ(Math.PI / 2)
  if (axis === 'z') g.rotateX(Math.PI / 2)
  g.translate(x, y, z)
  return g
}

export function add(bucket: PartBucket, geometry: BufferGeometry, detail = false): void {
  ;(detail ? bucket.detail : bucket.base).push(geometry)
}

export interface MergedParts {
  base: Partial<Record<MaterialId, BufferGeometry>>
  detail: Partial<Record<MaterialId, BufferGeometry>>
}

/** 재질별·base/detail 별로 병합. 비어 있으면 생략. */
export function mergeBuckets(buckets: PartBuckets): MergedParts {
  const out: MergedParts = { base: {}, detail: {} }
  ;(Object.keys(buckets) as MaterialId[]).forEach((id) => {
    const { base, detail } = buckets[id]
    if (base.length > 0) {
      const merged = mergeGeometries(base, false)
      if (merged !== null) out.base[id] = merged
    }
    if (detail.length > 0) {
      const merged = mergeGeometries(detail, false)
      if (merged !== null) out.detail[id] = merged
    }
    base.forEach((g) => g.dispose())
    detail.forEach((g) => g.dispose())
  })
  return out
}

/** EIA-310 1U 안의 레일 홀 3개 중심 오프셋(m) — 5/8", 5/8", 1/2" 간격 패턴 */
export const RAIL_HOLE_OFFSETS_M = [0.0079, 0.0238, 0.0397] as const
