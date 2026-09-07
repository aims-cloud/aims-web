const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/

export function isHexColor(value: string): boolean {
  return HEX_PATTERN.test(value)
}

/** '#' 보정 + 대문자. 유효하지 않으면 그대로 돌려준다. */
export function normalizeHex(value: string): string {
  const withHash = value.startsWith('#') ? value : `#${value}`
  return isHexColor(withHash) ? withHash.toUpperCase() : value
}

export interface Rgb {
  r: number
  g: number
  b: number
}

export function hexToRgb(hex: string): Rgb | null {
  if (!isHexColor(hex)) return null
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
  }
}

function clamp255(n: number): number {
  return Math.min(255, Math.max(0, Math.round(n)))
}

export function rgbToHex(r: number, g: number, b: number): string {
  const part = (n: number) => clamp255(n).toString(16).padStart(2, '0').toUpperCase()
  return `#${part(r)}${part(g)}${part(b)}`
}

/** Figma 15:183364 팔레트 그리드(3행) 대응 고정 24색 */
export const COLOR_PALETTE: string[] = [
  '#1A1A1A', '#525252', '#666666', '#999999', '#B8B8B8', '#CFCFCF', '#DEDEDE', '#FFFFFF',
  '#DC4646', '#FF9E68', '#FFE457', '#95E400', '#31AB17', '#0FB5A3', '#268EFF', '#0066FF',
  '#6E7787', '#8B5CF6', '#D946EF', '#EC4899', '#F97316', '#14B8A6', '#0EA5E9', '#4F46E5',
]
