import { useState } from 'react'
import ClocksEventPanel from '../../features/resource-explorer/components/ClocksEventPanel'
import CollectStatusPanel from '../../features/resource-explorer/components/CollectStatusPanel'
import ContextHeader from '../../features/resource-explorer/components/ContextHeader'
import CpuOverview from '../../features/resource-explorer/components/CpuOverview'
import ExplorerTreePanel from '../../features/resource-explorer/components/ExplorerTreePanel'
import FileSystemDetail from '../../features/resource-explorer/components/FileSystemDetail'
import FileSystemOverview from '../../features/resource-explorer/components/FileSystemOverview'
import GpuDetail from '../../features/resource-explorer/components/GpuDetail'
import GpuOverview from '../../features/resource-explorer/components/GpuOverview'
import MonitoringTab from '../../features/resource-explorer/components/MonitoringTab'
import NodeGroupOverview from '../../features/resource-explorer/components/NodeGroupOverview'
import NodeOverview from '../../features/resource-explorer/components/NodeOverview'
import PcieReplayPanel from '../../features/resource-explorer/components/PcieReplayPanel'
import RoleOverview from '../../features/resource-explorer/components/RoleOverview'
import VmGpuGroupOverview from '../../features/resource-explorer/components/VmGpuGroupOverview'
import VmGpuInstanceDetail from '../../features/resource-explorer/components/VmGpuInstanceDetail'
import VmGroupOverview from '../../features/resource-explorer/components/VmGroupOverview'
import VmOverview from '../../features/resource-explorer/components/VmOverview'
import XidErrorsPanel from '../../features/resource-explorer/components/XidErrorsPanel'
import { type ExplorerTarget, resolveExplorerTarget } from '../../features/resource-explorer/model/explorerTree'
import {
  ALARM_HISTORY_FIXTURES,
  ALARM_POLICY_FIXTURES,
  CLOCKS_EVENT_FIXTURE,
  COLLECT_OVERVIEW_FIXTURE,
  CPU_ITEM_FIXTURES,
  CPU_MONITORING_SERIES,
  FILE_SYSTEM_DETAIL_FIXTURES,
  FILE_SYSTEM_ITEM_FIXTURES,
  GPU_COLLECT_STATUS_FIXTURES,
  GPU_DETAIL_FIXTURES,
  GPU_INSTANCE_DETAIL_FIXTURES,
  GPU_OVERVIEW_FIXTURE,
  INITIAL_SELECTED_ID,
  NODE_DETAIL_FIXTURES,
  NODE_SUMMARY_FIXTURES,
  PCIE_REPLAY_FIXTURE,
  ROLE_SUMMARY_FIXTURES,
  VM_ALARM_HISTORY_FIXTURES,
  VM_DETAIL_FIXTURES,
  VM_GPU_GROUP_FIXTURE,
  VM_SUMMARY_FIXTURES,
  XID_SUMMARY_FIXTURE,
} from '../../features/resource-explorer/model/fixtures'
import type { HealthCardKind, OpenPanel } from '../../features/resource-explorer/types/explorer'
import EmptyTabContent from '../../shared/components/EmptyTabContent'

/** 카드 kind → 패널 kind. 'ecc'는 XID 패널로 연다(009 spec Clarifications Q1 — 소거법 확정). */
function panelKindOf(kind: HealthCardKind): NonNullable<OpenPanel>['kind'] {
  if (kind === 'ecc') return 'xid'
  return kind
}

/**
 * 자원 탐색기 (Figma 10:44081 + 009 확장 10:46611·10:77078, specs/008·009).
 *
 * 좌측 트리 선택(selectedId)이 우측 컨텍스트를 결정하고(US1),
 * 노드 GPU 계열 화면의 상태 요약 카드가 우측 사이드패널을 연다(009 US4~US6).
 * 선택·탭·패널 상태는 URL에 반영하지 않으며, 트리 선택 변경 시 패널을 닫는다
 * (spec Clarifications·Assumptions). 상태 관리는 페이지 지역 상태뿐이다.
 */
export default function ResourceExplorerPage() {
  const [selectedId, setSelectedId] = useState(INITIAL_SELECTED_ID)
  const [openPanel, setOpenPanel] = useState<OpenPanel>(null)
  const target = resolveExplorerTarget(selectedId)

  const handleSelect = (id: string) => {
    setSelectedId(id)
    // 트리 선택 변경 시 열린 패널을 닫는다(009 FR-012).
    setOpenPanel(null)
  }

  return (
    <div className="relative flex h-full gap-4 overflow-hidden px-6 pb-6">
      <div className="shrink-0">
        <ExplorerTreePanel selectedId={selectedId} onSelect={handleSelect} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col overflow-clip rounded-md border border-gray-75 bg-white">
        {target !== null && (
          <>
            <ContextHeader title={target.title} path={target.path} />
            <div className="min-h-0 flex-1 overflow-y-auto">
              <ExplorerContent
                target={target}
                onSelectNode={handleSelect}
                onOpenPanel={(kind, scope) => setOpenPanel({ kind: panelKindOf(kind), scope })}
              />
            </div>
          </>
        )}
      </div>
      {openPanel !== null && openPanel.kind === 'collect' && (
        <CollectStatusPanel
          scope={openPanel.scope}
          overview={COLLECT_OVERVIEW_FIXTURE}
          statuses={GPU_COLLECT_STATUS_FIXTURES}
          onClose={() => setOpenPanel(null)}
        />
      )}
      {openPanel !== null && openPanel.kind === 'pcie' && (
        <PcieReplayPanel scope={openPanel.scope} data={PCIE_REPLAY_FIXTURE} onClose={() => setOpenPanel(null)} />
      )}
      {openPanel !== null && openPanel.kind === 'clocks' && (
        <ClocksEventPanel scope={openPanel.scope} data={CLOCKS_EVENT_FIXTURE} onClose={() => setOpenPanel(null)} />
      )}
      {openPanel !== null && openPanel.kind === 'xid' && (
        <XidErrorsPanel scope={openPanel.scope} summary={XID_SUMMARY_FIXTURE} onClose={() => setOpenPanel(null)} />
      )}
    </div>
  )
}

interface ExplorerContentProps {
  target: ExplorerTarget
  onSelectNode: (id: string) => void
  onOpenPanel: (kind: HealthCardKind, scope: NonNullable<OpenPanel>['scope']) => void
}

/**
 * 선택 대상 유형별 우측 콘텐츠 분기.
 * defined=false 노드는 준비 중 빈 상태를 표시한다(008 FR-029).
 */
function ExplorerContent({ target, onSelectNode, onOpenPanel }: ExplorerContentProps) {
  if (!target.defined) {
    return <EmptyTabContent />
  }
  if (target.kind === 'role') {
    const summary = ROLE_SUMMARY_FIXTURES.find((entry) => entry.roleId === target.item.id)
    if (summary !== undefined) {
      return <RoleOverview summary={summary} nodes={NODE_SUMMARY_FIXTURES} onSelectNode={onSelectNode} />
    }
  }
  if (target.kind === 'resource-group') {
    if (target.item.id === 'group-vm') {
      // 009: 가상머신 그룹 — vm fixture 집계·vm 참조 알람 스코프(FR-004)
      const vmIds = new Set(VM_SUMMARY_FIXTURES.map((vm) => vm.id))
      const alarms = VM_ALARM_HISTORY_FIXTURES.filter((alarm) => vmIds.has(alarm.nodeId))
      return (
        <VmGroupOverview
          vms={VM_SUMMARY_FIXTURES}
          alarms={alarms}
          policies={ALARM_POLICY_FIXTURES}
          onSelectVm={onSelectNode}
        />
      )
    }
    // 노드 그룹 — 소속 노드 알람만(컨텍스트 종속, 008 Clarifications)
    const nodeIds = new Set(NODE_SUMMARY_FIXTURES.map((node) => node.id))
    const alarms = ALARM_HISTORY_FIXTURES.filter((alarm) => nodeIds.has(alarm.nodeId))
    return (
      <NodeGroupOverview
        nodes={NODE_SUMMARY_FIXTURES}
        alarms={alarms}
        policies={ALARM_POLICY_FIXTURES}
        onSelectNode={onSelectNode}
      />
    )
  }
  if (target.kind === 'resource') {
    const vmDetail = VM_DETAIL_FIXTURES.find((entry) => entry.vmId === target.item.id)
    if (vmDetail !== undefined) return <VmOverview detail={vmDetail} />
    const detail = NODE_DETAIL_FIXTURES.find((entry) => entry.nodeId === target.item.id)
    if (detail !== undefined) return <NodeOverview detail={detail} />
  }
  if (target.kind === 'metric-category') {
    if (target.item.id === 'cat-cpu') {
      // CPU만 모니터링 콘텐츠가 Figma에 정의됨(10:45975) — 기타 대상은 빈 상태.
      return (
        <CpuOverview items={CPU_ITEM_FIXTURES} monitoring={<MonitoringTab series={CPU_MONITORING_SERIES} />} />
      )
    }
    if (target.item.id === 'cat-fs') {
      return <FileSystemOverview items={FILE_SYSTEM_ITEM_FIXTURES} onSelectItem={onSelectNode} />
    }
    if (target.item.id === 'cat-gpu') {
      return (
        <GpuOverview
          overview={GPU_OVERVIEW_FIXTURE}
          onOpenPanel={(kind) => onOpenPanel(kind, { type: 'category' })}
        />
      )
    }
    if (target.item.id === 'vm-gpu') {
      // 009: 가상머신 GPU 그룹 (10:46787)
      return <VmGpuGroupOverview group={VM_GPU_GROUP_FIXTURE} />
    }
  }
  if (target.kind === 'metric-item') {
    const fsDetail = FILE_SYSTEM_DETAIL_FIXTURES.find((entry) => entry.id === target.item.id)
    if (fsDetail !== undefined) return <FileSystemDetail detail={fsDetail} />
    const gpuDetail = GPU_DETAIL_FIXTURES.find((entry) => entry.id === target.item.id)
    if (gpuDetail !== undefined) {
      return (
        <GpuDetail
          detail={gpuDetail}
          onOpenPanel={(kind) => onOpenPanel(kind, { type: 'instance', gpuId: gpuDetail.id })}
        />
      )
    }
    // 009: 가상머신 GPU 인스턴스 (10:46948)
    const instanceDetail = GPU_INSTANCE_DETAIL_FIXTURES.find((entry) => entry.id === target.item.id)
    if (instanceDetail !== undefined) return <VmGpuInstanceDetail detail={instanceDetail} />
  }
  return <EmptyTabContent />
}
