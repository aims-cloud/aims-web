import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import type { OpenstackImageRepository } from '../repository/openstackImageRepository'
import type { OsImage } from '../types/openstackImage'
import { buildImageDetailItems, type RenderImageStatus } from './imageDetailItems.ts'

/**
 * 목록·하단 패널·상세 페이지가 공유하는 하나의 이미지 화면 모델 (specs/030 research R-14, data-model §6).
 * 하단 패널과 상세 페이지는 이 모델만 받는다 — 다른 행을 선택했을 때 이전 상세가 남거나
 * 목록과 다른 이미지의 값이 섞이는 오류를 이 한 곳에서 막는다(FR-031·051).
 * 미존재 ID는 null — 상세 페이지의 "찾을 수 없음" 분기(FR-042). 행위 이력 필드는 없다(D-6).
 * `renderStatus`는 components/ImageStatusBadge의 `renderImageStatus`(목록 셀과 동일 컴포넌트)를 넘긴다.
 */
export interface OsImageScreenModel {
  /** listImages()의 요소와 동일 참조 */
  image: OsImage
  detailItems: KeyValueItem[]
}

export function selectImageScreenModel(
  repository: OpenstackImageRepository,
  imageId: string,
  renderStatus: RenderImageStatus,
): OsImageScreenModel | null {
  const image = repository.getImage(imageId)
  if (image === undefined) return null
  return { image, detailItems: buildImageDetailItems(image, renderStatus) }
}
