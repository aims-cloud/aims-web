import type { OsFloatingIpDetailTabId } from '../types/openstackFloatingIp'

/**
 * 하단 상세 영역 탭 모델·컬럼 라벨 (specs/032 data-model.md §1.4·§3, Figma `탭_small_세트`).
 * 순서·라벨은 Figma 원문. 목록 "Fixed 주소"와 상세 "Fixed IP"는 각 화면 원문을 유지한다(FIP-DIFF-003, clarify 확정).
 */
export interface OsFloatingIpDetailTab {
  id: OsFloatingIpDetailTabId
  label: string
  figmaNode: string
}

export const LIST_PANEL_TABS: readonly OsFloatingIpDetailTab[] = [
  { id: 'detail', label: '상세', figmaNode: '611:25251' },
  { id: 'history', label: '행위 이력', figmaNode: '611:25903' },
]

/** 별도 상세 페이지(Figma 611:26683)는 상세 정보가 카드로 올라가므로 행위 이력 1개. */
export const DETAIL_PAGE_TABS: readonly OsFloatingIpDetailTab[] = LIST_PANEL_TABS.filter((tab) => tab.id !== 'detail')

export const FLOATING_IP_COLUMN_LABELS = ['배포영역', 'Pool', 'IP 주소', 'Fixed 주소', '상태'] as const

/** 행위 이력 표 컬럼 라벨 — Figma 611:25903 순서(028~031과 동일 9종). */
export const HISTORY_COLUMN_LABELS = [
  '사용자',
  '접속 IP',
  '작업',
  '내용',
  '결과',
  '설명',
  '생성 일시',
  '완료 일시',
  '상세보기',
] as const
