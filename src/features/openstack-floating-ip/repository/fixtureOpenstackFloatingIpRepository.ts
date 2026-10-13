import { EMPTY_HISTORIES, FLOATING_IP_FIXTURES, FLOATING_IP_HISTORY_FIXTURES } from '../mocks/openstackFloatingIpFixtures.ts'
import type { OsFloatingIp, OsFloatingIpHistory } from '../types/openstackFloatingIp'
import type { OpenstackFloatingIpRepository } from './openstackFloatingIpRepository'

/**
 * 메모리 fixture 구현 (specs/032 contracts/repository-contract.md C-3·C-4).
 * - 두 Map은 모듈 로드 시 1회 만든다. 같은 인자 → 같은 참조(Table pageIndex 리셋 방지).
 * - 미존재 ID는 throw 없이 undefined / 공유 빈 배열.
 * - API 연동 시 이 객체를 Query 기반 구현으로 바꾸고, Neutron 응답 → `OsFloatingIp` 매핑(Pool 이름·status 표기 변환)을
 *   그 구현에 둔다(C-7). 화면 모델·컴포넌트는 변경하지 않는다(C-5). 쓰기 메서드는 두지 않는다(C-2).
 */
const FLOATING_IP_BY_ID = new Map<string, OsFloatingIp>(FLOATING_IP_FIXTURES.map((floatingIp) => [floatingIp.id, floatingIp]))

function groupByTarget(rows: readonly OsFloatingIpHistory[]): Map<string, readonly OsFloatingIpHistory[]> {
  const map = new Map<string, OsFloatingIpHistory[]>()
  for (const row of rows) {
    const bucket = map.get(row.targetId)
    if (bucket) bucket.push(row)
    else map.set(row.targetId, [row])
  }
  return map
}

const HISTORIES_BY_TARGET = groupByTarget(FLOATING_IP_HISTORY_FIXTURES)

export const fixtureOpenstackFloatingIpRepository: OpenstackFloatingIpRepository = {
  listFloatingIps: () => FLOATING_IP_FIXTURES,
  getFloatingIp: (floatingIpId) => FLOATING_IP_BY_ID.get(floatingIpId),
  listHistories: (floatingIpId) => HISTORIES_BY_TARGET.get(floatingIpId) ?? EMPTY_HISTORIES,
}
