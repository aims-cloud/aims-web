import type { RackDevice, RackDeviceColorKey } from '../types/rackLayout'
import type { DeviceModelKind } from '../types/rack3d'

/**
 * colorKey 해석 단일 관리 (specs/019 FR-013, Clarifications 18).
 *
 * RACK-LAYOUT-API-UI-DIFF-011
 * - 화면 요구: Figma 13:148416 의 장비 색 3종(녹/파/보라).
 * - API 계약: 색·colorKey 필드 없음. `assetType` 자유 문자열만 제공하며 실측값
 *   (SERVER·GPU_SERVER·STORAGE·NAS·FIREWALL)이 `Asset.type` enum 을 벗어난다.
 * - 결정: 아래 검증된 유형만 3색에 매핑하고, 매핑 밖·누락·미지 문자열은 **중립 회색**으로 둔다.
 *   색만으로 의미를 전달하지 않도록 유형 원문은 하드웨어 상세 Modal 에 그대로 표기한다.
 */
const ASSET_TYPE_COLOR_KEYS: Record<string, RackDeviceColorKey> = {
  SERVER: 'green',
  GPU_SERVER: 'green',
  SWITCH: 'blue',
  SAN_SWITCH: 'blue',
  FIREWALL: 'blue',
  STORAGE: 'purple',
  NAS: 'purple',
}

export function colorKeyForAssetType(assetType: string): RackDeviceColorKey {
  return ASSET_TYPE_COLOR_KEYS[assetType] ?? 'gray'
}

/**
 * 색 값 — green/blue/purple 은 Figma 13:148416 추출값(기존 토큰·CHART_COLORS 대응 없음, research R-3d).
 * gray 는 프로젝트 토큰(--color-gray-200 #b8b8b8) — 빈 슬롯(#f2f2f2)과 구분되는 중립색.
 */
export const DEVICE_COLOR_CLASSES: Record<RackDeviceColorKey, string> = {
  green: 'bg-[#1dd1a2]',
  blue: 'bg-[#58bbf8]',
  purple: 'bg-[#d6a8ff]',
  gray: 'bg-gray-200',
}

/**
 * 3D 범용 모델 형상 매핑 (specs/019 FR-032, data-model §18).
 *
 * RACK-LAYOUT-API-UI-DIFF-028: layout 은 `assetType`·`assetName` 만 주고 제조사·모델·외형 정보가
 * 없다(`Asset` API 와 조인 키 없음). 따라서 외형은 **유형별 범용 형상**으로만 결정하고, 이름·제조사
 * 문자열로 외형을 추론하지 않는다. 매핑 밖 유형·누락은 `blank`(대체 표현) 이며 UI 에 드러낸다.
 *
 * 유형 집합은 색 매핑 `ASSET_TYPE_COLOR_KEYS` 와 같은 키를 쓴다 — 두 매핑이 어긋나지 않게 한다.
 * 렌더 높이는 형상 종류와 무관하게 항상 데이터 `unitSize` 다(FR-047, data-model §18 메모).
 */
const ASSET_TYPE_MODEL_KINDS: Record<string, DeviceModelKind> = {
  SERVER: 'server',
  GPU_SERVER: 'server',
  SWITCH: 'switch',
  SAN_SWITCH: 'switch',
  FIREWALL: 'switch',
  STORAGE: 'storage',
  NAS: 'storage',
}

export function modelKindForDevice(device: RackDevice): { kind: DeviceModelKind; isFallback: boolean } {
  const kind = ASSET_TYPE_MODEL_KINDS[device.type]
  return kind === undefined ? { kind: 'blank', isFallback: true } : { kind, isFallback: false }
}

/** 범례·툴팁용 한글 라벨 — "범용 형상" 임을 문구에 담는다(FR-034). */
export const MODEL_KIND_LABELS: Record<DeviceModelKind, string> = {
  server: '서버(범용 형상)',
  switch: '네트워크 장비(범용 형상)',
  storage: '스토리지(범용 형상)',
  blank: '대체 표현(유형 미매핑)',
}
