import { RACK_3D_DEFAULTS, type Rack3dDefaults } from '../../../model/rack3dDefaults'
import { unitsToHeight } from '../../../model/rackLayoutGeometry'
import {
  RAIL_HOLE_OFFSETS_M,
  add,
  box,
  createBuckets,
  cylinder,
  mergeBuckets,
  type MergedParts,
} from './parts'

/**
 * 범용 42U 캐비닛 프레임 형상 (specs/019 FR-042, 2026-09-22 2차 개정 — 디테일 강화).
 *
 * 로컬 좌표: 원점 = 바닥 중심, +Y 위, +Z 앞면. 단위 m.
 * 구성: 수직 포스트 4(안쪽 플랜지로 두께 표현) · 전후 장착 레일 4(L-프로파일: 세로판 + 플랜지, U 마다 3개 사각 홀) ·
 * 레일-포스트 브래킷·볼트 · 상하 가로 스트럿 · 상판(통풍 타공) · 플린스(통풍 띠) · 캐스터 4(바퀴·브래킷·축) ·
 * 측판 2(패널 이음새). 앞·뒤 개방 — 후면 관찰 허용(clarify Q3). 치수는 표현용 기본값(DIFF-026).
 * 케이블·PDU·라벨·LED 는 만들지 않는다(FR-048).
 */

const cache = new Map<string, MergedParts>()

/** 레일 앞면의 Z(앞 레일) — 장비 전면 기준면 */
export function railFrontZ(d: Rack3dDefaults = RACK_3D_DEFAULTS): number {
  return d.rackDepthM / 2 - d.postSizeM - 0.06
}

export function rackFrameGeometry(totalUnits: number, d: Rack3dDefaults = RACK_3D_DEFAULTS): MergedParts {
  const key = `${totalUnits}`
  const cached = cache.get(key)
  if (cached !== undefined) return cached

  const b = createBuckets()
  const W = d.rackWidthM
  const D = d.rackDepthM
  const P = d.postSizeM
  const uSpan = unitsToHeight(totalUnits, d)
  const H = d.baseHeightM + uSpan + d.topHeightM
  const railW = 0.022
  const railD = 0.03
  const railX = d.railInnerWidthM / 2 + railW / 2
  const frontZ = railFrontZ(d)
  const rearZ = -frontZ
  const casterH = 0.04

  // 플린스(하단 베이스) + 전면 통풍 띠(perforated) + 어두운 내부
  add(b.painted, box(W - 0.02, d.baseHeightM - casterH, D - 0.02, 0, casterH + (d.baseHeightM - casterH) / 2, 0))
  ;[1, -1].forEach((sz) => {
    add(b.perforated, box(W - 0.12, d.baseHeightM - casterH - 0.02, 0.0015, 0, casterH + (d.baseHeightM - casterH) / 2, sz * (D / 2 - 0.0095)))
    add(b.dark, box(W - 0.12, d.baseHeightM - casterH - 0.02, 0.002, 0, casterH + (d.baseHeightM - casterH) / 2, sz * (D / 2 - 0.013)))
  })
  // 캐스터 4 — 바퀴(dark) + 축(brushed) + 브래킷(brushed) + 레벨링 풋 볼트
  ;[-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => {
      const cx = sx * (W / 2 - 0.08)
      const cz = sz * (D / 2 - 0.1)
      add(b.dark, cylinder(0.02, 0.026, cx, 0.02, cz, 'x', 16))
      add(b.brushed, cylinder(0.005, 0.034, cx, 0.02, cz, 'x', 10), true)
      add(b.brushed, box(0.034, 0.014, 0.044, cx, casterH - 0.007, cz))
      add(b.brushed, cylinder(0.006, 0.02, cx + sx * 0.05, 0.01, cz, 'y', 10), true)
    }),
  )
  // 포스트 4 — 본체 + 안쪽 플랜지(두께감)
  ;[-1, 1].forEach((sx) =>
    [-1, 1].forEach((sz) => {
      const px = sx * (W / 2 - P / 2)
      const pz = sz * (D / 2 - P / 2)
      add(b.painted, box(P, H - d.baseHeightM, P, px, d.baseHeightM + (H - d.baseHeightM) / 2, pz))
      add(b.painted, box(0.012, H - d.baseHeightM - 0.04, 0.03, px - sx * (P / 2 + 0.006), d.baseHeightM + (H - d.baseHeightM) / 2, pz - sz * 0.005))
    }),
  )
  // 상판 + 통풍 타공(내부 dark)
  add(b.painted, box(W, d.topHeightM, D, 0, H - d.topHeightM / 2, 0))
  add(b.perforated, box(W - 0.16, 0.0015, D - 0.3, 0, H + 0.0012, 0))
  add(b.dark, box(W - 0.16, 0.002, D - 0.3, 0, H - 0.004, 0))
  // 측판 2 — 두 장 패널 + 가운데 이음새(dark 세로 홈) + 상단 손잡이 홈
  ;[-1, 1].forEach((sx) => {
    const x = sx * (W / 2 - d.panelThicknessM / 2)
    add(b.painted, box(d.panelThicknessM, uSpan, D - 2 * P, x, d.baseHeightM + uSpan / 2, 0))
    add(b.dark, box(0.002, uSpan - 0.02, 0.004, x + sx * 0.0035, d.baseHeightM + uSpan / 2, 0), true)
    add(b.dark, box(0.002, 0.01, 0.12, x + sx * 0.0035, d.baseHeightM + uSpan - 0.06, 0), true)
  })
  // 가로 스트럿(앞·뒤 상하)
  ;[-1, 1].forEach((sz) => {
    add(b.painted, box(W - 2 * P, 0.03, P, 0, d.baseHeightM + 0.015, sz * (D / 2 - P / 2)))
    add(b.painted, box(W - 2 * P, 0.03, P, 0, H - d.topHeightM - 0.015, sz * (D / 2 - P / 2)))
  })
  // 장착 레일 4 — L-프로파일(세로판 + 안쪽 플랜지) + 브래킷 + 볼트 머리
  ;[frontZ, rearZ].forEach((z, zi) => {
    const dir = zi === 0 ? 1 : -1
    ;[-1, 1].forEach((sx) => {
      add(b.brushed, box(railW, uSpan, 0.004, sx * railX, d.baseHeightM + uSpan / 2, z + dir * (railD / 2 - 0.002)))
      add(b.brushed, box(0.004, uSpan, railD, sx * (railX + railW / 2 - 0.002), d.baseHeightM + uSpan / 2, z))
      const bracketLen = W / 2 - P - railX
      ;[d.baseHeightM + 0.02, d.baseHeightM + uSpan - 0.02, d.baseHeightM + uSpan / 2].forEach((y) => {
        add(b.brushed, box(bracketLen, 0.025, railD, sx * (railX + bracketLen / 2), y, z))
        add(b.brushed, cylinder(0.004, 0.003, sx * (railX + bracketLen / 2), y, z + dir * (railD / 2 + 0.001), 'z', 10), true)
      })
    })
  })
  // 레일 사각 홀 — U 마다 3개(EIA-310 패턴), 레일 판을 살짝 파고든 어두운 사각(detail)
  const holeS = 0.0095
  for (let u = 0; u < totalUnits; u += 1) {
    const uBottom = d.baseHeightM + u * d.unitHeightM
    RAIL_HOLE_OFFSETS_M.forEach((off) => {
      const y = uBottom + off + holeS / 2
      ;[-1, 1].forEach((sx) => {
        add(b.dark, box(holeS, holeS, 0.004, sx * railX, y, frontZ + railD / 2 - 0.0005), true)
        add(b.dark, box(holeS, holeS, 0.004, sx * railX, y, rearZ - railD / 2 + 0.0005), true)
      })
    })
  }

  const merged = mergeBuckets(b)
  cache.set(key, merged)
  return merged
}
