import { useMemo } from 'react'
import { createTreeAdapter, Tree } from '@innogrid/ui'
import type { OptimizationResourceNode } from '../types/resourceOptimization'

interface ResourceClassificationTreeProps {
  nodes: OptimizationResourceNode[]
  selectedId: string
  onSelect: (id: string) => void
}

/**
 * 좌측 분류 트리 (Figma 13:121602 — specs/018 US2, ExplorerTreePanel 선례).
 * - selectMode 'leaf-only': 그룹 노드는 펼치기/접기만(FR-004) — Tree가 선택을 차단
 * - 진단 결과 없는 leaf는 onChangeSelect 가드로 무시한다(설치 Tree에 노드
 *   disabled prop이 없다 — research R-3b)
 * - 검색(일치+조상 필터·empty UX)은 Tree 내장. placeholder의 Figma
 *   "플레이스 홀더"는 디자인 잔여 문구로 판정(Clarifications).
 */
export default function ResourceClassificationTree({
  nodes,
  selectedId,
  onSelect,
}: ResourceClassificationTreeProps) {
  const adapter = useMemo(
    () =>
      createTreeAdapter<OptimizationResourceNode>({
        id: 'id',
        label: 'label',
        parentId: 'parentId',
        metadata: (item) => item,
      }),
    [],
  )
  const diagnosableIds = useMemo(
    () => new Set(nodes.filter((node) => node.diagnosable).map((node) => node.id)),
    [nodes],
  )

  return (
    <Tree
      adapter={adapter}
      data={nodes}
      title="분류"
      selectedId={selectedId}
      onChangeSelect={(id) => {
        // 재클릭 해제(null)·진단 없는 leaf는 무시 — 우측은 항상 진단 대상을 가진다(FR-004)
        if (id !== null && diagnosableIds.has(id)) onSelect(id)
      }}
      config={{
        selectMode: 'leaf-only',
        autoCollapseOthers: false,
        defaultExpandDepth: 10,
        searchPlaceholder: '검색어를 입력해주세요.',
      }}
      customSize={{ width: 296, height: '100%' }}
    />
  )
}
