import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RACK_3D_DEFAULTS, type Rack3dDefaults } from '../../../model/rack3dDefaults'
import { unitsToHeight } from '../../../model/rackLayoutGeometry'
import type { DeviceModelKind } from '../../../types/rack3d'
import { add, box, createBuckets, cylinder, mergeBuckets, type MergedParts, type PartBuckets } from './parts'
import { railFrontZ } from './rackFrameGeometry'

/**
 * 유형별 범용 장비 형상 (specs/019 FR-043·044·045, 2026-09-22 2차 개정 — 디테일 강화).
 *
 * 로컬 좌표: 원점 = 장비 하단 중심(랙 X 중심), 전면 = 앞 레일 면(+Z). 높이는 항상 데이터
 * `unitSize` 로 만든다(FR-047) — 형상 종류는 유형만 결정한다(DIFF-028).
 *
 * 형상 vs 재질 분담: 근접에서 실루엣에 영향을 주는 것(트레이·손잡이·포트 깊이·이어·나사·PSU·팬 허브)은
 * 형상으로, 미세 표면(도장·브러시·타공)은 재질 맵으로 표현한다. 섀시·베젤·트레이는 RoundedBox 로
 * 모서리를 둥글려 "직육면체" 실루엣을 피한다.
 *
 * 유형별 차이: 서버 = 드라이브 트레이 + 래치 손잡이 + 통풍 + 전원 버튼 / 네트워크 = 포트 뱅크(깊이 있는
 * 리세스, 모듈 경계) + SFP 케이지 + 콘솔 포트 / 스토리지 = 고밀도 트레이 그리드 / 대체 = 무장식 타공 패널.
 * 후면(FR-044): PSU 모듈(팬·핸들·IEC 인렛·스위치), 팬 모듈(프레임·그릴·허브), IO 패널(포트 리세스).
 * 금지(FR-048): 케이블·커넥터 삽입·제조사 로고·모델명·점등 LED. LED 는 무점등 리세스까지만.
 */

const cache = new Map<string, MergedParts>()

const CHASSIS_W = 0.44
const EAR_W = 0.021

interface Ctx {
  b: PartBuckets
  h: number
  frontZ: number
  rearZ: number
  depth: number
  d: Rack3dDefaults
}

function rbox(w: number, h: number, dp: number, x: number, y: number, z: number, radius: number, segments = 1) {
  // RoundedBoxGeometry 는 non-indexed 라 indexed Box/Cylinder 와 mergeGeometries 가 실패한다 → 인덱스화(실측).
  // segments 1 = 챔퍼 수준(소형 파트 기본, 400장비 삼각형 예산), 2 = 섀시·베젤처럼 큰 면
  const g = mergeVertices(new RoundedBoxGeometry(w, h, dp, segments, Math.min(radius, Math.min(w, h, dp) / 2 - 1e-4)))
  g.translate(x, y, z)
  return g
}

/** 섀시 + 이어 + 마운트 나사(체결부) + 패널 이음새 */
function chassisAndEars(c: Ctx): void {
  const { b, h, frontZ, depth } = c
  const midZ = frontZ - depth / 2
  add(b.painted, rbox(CHASSIS_W, h - 0.004, depth, 0, h / 2, midZ, 0.004, 2))
  // 전면 패널 이음새 — 베젤과 섀시 사이 어두운 홈(상·하)
  add(b.dark, box(CHASSIS_W + 0.002, 0.0018, 0.004, 0, h - 0.0035, frontZ - 0.001), true)
  add(b.dark, box(CHASSIS_W + 0.002, 0.0018, 0.004, 0, 0.0035, frontZ - 0.001), true)
  const units = Math.max(1, Math.round(h / c.d.unitHeightM))
  ;[-1, 1].forEach((sx) => {
    const x = sx * (c.d.railInnerWidthM / 2 - EAR_W / 2)
    // 이어(브러시드) — 레일 안쪽까지, 살짝 두께
    add(b.brushed, box(EAR_W, h - 0.006, 0.005, x, h / 2, frontZ + 0.0025))
    for (let u = 0; u < units; u += 1) {
      const base = u * c.d.unitHeightM
      ;[0.0105, 0.034].forEach((off) => {
        // 사각 홀(dark) + 체결 나사 머리(브러시드 원형, 살짝 돔) — 체결부
        add(b.dark, box(0.0085, 0.0085, 0.003, x, base + off, frontZ + 0.0055), true)
        add(b.brushed, cylinder(0.0035, 0.0022, x, base + off, frontZ + 0.0066, 'z', 8), true)
      })
    }
  })
}

/** 드라이브 트레이 그리드 — 캐리어(둥근 플라스틱) + 프레임 홈 + 래치 손잡이 + 해제 버튼 + 무점등 LED 슬릿 */
function driveTrays(c: Ctx, rows: number, cols: number, x0: number, x1: number, latchSide: 'right' | 'bottom' = 'right'): void {
  const { b, h, frontZ } = c
  const gap = 0.0035
  const totalW = x1 - x0
  const bayW = (totalW - gap * (cols - 1)) / cols
  const rowH = (h - 0.012) / rows
  // 트레이 뒤 어두운 케이지 바탕(트레이 사이 홈이 보이게)
  add(b.dark, box(totalW + 0.004, h - 0.01, 0.004, (x0 + x1) / 2, h / 2, frontZ + 0.001))
  for (let r = 0; r < rows; r += 1) {
    const yBottom = 0.006 + r * rowH
    const trayH = rowH - gap
    for (let col = 0; col < cols; col += 1) {
      const x = x0 + col * (bayW + gap) + bayW / 2
      const y = yBottom + trayH / 2
      // 캐리어 본체(둥근 모서리 플라스틱) — 베젤보다 4mm 돌출
      add(b.plastic, rbox(bayW - 0.001, trayH - 0.001, 0.009, x, y, frontZ + 0.0055, 0.0015))
      if (latchSide === 'right') {
        // 우측 세로 래치 손잡이(브러시드) + 해제 버튼(dark)
        add(b.brushed, rbox(0.0035, trayH - 0.006, 0.004, x + bayW / 2 - 0.004, y, frontZ + 0.012, 0.001), true)
        add(b.dark, box(0.0035, 0.004, 0.002, x + bayW / 2 - 0.004, y + trayH / 2 - 0.006, frontZ + 0.0125), true)
        // 무점등 상태 LED 슬릿 2개(dark) — 켜진 색을 칠하지 않는다(FR-048)
        add(b.dark, box(0.0012, 0.0035, 0.002, x - bayW / 2 + 0.003, y + trayH / 2 - 0.006, frontZ + 0.0105), true)
        add(b.dark, box(0.0012, 0.0035, 0.002, x - bayW / 2 + 0.003, y + trayH / 2 - 0.012, frontZ + 0.0105), true)
      } else {
        add(b.brushed, rbox(bayW - 0.006, 0.0035, 0.004, x, yBottom + 0.004, frontZ + 0.012, 0.001), true)
        add(b.dark, box(0.004, 0.0035, 0.002, x + bayW / 2 - 0.006, yBottom + 0.004, frontZ + 0.0125), true)
      }
      // 캐리어 전면 통풍 슬릿(dark 얇은 홈)
      add(b.dark, box(bayW - 0.012, 0.0012, 0.0015, x - 0.002, y, frontZ + 0.0105), true)
    }
  }
}

/** 통풍 타공 패널(perforated, alphaMap) + 어두운 내부 + 얇은 프레임 */
function ventPanel(c: Ctx, x0: number, x1: number, y0: number, y1: number, z: number): void {
  const w = x1 - x0
  const hh = y1 - y0
  add(c.b.perforated, box(w, hh, 0.0015, (x0 + x1) / 2, (y0 + y1) / 2, z))
  add(c.b.dark, box(w, hh, 0.002, (x0 + x1) / 2, (y0 + y1) / 2, z - 0.006))
  // 프레임 테두리(brushed, 얇게) — 패널 경계
  add(c.b.brushed, box(w + 0.003, 0.0015, 0.002, (x0 + x1) / 2, y1 + 0.0008, z), true)
  add(c.b.brushed, box(w + 0.003, 0.0015, 0.002, (x0 + x1) / 2, y0 - 0.0008, z), true)
}

/** 전원 버튼 — 브러시드 링 + dark 버튼 + 무점등 아이콘 홈 */
function powerButton(c: Ctx, x: number, y: number): void {
  add(c.b.brushed, cylinder(0.0062, 0.003, x, y, c.frontZ + 0.0065, 'z', 16), true)
  add(c.b.dark, cylinder(0.0042, 0.0025, x, y, c.frontZ + 0.0085, 'z', 14), true)
  add(c.b.dark, box(0.0018, 0.0018, 0.001, x, y + 0.0012, c.frontZ + 0.0098), true)
}

/** 포트 리세스 — 프레임(plastic) + 안쪽 깊은 구멍(dark, 뒤로 8mm) → 포트 깊이가 실루엣에 드러난다 */
function portRecess(c: Ctx, x: number, y: number, w: number, hh: number, z: number, dir: 1 | -1): void {
  add(c.b.plastic, box(w + 0.003, hh + 0.003, 0.003, x, y, z + dir * 0.0015), true)
  add(c.b.dark, box(w, hh, 0.008, x, y, z - dir * 0.003), true)
  // 커넥터 없는 빈 포트 안쪽 걸림쇠 홈(dark 작은 슬릿) — 케이블·삽입 상태는 표현하지 않는다
  add(c.b.dark, box(w * 0.5, 0.0012, 0.002, x, y - hh / 2 + 0.001, z + dir * 0.0005), true)
}

/** 후면: PSU 모듈·팬 모듈·IO 패널 */
function rear(c: Ctx, psuCount: number, fanCount: number, portCount: number): void {
  const { b, h, rearZ } = c
  const z = rearZ - 0.001
  add(b.painted, box(CHASSIS_W, h - 0.004, 0.004, 0, h / 2, z))
  // PSU 모듈 — 우측 하단부터: 둥근 모듈 몸체(dark 리세스 안에 painted 모듈) + 팬 그릴 + 핸들 + IEC 인렛 + 스위치
  const psuW = 0.078
  const psuH = Math.min(0.04, h - 0.008)
  for (let i = 0; i < psuCount; i += 1) {
    const x = CHASSIS_W / 2 - 0.012 - psuW / 2 - i * (psuW + 0.006)
    const y = 0.004 + psuH / 2
    add(b.dark, box(psuW + 0.002, psuH + 0.002, 0.01, x, y, z - 0.005))
    add(b.painted, rbox(psuW - 0.003, psuH - 0.003, 0.006, x, y, z - 0.004, 0.0015))
    add(b.dark, cylinder(psuH / 2 - 0.004, 0.0012, x - psuW / 2 + psuH / 2 + 0.002, y, z - 0.0075, 'z', 20))
    add(b.perforated, cylinder(psuH / 2 - 0.005, 0.001, x - psuW / 2 + psuH / 2 + 0.002, y, z - 0.0085, 'z', 20))
    add(b.brushed, rbox(0.006, psuH - 0.012, 0.006, x + psuW / 2 - 0.007, y, z - 0.010, 0.0015), true) // 핸들
    add(b.dark, box(0.012, 0.009, 0.006, x + 0.004, y, z - 0.008), true) // IEC 인렛 리세스(빈 상태)
    add(b.dark, box(0.006, 0.0045, 0.003, x + 0.016, y + 0.004, z - 0.0075), true) // 로커 스위치
  }
  // 팬 모듈 — 좌측: 프레임(dark 사각) + 그릴(perforated 원) + 허브(brushed) + 나사 4
  const fanR = Math.min(0.036, (h - 0.01) / 2)
  for (let i = 0; i < fanCount; i += 1) {
    const x = -CHASSIS_W / 2 + 0.02 + fanR + i * (fanR * 2 + 0.008)
    const y = h / 2
    add(b.dark, box(fanR * 2 + 0.004, Math.min(h - 0.006, fanR * 2 + 0.004), 0.006, x, y, z - 0.004))
    add(b.perforated, cylinder(fanR, 0.001, x, y, z - 0.0075, 'z', 28))
    add(b.brushed, cylinder(fanR * 0.2, 0.002, x, y, z - 0.0085, 'z', 14), true)
    ;[-1, 1].forEach((sx) =>
      [-1, 1].forEach((sy) => add(b.brushed, cylinder(0.002, 0.0015, x + sx * (fanR - 0.004), y + sy * Math.min(fanR - 0.004, h / 2 - 0.006), z - 0.0075, 'z', 8), true)),
    )
  }
  // IO 패널 — 팬 우측/PSU 좌측 사이: RJ45 리세스(깊이) + USB 슬롯
  const portW = 0.016
  const portH = 0.0125
  const startX = -CHASSIS_W / 2 + 0.02 + fanCount * (fanR * 2 + 0.008) + 0.012
  const limitX = CHASSIS_W / 2 - 0.012 - psuCount * (psuW + 0.006) - 0.01
  const y = h >= 0.08 ? h - 0.02 : h / 2
  for (let i = 0; i < portCount; i += 1) {
    const x = startX + i * (portW + 0.004) + portW / 2
    if (x + portW / 2 > limitX) break
    portRecess(c, x, y, portW, portH, z, -1)
  }
  // USB 2슬롯(dark 가로 슬릿)
  if (startX + 0.03 < limitX) {
    add(b.dark, box(0.012, 0.005, 0.006, startX + 0.006, y - (h >= 0.08 ? 0.02 : 0.012), z - 0.003), true)
    add(b.dark, box(0.012, 0.005, 0.006, startX + 0.021, y - (h >= 0.08 ? 0.02 : 0.012), z - 0.003), true)
  }
}

function serverFront(c: Ctx, units: number): void {
  const { h, frontZ } = c
  const leftX = -CHASSIS_W / 2 + 0.008
  const bayRightX = 0.105
  if (units <= 1) driveTrays(c, 1, 8, leftX, bayRightX, 'right')
  else if (units === 2) driveTrays(c, 2, 12, leftX, bayRightX, 'right')
  else driveTrays(c, Math.min(3, units), 8, leftX, bayRightX, 'right')
  // 우측 컨트롤 영역: 통풍 타공 + 전원 버튼 + 무점등 상태 LED 열 + USB 슬릿
  ventPanel(c, 0.118, CHASSIS_W / 2 - 0.036, 0.007, h - 0.007, frontZ + 0.006)
  powerButton(c, CHASSIS_W / 2 - 0.02, h - 0.014)
  for (let i = 0; i < 3; i += 1) add(c.b.dark, box(0.0025, 0.0025, 0.002, CHASSIS_W / 2 - 0.028 + i * 0.005, 0.012, frontZ + 0.0065), true)
  if (h >= 0.08) add(c.b.dark, box(0.012, 0.005, 0.004, CHASSIS_W / 2 - 0.02, h / 2, frontZ + 0.006), true)
}

function switchFront(c: Ctx): void {
  const { b, h, frontZ } = c
  const portW = 0.0155
  const portH = 0.0125
  const groupGap = 0.012
  const x0 = -CHASSIS_W / 2 + 0.03
  // 12포트 × 2그룹 × 2열 — 그룹 사이 모듈 경계(brushed 세로 라인)
  for (let g = 0; g < 2; g += 1) {
    const gx0 = x0 + g * (12 * (portW + 0.0028) + groupGap)
    for (let row = 0; row < 2; row += 1) {
      const y = h / 2 + (row === 0 ? 0.0088 : -0.0088)
      for (let i = 0; i < 12; i += 1) {
        const x = gx0 + i * (portW + 0.0028) + portW / 2
        portRecess(c, x, y, portW, portH, frontZ + 0.004, 1)
      }
    }
    if (g === 0) add(b.brushed, box(0.0015, h - 0.012, 0.005, gx0 + 12 * (portW + 0.0028) + groupGap / 2 - 0.0014, h / 2, frontZ + 0.005), true)
  }
  // SFP+ 케이지 4 (브러시드 금속 케이지 + dark 슬롯)
  const sfpX0 = x0 + 2 * 12 * (portW + 0.0028) + groupGap + 0.014
  for (let i = 0; i < 4; i += 1) {
    const x = sfpX0 + (i % 2) * 0.0175 + 0.0075
    const y = h / 2 + (i < 2 ? 0.0075 : -0.0075)
    add(b.brushed, box(0.0165, 0.011, 0.004, x, y, frontZ + 0.005), true)
    add(b.dark, box(0.0135, 0.0075, 0.009, x, y, frontZ + 0.002), true)
  }
  // 콘솔 포트(RJ45 1) + 통풍 + 전원 버튼/무점등 상태 LED
  portRecess(c, CHASSIS_W / 2 - 0.075, h / 2, portW, portH, frontZ + 0.004, 1)
  ventPanel(c, CHASSIS_W / 2 - 0.06, CHASSIS_W / 2 - 0.03, 0.007, h - 0.007, frontZ + 0.006)
  for (let i = 0; i < 4; i += 1) add(b.dark, box(0.002, 0.002, 0.002, CHASSIS_W / 2 - 0.026 + i * 0.0045, h - 0.009, frontZ + 0.0065), true)
}

function storageFront(c: Ctx, units: number): void {
  const leftX = -CHASSIS_W / 2 + 0.008
  driveTrays(c, Math.min(4, Math.max(1, units)), 12, leftX, CHASSIS_W / 2 - 0.05, 'bottom')
  ventPanel(c, CHASSIS_W / 2 - 0.045, CHASSIS_W / 2 - 0.028, 0.007, c.h - 0.007, c.frontZ + 0.006)
  powerButton(c, CHASSIS_W / 2 - 0.036, c.h - 0.014)
}

function blankFront(c: Ctx): void {
  // 대체 표현 — 무장식 도장 패널 + 중앙 통풍 타공 띠 + 손잡이 없음. 실제 장비 외형을 암시하지 않는다.
  add(c.b.painted, rbox(CHASSIS_W, c.h - 0.008, 0.005, 0, c.h / 2, c.frontZ + 0.0035, 0.002))
  ventPanel(c, -CHASSIS_W / 2 + 0.06, CHASSIS_W / 2 - 0.06, c.h * 0.3, c.h * 0.7, c.frontZ + 0.0075)
}

export function deviceGeometry(
  kind: DeviceModelKind,
  unitSize: number,
  d: Rack3dDefaults = RACK_3D_DEFAULTS,
): MergedParts {
  const key = `${kind}-${unitSize}`
  const cached = cache.get(key)
  if (cached !== undefined) return cached

  const b = createBuckets()
  const h = unitsToHeight(unitSize, d)
  const frontZ = railFrontZ(d)
  const depth = kind === 'blank' ? 0.02 : Math.min(d.deviceDepthM, d.rackDepthM - 0.2)
  const c: Ctx = { b, h, frontZ, rearZ: frontZ - depth, depth, d }

  if (kind === 'blank') {
    ;[-1, 1].forEach((sx) => {
      const x = sx * (d.railInnerWidthM / 2 - EAR_W / 2)
      add(b.brushed, box(EAR_W, h - 0.006, 0.005, x, h / 2, frontZ + 0.0025))
      add(b.brushed, cylinder(0.0035, 0.0022, x, 0.0105, frontZ + 0.0066, 'z', 12), true)
      add(b.brushed, cylinder(0.0035, 0.0022, x, h - 0.0105, frontZ + 0.0066, 'z', 12), true)
    })
    blankFront(c)
  } else {
    chassisAndEars(c)
    // 전면 베젤(플라스틱, 둥근 모서리)
    add(b.plastic, rbox(CHASSIS_W - 0.002, h - 0.006, 0.005, 0, h / 2, frontZ + 0.0025, 0.002, 2))
    if (kind === 'server') {
      serverFront(c, unitSize)
      rear(c, unitSize >= 2 ? 2 : 1, unitSize >= 2 ? 3 : 4, 6)
    } else if (kind === 'switch') {
      switchFront(c)
      rear(c, 1, 2, 4)
    } else {
      storageFront(c, unitSize)
      rear(c, 2, Math.min(3, Math.max(2, unitSize)), 4)
    }
  }

  const merged = mergeBuckets(b)
  cache.set(key, merged)
  return merged
}
