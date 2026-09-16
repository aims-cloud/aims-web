import type { ReactNode } from 'react'
import { Badge, Skeleton } from '@innogrid/ui'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { explorerErrorMessage, GPU_TREND_METRICS } from '../api/resourceExplorerQueries'
import { useGpuDeviceHealthQuery, useGpuDeviceInfoQuery, useGpuDeviceSummaryQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerSelection, ExplorerTab } from '../model/explorerSelection'
import { EMPTY_VALUE, displayText, formatDateTime, formatGb, formatPercent, formatUnit } from '../model/explorerFormat'
import type { HealthCardKind } from '../types/explorer'
import iconFan from '../assets/card-fan.svg'
import iconPie from '../assets/card-pie.svg'
import iconPower from '../assets/card-power.svg'
import iconTemperature from '../assets/card-temperature.svg'
import iconUtilization from '../assets/card-utilization.svg'
import iconVram from '../assets/card-vram.svg'
import ExplorerTabs from './ExplorerTabs'
import MonitoringTab from './MonitoringTab'
import GpuHealthSummary from './GpuHealthSummary'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import { StaleBadge, WidgetError } from './WidgetStateNotice'

type DeviceSelection = Extract<ExplorerSelection, { kind: 'gpuDevice' }>

const icon = (src: string) => <img src={src} alt="" className="size-5" />
const value = (text: string, pending: boolean): ReactNode => (pending ? <Skeleton width={80} height={39} borderRadius={4} /> : text)

/**
 * 개요 탭 — 카드 6 + 상태 요약 + GPU 정보 (Figma 10:45695).
 * RESOURCE-EXPLORER-API-UI-DIFF-022·023: `gpu/devices/{id}/summary`·`/health`·`/info` 1:1, collectStatus 원값 칩.
 */
function OverviewTab({ selection, onOpenPanel }: { selection: DeviceSelection; onOpenPanel?: (kind: HealthCardKind) => void }) {
  const summary = useWidgetQuery(useGpuDeviceSummaryQuery(selection.nodeId, selection.gpuId, true), explorerErrorMessage)
  const health = useWidgetQuery(useGpuDeviceHealthQuery(selection.nodeId, selection.gpuId, true), explorerErrorMessage)
  const info = useWidgetQuery(useGpuDeviceInfoQuery(selection.nodeId, selection.gpuId, true), explorerErrorMessage)
  const s = summary.data
  const pending = summary.status.isPending

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center gap-2">
        <StaleBadge status={summary.status} />
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={icon(iconUtilization)} label="GPU Utilization" value={value(formatPercent(s?.utilizationPercent), pending)} />
        <MetricCard icon={icon(iconVram)} label="VRAM Utilization" value={value(formatPercent(s?.vramPercent), pending)} />
        <MetricCard icon={icon(iconPie)} label="VRAM Used / Total" value={value(`${formatGb(s?.vramUsedGb)} / ${formatGb(s?.vramTotalGb)}`, pending)} />
      </div>
      <div className="flex gap-3">
        <MetricCard icon={icon(iconPower)} label="GPU Power Usage" value={value(formatUnit(s?.powerW, 'W'), pending)} />
        <MetricCard icon={icon(iconTemperature)} label="GPU Temperature" value={value(formatUnit(s?.temperatureC, '℃'), pending)} />
        <MetricCard icon={icon(iconFan)} label="Fan Speed" value={value(formatPercent(s?.fanSpeedPercent), pending)} />
      </div>
      {health.data !== undefined ? (
        <GpuHealthSummary health={health.data} onOpenPanel={onOpenPanel} status={health.status} />
      ) : (
        <SectionCard title="상태 요약" headerRight={<StaleBadge status={health.status} />}>
          <div className="p-5">{health.status.isPending ? <Skeleton height={72} borderRadius={6} /> : <WidgetError status={health.status} />}</div>
        </SectionCard>
      )}
      {/* Figma(10:45695)의 섹션 제목 "File system 정보"는 오기로 판단해 "GPU 정보"로 표시한다(spec Assumptions). */}
      <SectionCard title="GPU 정보" headerRight={<StaleBadge status={info.status} />}>
        <div className="p-5">
          {info.status.isError && !info.status.hasData ? (
            <WidgetError status={info.status} />
          ) : (
            <KeyValueTable
              items={[
                { label: 'GPU 모델', value: displayText(info.data?.model) },
                { label: 'GPU UUID', value: displayText(info.data?.uuid) },
                { label: 'PCI Bus ID', value: displayText(info.data?.pciBusId) },
                { label: 'CUDA 버전', value: displayText(info.data?.cudaVersion) },
                { label: 'NVIDIA 드라이버 버전', value: displayText(info.data?.driverVersion) },
                { label: 'NVML 버전', value: displayText(info.data?.nvmlVersion) },
                { label: 'VBIOS 버전', value: displayText(info.data?.vbiosVersion) },
                { label: 'P-State', value: displayText(info.data?.pState) },
                { label: '수집 상태', value: info.data?.collectStatus == null ? EMPTY_VALUE : <Badge color="neutral">{info.data.collectStatus}</Badge> },
                { label: '마지막 수집', value: formatDateTime(info.data?.lastCollectedAt) },
              ]}
            />
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface GpuDetailProps {
  autoRefresh: boolean
  onChangeAutoRefresh: (enabled: boolean) => void
  refreshTick: number
  selection: DeviceSelection
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  onOpenPanel?: (kind: HealthCardKind) => void
}

/** 개별 GPU 화면 (Figma 10:45695) — 탭 [개요·모니터링], 모니터링 미정의 → 빈 상태(DIFF-021) */
export default function GpuDetail({ selection, tab, onChangeTab, onOpenPanel, autoRefresh, onChangeAutoRefresh, refreshTick }: GpuDetailProps) {
  return (
    <ExplorerTabs
      tabs={['overview', 'monitoring']}
      value={tab}
      onChange={onChangeTab}
      render={(active) =>
        active === 'overview' ? (
          <OverviewTab selection={selection} onOpenPanel={onOpenPanel} />
        ) : (
          (
          // RESOURCE-EXPLORER-UI-DESIGN-009: GPU 장치 모니터링(`gpuId` = 트리 resourceId)
          <MonitoringTab
            mode={{ type: 'fromTo', target: { kind: 'gpuDevice', nodeId: selection.nodeId, gpuId: selection.gpuId } }}
            metrics={GPU_TREND_METRICS}
            autoRefresh={autoRefresh}
            onChangeAutoRefresh={onChangeAutoRefresh}
            refreshTick={refreshTick}
          />
        )
        )
      }
    />
  )
}
