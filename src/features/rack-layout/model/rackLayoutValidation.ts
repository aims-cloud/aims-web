import type { RackDevice } from '../types/rackLayout'

/**
 * fixture 방어 검증 (specs/019 FR-012, data-model §5) — 렌더 전 순수 함수.
 * fixture 자체는 위반 없이 구성하며, 이 함수는 범위 초과·겹침 장비를
 * 조용히 제외해 화면이 깨지지 않게 하는 방어 계층이다.
 */
export function sanitizeRackDevices(totalUnits: number, devices: RackDevice[]): RackDevice[] {
  const occupied = new Set<number>()
  const sanitized: RackDevice[] = []

  const sorted = [...devices].sort((a, b) => a.startUnit - b.startUnit)
  for (const device of sorted) {
    const topUnit = device.startUnit + device.unitSize - 1
    // 범위: 1 <= startUnit, topUnit <= totalUnits
    if (device.unitSize < 1 || device.startUnit < 1 || topUnit > totalUnits) continue

    let overlapped = false
    for (let u = device.startUnit; u <= topUnit; u += 1) {
      if (occupied.has(u)) {
        overlapped = true
        break
      }
    }
    if (overlapped) continue

    for (let u = device.startUnit; u <= topUnit; u += 1) {
      occupied.add(u)
    }
    sanitized.push(device)
  }
  return sanitized
}
