import { Tabs } from '@innogrid/ui'
import type {
  AlarmHistoryViewModel,
  AlarmPolicyViewModel,
  VmSummaryViewModel,
} from '../types/explorer'
import iconError from '../assets/card-error.svg'
import iconRunning from '../assets/card-running.svg'
import iconStop from '../assets/card-stop.svg'
import iconVm from '../assets/card-vm.svg'
import AlarmHistoryTab from './AlarmHistoryTab'
import MetricCard from './MetricCard'
import NodeListSection from './NodeListSection'
import NodeTopFive from './NodeTopFive'

interface VmGroupOverviewProps {
  vms: VmSummaryViewModel[]
  /** 그룹 소속 vm 참조 알람만(컨텍스트 종속) */
  alarms: AlarmHistoryViewModel[]
  policies: AlarmPolicyViewModel[]
  onSelectVm: (id: string) => void
}

interface OverviewTabProps {
  vms: VmSummaryViewModel[]
  onSelectVm: (id: string) => void
}

/**
 * 개요 탭 — 상태 카드 4종(가상머신 수=fixture 집계) + Top 5 + 목록.
 * Figma(10:47114)의 "노드 Top 5/노드 목록" 표기는 컴포넌트 재사용 잔재(오기)로 판단해
 * 가상머신 기준 제목·데이터를 쓴다(009 spec Clarifications Q2).
 */
function OverviewTab({ vms, onSelectVm }: OverviewTabProps) {
  const runningCount = vms.filter((vm) => vm.status === 'running').length
  const stopCount = vms.filter((vm) => vm.status === 'stop').length
  const errorCount = vms.filter((vm) => vm.status === 'error').length

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconVm} alt="" className="size-5" />} label="가상머신 수" value={vms.length} />
        <MetricCard icon={<img src={iconRunning} alt="" className="size-5" />} label="Running" value={runningCount} />
        <MetricCard icon={<img src={iconStop} alt="" className="size-5" />} label="Stop" value={stopCount} />
        <MetricCard icon={<img src={iconError} alt="" className="size-5" />} label="Error" value={errorCount} />
      </div>
      <NodeTopFive nodes={vms} title="가상머신 Top 5" />
      <NodeListSection title="가상머신 목록" nodes={vms} onSelectNode={onSelectVm} />
    </div>
  )
}

/** 가상머신 그룹 화면 (Figma 10:47114) — 탭 [개요·알람](009 FR-004) */
export default function VmGroupOverview({ vms, alarms, policies, onSelectVm }: VmGroupOverviewProps) {
  return (
    <Tabs
      labels={['개요', '알람']}
      components={[
        <OverviewTab key="overview" vms={vms} onSelectVm={onSelectVm} />,
        <AlarmHistoryTab key="alarm" items={alarms} policies={policies} />,
      ]}
    />
  )
}
