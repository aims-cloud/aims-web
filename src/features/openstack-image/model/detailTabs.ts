import type { OsImageDetailTabId } from '../types/openstackImage'

/**
 * 하단 상세 영역 탭 모델 (specs/030 data-model.md §1.2, Figma 611:20293 `탭_small_세트`).
 * Figma 섹션에 행위 이력 탭이 없으므로 "상세" 하나뿐이다(spec DIFF-005, plan D-6).
 * 탭이 하나여도 Figma가 탭 컴포넌트(주황 밑줄)를 쓰므로 Tabs로 그린다(R-01).
 */
export interface OsImageDetailTab {
  id: OsImageDetailTabId
  label: string
  figmaNode: string
}

export const LIST_PANEL_TABS: readonly OsImageDetailTab[] = [{ id: 'detail', label: '상세', figmaNode: '611:19612' }]
