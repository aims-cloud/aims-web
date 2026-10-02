import type { OsDetailTabDefinition, OsDetailTabId } from '../types/openstackServer'

/**
 * 하단 상세 영역 탭 모델 (specs/028 data-model.md §3, Figma 608:181520 `탭_small_세트`).
 * 순서·라벨은 Figma 원문. definition은 spec 「Figma 화면 상태 인벤토리」의 판독 결과다.
 */
export interface OsDetailTab {
  id: OsDetailTabId
  label: string
  definition: OsDetailTabDefinition
  /** Row 클릭 프레임 노드. 로그 탭은 프레임이 없다. */
  figmaNode: string | null
}

export const LIST_PANEL_TABS: readonly OsDetailTab[] = [
  { id: 'detail', label: '상세', definition: 'defined', figmaNode: '608:181339' },
  { id: 'volume', label: '볼륨', definition: 'defined', figmaNode: '608:182667' },
  { id: 'partition', label: '파티션', definition: 'headerOnly', figmaNode: '608:185518' },
  { id: 'log', label: '로그', definition: 'noticeOnly', figmaNode: null },
  { id: 'actionLog', label: '액션 로그', definition: 'headerOnly', figmaNode: '608:186793' },
  { id: 'alarm', label: '알람', definition: 'headerOnly', figmaNode: '608:189601' },
  { id: 'tag', label: '가상서버 태그', definition: 'headerOnly', figmaNode: '608:190850' },
  { id: 'history', label: '행위 이력', definition: 'headerOnly', figmaNode: '608:192088' },
  { id: 'console', label: '콘솔', definition: 'defined', figmaNode: '608:194566' },
]

/** 상세 페이지(Figma 608:195830)는 상세 정보가 카드로 올라가므로 상세 탭을 제외한 8개. 기본 활성은 볼륨. */
export const DETAIL_PAGE_TABS: readonly OsDetailTab[] = LIST_PANEL_TABS.filter((tab) => tab.id !== 'detail')

export function tabIndexOf(tabs: readonly OsDetailTab[], id: OsDetailTabId): number {
  return tabs.findIndex((tab) => tab.id === id)
}
