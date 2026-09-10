import { useState } from 'react'
import TopologyCreateModal from '../../features/network-topology/components/TopologyCreateModal'
import TopologyTable from '../../features/network-topology/components/TopologyTable'
import TopologyToolbar from '../../features/network-topology/components/TopologyToolbar'
import TopologyViewerModal from '../../features/network-topology/components/TopologyViewerModal'
import { useTopologyList } from '../../features/network-topology/hooks/useTopologyList'
import type { TopologyCreateInput, TopologyView } from '../../features/network-topology/types/topology'

/**
 * 네트워크 > 토폴로지 관리 (Figma 1:33659·1:38670·1:38727, specs/004-network-topology).
 *
 * - breadcrumb·타이틀은 라우트 handle을 통해 AppLayout이 MainContent 슬롯에 렌더한다.
 * - 데이터는 mock fixture 기반 세션 상태다 — 백엔드 호출 없음(FR-021).
 * - 생성 결과는 세션 내 목록에만 반영되고 새로고침 시 초기화된다(FR-019).
 */
export default function NetworkTopologyPage() {
  const { topologies, addTopology, refresh } = useTopologyList()
  const [globalFilter, setGlobalFilter] = useState('')
  const [selectedTopology, setSelectedTopology] = useState<TopologyView | null>(null)
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  const handleCreateTopology = (input: TopologyCreateInput) => {
    addTopology(input)
    setIsCreateOpen(false)
  }

  return (
    // Table은 가상 스크롤 구조라 높이가 정해진 컨테이너를 요구한다 —
    // 페이지를 콘텐츠 영역 높이에 채우고(grid 셀 stretch) 행 영역이
    // 남은 공간을 차지하게 한다(Figma 1:33659 — 페이징 바 하단 배치).
    <div className="flex h-full flex-col gap-4 px-6 pb-6">
      <TopologyToolbar
        onClickCreate={() => setIsCreateOpen(true)}
        onSearch={setGlobalFilter}
        onRefresh={refresh}
      />
      <div className="grid min-h-0 flex-1">
        <TopologyTable
          topologies={topologies}
          globalFilter={globalFilter}
          onSelectTopology={setSelectedTopology}
        />
      </div>
      <TopologyCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={handleCreateTopology}
      />
      <TopologyViewerModal topology={selectedTopology} onClose={() => setSelectedTopology(null)} />
    </div>
  )
}
