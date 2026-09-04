import type { RackDeviceColorKey } from '../types/rackLayout'

/**
 * colorKey → 색 매핑 단일 관리 (specs/019 FR-013, Clarifications 18).
 * 값은 Figma 13:148416 추출 — 기존 토큰·CHART_COLORS에 대응 색이 없어
 * 랙 전용 상수로 이 파일에만 정의한다(research R-3d). 데이터에 raw color 금지.
 */
export const DEVICE_COLOR_CLASSES: Record<RackDeviceColorKey, string> = {
  green: 'bg-[#1dd1a2]',
  blue: 'bg-[#58bbf8]',
  purple: 'bg-[#d6a8ff]',
}
