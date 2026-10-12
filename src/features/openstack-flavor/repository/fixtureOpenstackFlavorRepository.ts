import { EMPTY_HISTORIES, FLAVOR_FIXTURES } from '../mocks/openstackFlavorFixtures.ts'
import type { OsFlavor } from '../types/openstackFlavor'
import type { OpenstackFlavorRepository } from './openstackFlavorRepository'

/**
 * 메모리 fixture 구현 (specs/029 contracts/repository-contract.md).
 * - `listFlavors`는 시드 배열 동일 참조, `getFlavor`는 모듈 로드 시 1회 만든 Map 조회(C-3).
 * - 미존재 ID는 throw 없이 undefined.
 * - `listHistories`는 항상 공유 빈 배열(C-7) — API 연동 시 실제 이력으로 교체되는 유일한 지점.
 */
const FLAVOR_BY_ID = new Map<string, OsFlavor>(FLAVOR_FIXTURES.map((flavor) => [flavor.id, flavor]))

export const fixtureOpenstackFlavorRepository: OpenstackFlavorRepository = {
  listFlavors: () => FLAVOR_FIXTURES,
  getFlavor: (flavorId) => FLAVOR_BY_ID.get(flavorId),
  listHistories: () => EMPTY_HISTORIES,
}
