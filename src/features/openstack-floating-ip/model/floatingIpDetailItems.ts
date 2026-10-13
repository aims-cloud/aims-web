import { createElement, type ReactNode } from 'react'
import type { KeyValueItem } from '../../../shared/components/KeyValueTable'
import type { OsFloatingIp, OsFloatingIpStatus } from '../types/openstackFloatingIp'
import { textOrDash } from './openstackFloatingIpPresentation.ts'

/**
 * 하단 상세 탭·상세 정보 카드 공용 항목 빌더 (Figma 611:25251 / 611:26683, specs/032 data-model.md §2, research R-10).
 * KeyValueTable이 2개씩 한 행에 놓으므로 좌·우 교대 순서로 7개(4행). 홀수라 마지막 설명 행은 `fullWidthLastRow`로 전폭.
 * 목록 셀과 같은 `textOrDash`·상태 렌더 함수를 써서 값·표기가 어긋나지 않는다(FR-031·032).
 * 상태 Badge는 model 계층이 .tsx·@innogrid/ui 컴포넌트를 import하면 node 테스트 러너가 로드할 수 없으므로
 * 렌더 함수로 주입받는다 — 페이지는 components/renderFloatingIpStatus를 넘겨 목록 셀과 같은 컴포넌트를 쓴다(030 선례).
 * 라벨 "Fixed IP"는 상세 화면 Figma 원문(목록은 "Fixed 주소", FIP-DIFF-003). Figma ID "-"는 자리표시자(FIP-DIFF-001).
 */
export const FLOATING_IP_DETAIL_LABELS = ['배포영역', 'ID', 'IP 주소', '상태', 'Fixed IP', 'Pool', '설명'] as const

export type RenderFloatingIpStatus = (status: OsFloatingIpStatus) => ReactNode

function truncated(text: string) {
  // 긴 설명은 KeyValueTable 값 셀이 truncate하므로 title로 전체를 노출한다
  return createElement('span', { title: text, className: 'block truncate' }, text)
}

export function buildFloatingIpDetailItems(floatingIp: OsFloatingIp, renderStatus: RenderFloatingIpStatus): KeyValueItem[] {
  return [
    { label: FLOATING_IP_DETAIL_LABELS[0], value: floatingIp.deploymentZone },
    { label: FLOATING_IP_DETAIL_LABELS[1], value: floatingIp.id },
    { label: FLOATING_IP_DETAIL_LABELS[2], value: floatingIp.ipAddress },
    { label: FLOATING_IP_DETAIL_LABELS[3], value: renderStatus(floatingIp.status) },
    { label: FLOATING_IP_DETAIL_LABELS[4], value: textOrDash(floatingIp.fixedIpAddress) },
    { label: FLOATING_IP_DETAIL_LABELS[5], value: floatingIp.pool },
    { label: FLOATING_IP_DETAIL_LABELS[6], value: truncated(textOrDash(floatingIp.description)) },
  ]
}
