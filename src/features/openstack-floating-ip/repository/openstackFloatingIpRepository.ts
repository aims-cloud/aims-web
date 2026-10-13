import type { OsFloatingIp, OsFloatingIpHistory } from '../types/openstackFloatingIp'

/**
 * Openstack 유동 IP 읽기 전용 데이터 경계 (specs/032 contracts/repository-contract.md C-1~C-8).
 *
 * - 동기·결정적. Promise·지연·난수·현재 시각 없음(C-1).
 * - 쓰기 메서드(프로젝트에 IP 할당·반납, 연결·연결 해제, 설명 변경, 내보내기)는 두지 않는다(C-2).
 *   fixture만으로 할당·해제가 완료된 것처럼 보이는 경로를 만들지 않는다. 추가하려면 spec 변경이 필요하다.
 * - 같은 인자에는 같은 참조를 반환한다(C-3 — Table pageIndex 리셋 방지).
 * - 페이지는 `const repository: OpenstackFloatingIpRepository = fixtureOpenstackFloatingIpRepository`
 *   한 줄로 주입한다(C-5). API 연동 시 이 줄과 호출부만 TanStack Query 훅으로 교체하며
 *   화면 모델 셀렉터·포맷·Badge·컴포넌트는 바꾸지 않는다.
 * - API 연동 시 Neutron 응답(`floating_ip_address`, `fixed_ip_address`, `floating_network_id`, `status` ACTIVE/DOWN/ERROR,
 *   `description`)을 `OsFloatingIp`로 매핑하고 `floating_network_id`를 Pool 이름으로, status를 첫 글자 대문자 표기로
 *   바꾸는 책임은 repository 구현(또는 API mapper)에 둔다(C-7).
 * - 행위 이력은 `targetId` 필터 결과를 그대로 돌려준다(C-8).
 */
export interface OpenstackFloatingIpRepository {
  /** 전체 유동 IP. 매 호출 같은 참조 */
  listFloatingIps(): readonly OsFloatingIp[]
  /** 미존재 ID는 throw 없이 undefined. 반환 객체는 listFloatingIps()의 요소와 동일 참조 */
  getFloatingIp(floatingIpId: string): OsFloatingIp | undefined
  /** targetId === floatingIpId인 이력만. 없으면 공유 빈 배열 */
  listHistories(floatingIpId: string): readonly OsFloatingIpHistory[]
}
