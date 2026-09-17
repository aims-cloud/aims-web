import type { RackDevice } from '../types/rackLayout'

/**
 * 배치 데이터 방어 검증 (specs/019 FR-012 개정, data-model §5) — 렌더 전 순수 함수.
 * 검증 대상은 API 응답에서 파생한 장비 목록이다(fixture 전제 폐기 — DIFF-001).
 *
 * RACK-LAYOUT-API-UI-DIFF-023: 범위 초과·겹침 장비를 제외해 화면이 깨지지 않게 하되,
 * 제외 개수는 호출자(mapper)가 세어 랙에 "표시할 수 없는 슬롯 N개" 경고로 표시한다.
 * 장비를 이동·축소하거나 임의 배치해 데이터 오류를 감추지 않는다.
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
