import type { OsImage } from '../types/openstackImage'

/**
 * Openstack 이미지 읽기 전용 데이터 경계 (specs/030 contracts/repository-contract.md C-1~C-8).
 *
 * - 동기·결정적. Promise·지연·난수·현재 시각 없음(C-1).
 * - 쓰기(생성·편집·삭제·액션·내보내기) 메서드는 두지 않는다(C-2).
 * - 같은 인자에는 같은 참조를 반환한다(C-3 — Table pageIndex 리셋 방지).
 * - 행위 이력 메서드는 Figma에 없으므로 자리표시도 두지 않는다(C-7).
 * - API 연동 시 Glance `size`(바이트) → `sizeMb` 변환은 구현체 책임이다(C-8). 화면은 MB 정수만 받는다.
 * 페이지는 `const repository: OpenstackImageRepository = fixtureOpenstackImageRepository` 한 줄로 주입한다(C-5).
 */
export interface OpenstackImageRepository {
  listImages(): readonly OsImage[]
  /** 미존재 ID는 throw 없이 undefined. 반환 객체는 listImages()의 요소와 동일 참조 */
  getImage(imageId: string): OsImage | undefined
}
