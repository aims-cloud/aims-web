import { Tabs } from '@innogrid/ui'
import type {
  AlarmHistoryViewModel,
  AlarmPolicyViewModel,
  NodeSummaryViewModel,
} from '../types/explorer'
import iconError from '../assets/card-error.svg'
import iconNodeCount from '../assets/card-node-count.svg'
import iconRunning from '../assets/card-running.svg'
import iconStop from '../assets/card-stop.svg'
import AlarmHistoryTab from './AlarmHistoryTab'
import MetricCard from './MetricCard'
import NodeListSection from './NodeListSection'
import NodeTopFive from './NodeTopFive'

interface NodeGroupOverviewProps {
  nodes: NodeSummaryViewModel[]
  /** 그룹 소속 노드의 알람만 — 컨텍스트 종속(spec Clarifications) */
  alarms: AlarmHistoryViewModel[]
  policies: AlarmPolicyViewModel[]
  onSelectNode: (id: string) => void
}

interface OverviewTabProps {
  nodes: NodeSummaryViewModel[]
  onSelectNode: (id: string) => void
}

/** 개요 탭 콘텐츠 — 상태 카드 4종(fixture 집계, FR-010) + Top 5 + 노드 목록 */
function OverviewTab({ nodes, onSelectNode }: OverviewTabProps) {
  const runningCount = nodes.filter((node) => node.status === 'running').length
  const stopCount = nodes.filter((node) => node.status === 'stop').length
  const errorCount = nodes.filter((node) => node.status === 'error').length

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard
          icon={<img src={iconNodeCount} alt="" className="size-5" />}
          label="노드 수"
          value={nodes.length}
        />
        <MetricCard
          icon={<img src={iconRunning} alt="" className="size-5" />}
          label="Running"
          value={runningCount}
        />
        <MetricCard
          icon={<img src={iconStop} alt="" className="size-5" />}
          label="Stop"
          value={stopCount}
        />
        <MetricCard
          icon={<img src={iconError} alt="" className="size-5" />}
          label="Error"
          value={errorCount}
        />
      </div>
      <NodeTopFive nodes={nodes} />
      <NodeListSection title="노드 목록" nodes={nodes} onSelectNode={onSelectNode} />
    </div>
  )
}

/** 노드 그룹 화면 (Figma 10:44082·10:44565·10:46097·10:46335) — 탭 [개요·알람](FR-009) */
export default function NodeGroupOverview({
  nodes,
  alarms,
  policies,
  onSelectNode,
}: NodeGroupOverviewProps) {
  return (
    <Tabs
      labels={['개요', '알람']}
      components={[
        <OverviewTab key="overview" nodes={nodes} onSelectNode={onSelectNode} />,
        <AlarmHistoryTab key="alarm" items={alarms} policies={policies} />,
      ]}
    />
  )
}
