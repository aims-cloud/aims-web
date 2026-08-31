import { Modal } from '@innogrid/ui'
import type { TopologyView } from '../types/topology'
import TopologyGraph from './TopologyGraph'

interface TopologyViewerModalProps {
  /** null이면 닫힌 상태. */
  topology: TopologyView | null
  onClose: () => void
}

/**
 * 토폴로지 상세 뷰어 모달 (Figma 1:38727).
 * 하단 액션 버튼 없이 구성 그래프만 표시한다(FR-011). `action`을 넘기지
 * 않으면 Modal이 액션 영역을 렌더하지 않는다(MDL-LAYOUT-ACTIONS).
 */
export default function TopologyViewerModal({ topology, onClose }: TopologyViewerModalProps) {
  return (
    <Modal
      isOpen={topology !== null}
      title={topology?.name}
      size={{ width: 1000 }}
      onRequestClose={onClose}
    >
      <div className="flex h-[545px] items-center justify-center">
        {topology !== null && (
          <TopologyGraph
            nodes={topology.nodes}
            links={topology.links}
            topologyName={topology.name}
          />
        )}
      </div>
    </Modal>
  )
}
