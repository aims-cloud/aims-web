import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useGpuClocksEventsQuery, useGpuCollectStatusQuery, useGpuPcieReplayQuery, useGpuXidErrorsQuery } from '../hooks/useResourceExplorerQueries'
import type { OpenPanel } from '../types/explorer'
import ClocksEventPanel from './ClocksEventPanel'
import CollectStatusPanel from './CollectStatusPanel'
import PcieReplayPanel from './PcieReplayPanel'
import SidePanel from './SidePanel'
import XidErrorsPanel from './XidErrorsPanel'
import { WidgetError, WidgetMessage } from './WidgetStateNotice'

interface GpuHealthPanelsProps {
  nodeId: string
  panel: NonNullable<OpenPanel>
  onClose: () => void
}

const TITLES: Record<NonNullable<OpenPanel>['kind'], string> = {
  collect: '수집 상태',
  pcie: 'PCIe Replay Counter',
  clocks: 'Clocks Event Reasons',
  xid: 'XID Errors',
}

/**
 * GPU 상태 요약 카드 → 사이드패널(009 Figma 10:77078) — E20~E24 실 API 연동(009 fixture 제거, DIFF-030 개정).
 * 패널이 열린 동안만 조회(`enabled`), 스코프 instance면 `gpuId`를 넘긴다. 로딩·오류는 패널 안에서 표시(재시도 가능).
 */
export default function GpuHealthPanels({ nodeId, panel, onClose }: GpuHealthPanelsProps) {
  const gpuId = panel.scope.type === 'instance' ? panel.scope.gpuId : null
  const collect = useWidgetQuery(useGpuCollectStatusQuery(nodeId, gpuId, panel.kind === 'collect'), explorerErrorMessage)
  const pcie = useWidgetQuery(useGpuPcieReplayQuery(nodeId, gpuId, panel.kind === 'pcie'), explorerErrorMessage)
  const clocks = useWidgetQuery(useGpuClocksEventsQuery(nodeId, gpuId, panel.kind === 'clocks'), explorerErrorMessage)
  const xid = useWidgetQuery(useGpuXidErrorsQuery(nodeId, gpuId, panel.kind === 'xid'), explorerErrorMessage)

  const current = panel.kind === 'collect' ? collect : panel.kind === 'pcie' ? pcie : panel.kind === 'clocks' ? clocks : xid
  if (current.data === undefined) {
    return (
      <SidePanel title={TITLES[panel.kind]} onClose={onClose}>
        <div className="flex flex-1 flex-col p-5">
          {current.status.isPending ? <WidgetMessage>불러오는 중</WidgetMessage> : <WidgetError status={current.status} fill />}
        </div>
      </SidePanel>
    )
  }
  if (panel.kind === 'collect' && collect.data !== undefined) {
    return <CollectStatusPanel scope={panel.scope} overview={collect.data.overview} statuses={collect.data.statuses} onClose={onClose} />
  }
  if (panel.kind === 'pcie' && pcie.data !== undefined) return <PcieReplayPanel scope={panel.scope} data={pcie.data} onClose={onClose} />
  if (panel.kind === 'clocks' && clocks.data !== undefined) return <ClocksEventPanel scope={panel.scope} data={clocks.data} onClose={onClose} />
  if (xid.data !== undefined) return <XidErrorsPanel scope={panel.scope} summary={xid.data} onClose={onClose} />
  return null
}
