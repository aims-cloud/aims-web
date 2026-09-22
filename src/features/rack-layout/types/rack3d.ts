import type { RackDevice, RackLayout, RackSummary } from './rackLayout'

/**
 * 3D 표현 계층 타입 (specs/019 data-model §17~§21, contracts/3d-view-contract.md).
 * 전부 `RackLayout` 에서 **파생**되며 저장하지 않는다. 데이터 사실(U 점유·유형·이름)과
 * 표현용 기본값(치수·배치·외형)을 필드 수준에서 구분한다.
 */

/**
 * 유형별 범용 모델 형상 — 실제 제조사·모델 외형이 아니다 (FR-032·034, DIFF-028).
 * 키의 U 표기는 형상 템플릿일 뿐, 렌더 높이는 항상 데이터 `unitSize` 를 따른다(FR-047).
 */
export type DeviceModelKind = 'server' | 'switch' | 'storage' | 'blank'

/** 랙 배치 — 필터 결과 목록 순서에서 파생. placement 문자열을 좌표로 해석하지 않는다(DIFF-027). */
export interface RackWorldPlacement {
  rackId: number
  index: number
  /** x = index × (rackWidthM + rackGapM), y = 0, z = 0 */
  position: readonly [x: number, y: number, z: number]
  /** 0 — 앞면(+Z)이 초기 카메라를 향한다. 카메라는 360° 회전 허용(clarify Q3) */
  rotationY: number
}

export interface Device3dPlacement {
  unitId: number
  kind: DeviceModelKind
  /** 매핑 밖 유형 또는 모델 생성 실패로 대체 형상을 썼는지 — 툴팁·범례 "대체 표현" */
  isFallback: boolean
  /** 랙 로컬 Y(하단) = baseHeightM + (startUnit − 1) × unitHeightM */
  localY: number
  /** unitSize × unitHeightM */
  heightM: number
  device: RackDevice
}

export interface Rack3dSceneRack {
  rack: RackSummary
  placement: RackWorldPlacement
  /** null = 로딩·오류·대기 — 2D 와 같은 랙 단위 상태를 표시한다(US9-9) */
  layout: RackLayout | null
  devices: Device3dPlacement[]
  excludedUnitCount: number
  /** 프레임 높이 계산용 — layout 이 없으면 목록의 totalUnits */
  totalUnits: number
}

export interface Rack3dScene {
  racks: Rack3dSceneRack[]
  /** 전체 장면 바운딩(카메라 초기 프레이밍용) — x 폭, 최대 높이, 깊이 */
  extent: { width: number; height: number; depth: number }
}

/** public/3d/manifest.json — 자산 출처·라이선스 기록(FR-041, SC-017) */
export interface Asset3dManifestEntry {
  path: string
  kind: 'hdri' | 'texture' | 'model' | 'decoder'
  source: string
  license: 'CC0' | 'CC-BY-4.0' | 'MIT' | 'Apache-2.0'
  attribution: string | null
  bytes: number
}

export interface Asset3dManifest {
  generatedAt: string
  assets: Asset3dManifestEntry[]
}

export type QualityTier = 'high' | 'standard'

export type RenderSupport = 'checking' | 'ok' | 'unsupported' | 'error'
