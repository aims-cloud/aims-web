import { IMAGE_FIXTURES } from '../mocks/openstackImageFixtures.ts'
import type { OsImage } from '../types/openstackImage'
import type { OpenstackImageRepository } from './openstackImageRepository'

/**
 * 메모리 fixture 구현 (specs/030 contracts/repository-contract.md).
 * - `listImages`는 시드 배열 동일 참조, `getImage`는 모듈 로드 시 1회 만든 Map 조회(C-3·C-4).
 * - 미존재 ID는 throw 없이 undefined.
 * API 연동 시 이 객체를 TanStack Query 기반 구현으로 교체한다(C-5). 바이트→MB 변환도 그 구현의 책임(C-8).
 */
const IMAGE_BY_ID = new Map<string, OsImage>(IMAGE_FIXTURES.map((image) => [image.id, image]))

export const fixtureOpenstackImageRepository: OpenstackImageRepository = {
  listImages: () => IMAGE_FIXTURES,
  getImage: (imageId) => IMAGE_BY_ID.get(imageId),
}
