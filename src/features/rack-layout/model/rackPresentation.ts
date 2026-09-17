import type { RackDeviceColorKey } from '../types/rackLayout'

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
