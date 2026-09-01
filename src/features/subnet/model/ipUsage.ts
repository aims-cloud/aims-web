/** 표시용 IP 이용 백분율(버림 — Figma가 14/254를 5%로 표기). 0~100으로 보정한다. */
export function ipUsagePercent(used: number, total: number): number {
  if (total <= 0) return 0
  return Math.min(100, Math.max(0, Math.floor((used / total) * 100)))
}
