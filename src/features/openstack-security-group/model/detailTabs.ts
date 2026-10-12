import type { OsSecurityGroupDetailTabId } from '../types/openstackSecurityGroup'

/**
 * 하단 상세 영역 탭 모델·컬럼 라벨 (specs/031 data-model.md §1.5·§3, Figma `탭_small_세트`).
 * 순서·라벨은 Figma 원문. 규칙 표의 "배포 영역"은 목록과 같은 "배포영역"으로 통일한다(SG-DIFF-002).
 */
export interface OsSecurityGroupDetailTab {
  id: OsSecurityGroupDetailTabId
  label: string
  figmaNode: string
}

export const LIST_PANEL_TABS: readonly OsSecurityGroupDetailTab[] = [
  { id: 'detail', label: '상세', figmaNode: '611:21873' },
  { id: 'rules', label: '보안 그룹 규칙', figmaNode: '611:22384' },
  { id: 'history', label: '행위 이력', figmaNode: '611:23143' },
]

/** 별도 상세 페이지(Figma 611:23962)는 상세 정보가 카드로 올라가므로 규칙·행위 이력 2개(기본 규칙). */
export const DETAIL_PAGE_TABS: readonly OsSecurityGroupDetailTab[] = LIST_PANEL_TABS.filter((tab) => tab.id !== 'detail')

export const SECURITY_GROUP_COLUMN_LABELS = ['배포영역', '보안 그룹명', '설명'] as const

export const RULE_COLUMN_LABELS = [
  '배포영역',
  'Direction',
  'Ether Type',
  'IP Protocol',
  'Port Range',
  'Remote IP Prefix',
  'Remote Security Group',
] as const

/** 행위 이력 표 컬럼 라벨 — Figma 611:23143 순서(029와 동일 9종). */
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
