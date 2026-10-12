import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import type { OpenstackFlavorRepository } from '../repository/openstackFlavorRepository'
import type { OsFlavor, OsFlavorHistory } from '../types/openstackFlavor'
import { buildFlavorDetailItems } from './flavorDetailItems.ts'

/**
 * 목록·하단 패널·상세 페이지가 공유하는 하나의 사양 화면 모델 (specs/029 research R-14, data-model §6).
 * 하단 패널과 상세 페이지는 이 모델만 받는다 — 다른 행을 선택했을 때 이전 상세가 남거나
 * 목록과 다른 사양의 값이 섞이는 오류를 이 한 곳에서 막는다(FR-031·061).
 * 미존재 ID는 null — 상세 페이지의 "찾을 수 없음" 분기(FR-052).
 */
export interface OsFlavorScreenModel {
  /** listFlavors()의 요소와 동일 참조 */
  flavor: OsFlavor
  detailItems: KeyValueItem[]
  /** 이 단계에서는 항상 빈 배열(C-7) */
  histories: readonly OsFlavorHistory[]
}

export function selectFlavorScreenModel(
  repository: OpenstackFlavorRepository,
  flavorId: string,
): OsFlavorScreenModel | null {
  const flavor = repository.getFlavor(flavorId)
  if (flavor === undefined) return null
  return {
    flavor,
    detailItems: buildFlavorDetailItems(flavor),
    histories: repository.listHistories(flavorId),
  }
}
