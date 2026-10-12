import type { OsFlavor, OsFlavorHistory } from '../types/openstackFlavor'

/**
 * Openstack 사양 읽기 전용 데이터 경계 (specs/029 contracts/repository-contract.md C-1~C-7).
 *
 * - 동기·결정적. Promise·지연·난수·현재 시각 없음(C-1).
 * - 쓰기(생성·삭제·액션·내보내기) 메서드는 두지 않는다(C-2).
 * - 같은 인자에는 같은 참조를 반환한다(C-3 — Table pageIndex 리셋 방지).
 * - `listHistories`가 빈 배열을 반환하는 것은 "이력이 없다"가 아니라
 *   "이 단계에서 데이터를 제공하지 않는다"는 뜻이다(C-7). API 연동 시 유일한 교체 지점.
 * 페이지는 `const repository: OpenstackFlavorRepository = fixtureOpenstackFlavorRepository` 한 줄로 주입한다(C-5).
 */
export interface OpenstackFlavorRepository {
  listFlavors(): readonly OsFlavor[]
  /** 미존재 ID는 throw 없이 undefined. 반환 객체는 listFlavors()의 요소와 동일 참조 */
  getFlavor(flavorId: string): OsFlavor | undefined
  listHistories(flavorId: string): readonly OsFlavorHistory[]
}
