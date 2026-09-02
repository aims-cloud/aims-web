import type { NodeSummaryViewModel, RoleSummaryViewModel } from '../types/explorer'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import iconError from '../assets/card-error.svg'
import iconMember from '../assets/card-member.svg'
import iconNodeCube from '../assets/card-node-cube.svg'
import iconPending from '../assets/card-pending.svg'
import iconRunning from '../assets/card-running.svg'
import iconStop from '../assets/card-stop.svg'
import iconVm from '../assets/card-vm.svg'
import iconZone from '../assets/card-zone.svg'
import MetricCard from './MetricCard'
import NodeListSection from './NodeListSection'
import SectionCard from './SectionCard'

interface RoleOverviewProps {
  summary: RoleSummaryViewModel
  nodes: NodeSummaryViewModel[]
  onSelectNode: (id: string) => void
}

/**
 * 역할 화면 (Figma 10:44313) — 탭 없음(FR-009).
 * "노드 상태"·"가상머신 상태" 카드는 내부 차트가 Figma에서 hidden이라
 * 헤더만 있는 빈 카드로 표시한다(FR-028).
 */
export default function RoleOverview({ summary, nodes, onSelectNode }: RoleOverviewProps) {
  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconMember} alt="" className="size-5" />} label="멤버 수" value={summary.memberCount} />
        <MetricCard icon={<img src={iconZone} alt="" className="size-5" />} label="배포영역 수" value={summary.zoneCount} />
        <MetricCard icon={<img src={iconNodeCube} alt="" className="size-5" />} label="노드 수" value={summary.nodeCount} />
        <MetricCard icon={<img src={iconVm} alt="" className="size-5" />} label="가상머신 수" value={summary.vmCount} />
      </div>
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconRunning} alt="" className="size-5" />} label="Running" value={summary.runningCount} />
        <MetricCard icon={<img src={iconPending} alt="" className="size-5" />} label="Pending" value={summary.pendingCount} />
        <MetricCard icon={<img src={iconStop} alt="" className="size-5" />} label="Stop" value={summary.stopCount} />
        <MetricCard icon={<img src={iconError} alt="" className="size-5" />} label="Error" value={summary.errorCount} />
      </div>
      <div className="flex gap-3">
        <div className="min-w-0 flex-1">
          <SectionCard title="노드 상태">
            <EmptyTabContent />
          </SectionCard>
        </div>
        <div className="min-w-0 flex-1">
          <SectionCard title="가상머신 상태">
            <EmptyTabContent />
          </SectionCard>
        </div>
      </div>
      <NodeListSection title="배포영역" nodes={nodes} onSelectNode={onSelectNode} />
    </div>
  )
}
