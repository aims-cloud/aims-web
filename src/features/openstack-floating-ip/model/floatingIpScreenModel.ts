import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import type { OpenstackFloatingIpRepository } from '../repository/openstackFloatingIpRepository'
import type { OsFloatingIp, OsFloatingIpHistory } from '../types/openstackFloatingIp'
import { buildFloatingIpDetailItems, type RenderFloatingIpStatus } from './floatingIpDetailItems.ts'

/**
 * 목록·하단 패널·상세 페이지가 공유하는 하나의 유동 IP 화면 모델 (specs/032 research R-15, data-model §7, plan D-9).
 * 하단 패널과 상세 페이지는 이 모델만 받는다 — 이력을 셀렉터가 ID로 조회해 묶으므로
 * (a) 목록과 상세의 IP 주소·Fixed·상태가 어긋나거나 (b) 다른 유동 IP를 선택했는데 이전 이력이 남는 오류를
 * 이 한 곳에서 막는다(FR-061). 미존재 ID는 null — 상세 페이지의 "존재하지 않는 유동 IP" 분기(FR-052).
 */
export interface OsFloatingIpScreenModel {
  /** listFloatingIps()의 요소와 동일 참조 */
  floatingIp: OsFloatingIp
  detailItems: KeyValueItem[]
  /** targetId === floatingIp.id */
  histories: readonly OsFloatingIpHistory[]
}

export function selectFloatingIpScreenModel(
  repository: OpenstackFloatingIpRepository,
  floatingIpId: string,
  renderStatus: RenderFloatingIpStatus,
): OsFloatingIpScreenModel | null {
  const floatingIp = repository.getFloatingIp(floatingIpId)
  if (floatingIp === undefined) return null
  return {
    floatingIp,
    detailItems: buildFloatingIpDetailItems(floatingIp, renderStatus),
    histories: repository.listHistories(floatingIp.id),
  }
}
