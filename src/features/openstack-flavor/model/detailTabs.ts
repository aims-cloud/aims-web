import type { OsFlavorDetailTabDefinition, OsFlavorDetailTabId } from '../types/openstackFlavor'

/**
 * 하단 상세 영역 탭 모델 (specs/029 data-model.md §1.3, Figma 609:12424 `탭_small_세트`).
 * 순서·라벨은 Figma 원문. definition은 spec 「Figma 화면 상태 인벤토리」의 판독 결과다.
 */
export interface OsFlavorDetailTab {
  id: OsFlavorDetailTabId
  label: string
  definition: OsFlavorDetailTabDefinition
  figmaNode: string
}

export const LIST_PANEL_TABS: readonly OsFlavorDetailTab[] = [
  { id: 'detail', label: '상세', definition: 'defined', figmaNode: '609:11586' },
  { id: 'history', label: '행위 이력', definition: 'headerOnly', figmaNode: '609:12655' },
]

/** 별도 상세 페이지(Figma 609:14313)는 상세 정보가 카드로 올라가므로 행위 이력 탭 하나만 남는다. */
export const DETAIL_PAGE_TABS: readonly OsFlavorDetailTab[] = LIST_PANEL_TABS.filter((tab) => tab.id !== 'detail')

/** 행위 이력 표 컬럼 라벨 — Figma 609:13598 순서. 타입으로 고정해 API 연동 시 데이터만 연결한다(FR-043). */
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
