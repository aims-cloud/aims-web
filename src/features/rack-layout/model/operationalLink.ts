import type { RackDevice } from '../types/rackLayout'

/**
 * 센서·알람 ↔ 장비 연결 키 (specs/019 Phase 3, contracts/operational-data-contract.md §3.1).
 *
 * RACK-LAYOUT-API-UI-DIFF-033
 * - 화면 요구: 장비 단계에 온도·소비 전력·활성 알람(FR-057·060).
 * - API 계약: layout 은 `unitId`·`bmcEndpointId`, 노드 최근값(`/scheduler/nodes/{nodeId}`)과
 *   알람 이력(`resourceType=node&resourceId`)은 `nodeId` 기준이며 **둘을 잇는 대응이 어떤 문서에도 없다**.
 * - 결정: 서버가 layout 에 명시적 키(`nodeId` 또는 `resourceId`)를 주기 전까지 연결을 만들지 않는다.
 *   `bmcEndpointId`·`hostName`·`assetName` 문자열 정규화로 nodeId 를 추정하는 것은 금지한다(FR-060·063).
 *   제공되면 DTO·mapper 에 optional 필드를 받고 아래 상수만 바꾼다.
 */
export type OperationalLinkSource = 'none' | 'layout.nodeId'

export const OPERATIONAL_LINK_SOURCE: OperationalLinkSource = 'none'

/** 연결 키가 없으면 항상 null — 호출자는 섹션을 `not-linked` 로 둔다. */
export function resolveNodeId(device: RackDevice): string | null {
  void device // 연결 키 제공 전에는 어떤 필드도 읽지 않는다(추정 금지)
  return null
}
