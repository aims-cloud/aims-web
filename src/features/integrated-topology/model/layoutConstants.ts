/**
 * 배치 상수 (specs/024-integrated-topology/data-model.md §4, contracts/ui-contract.md §5).
 * 좌표는 데이터에서만 계산하며 캡처 좌표를 하드코딩하지 않는다(FR-026).
 */
export const NODE_WIDTH = 200
export const NODE_HEIGHT = 56
export const META_LINE_HEIGHT = 18

export const CARD_WIDTH = 260
export const CARD_HEADER_HEIGHT = 56
export const SUBNET_ROW_HEIGHT = 24
export const PORT_ROW_HEIGHT = 32
export const VM_ROW_HEIGHT = 32
/** 카드 내부 최대 표시 행 — 초과 시 내부 스크롤(수백 포트에서 배치 붕괴 방지). */
export const CARD_MAX_ROWS = 8
export const CARD_BODY_PADDING = 8

export const SIBLING_GAP = 24
export const ROW_GAP = 72
export const LAYER_GAP = 80
export const LAYER_LABEL_HEIGHT = 28

export const GROUP_PADDING = 16
export const GROUP_HEADER_HEIGHT = 32

export const CANVAS_PADDING = 24

export const MIN_SCALE = 0.25
export const MAX_SCALE = 2
export const ZOOM_STEP = 1.2
