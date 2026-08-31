/**
 * 화면 표시용 ViewModel (specs/004-network-topology/data-model.md).
 * 실제 API 계약이 아니다 — 백엔드 연동 시 별도의 API 타입과 매핑 계층을 정의한다.
 */

/** Figma 뷰어 모달(1:38727)의 노드 유형 5종. assets/의 동명 아이콘과 1:1 매핑된다. */
export type TopologyNodeType = 'instance' | 'db' | 'network-external' | 'node' | 'server'

export interface TopologyNodeView {
  id: string
  type: TopologyNodeType
  /** 노드 하단 라벨. null이면 미표시 (Figma에서는 external 노드만 라벨을 가진다). */
  label: string | null
  /** 그래프 영역 좌상단 기준 고정 px 좌표. 자동 배치는 범위 제외다(FR-013). */
  position: { x: number; y: number }
}

export interface TopologyLinkView {
  id: string
  sourceId: string
  targetId: string
}

export interface TopologyView {
  id: string
  name: string
  /** 배경화면 파일명. null이면 목록 셀에 '-' 표시. */
  backgroundFileName: string | null
  description: string | null
  /** 'YYYY-MM-DD HH:mm:ss' 표시 문자열 (Figma 표기 그대로). */
  createdAt: string
  nodes: TopologyNodeView[]
  links: TopologyLinkView[]
}

/** 생성 모달 확정 시 전달되는 입력값. 필수 검증(FR-016)을 통과한 상태로만 전달된다. */
export interface TopologyCreateInput {
  name: string
  backgroundFile: File
  description: string
}
