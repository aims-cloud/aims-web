import { useState, type ReactNode } from 'react'
import { Badge, Select, Skeleton } from '@innogrid/ui'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import AlarmHistoryPanel from '../../alarm/components/AlarmHistoryPanel'
import { explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useNodeInfoQuery, useNodeSummaryQuery, useNodeTrendsQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerSelection, ExplorerTab } from '../model/explorerSelection'
import type { ExplorerTreeItem } from '../types/explorer'
import { EMPTY_VALUE, displayNumber, displayText, formatBytesPerSec, formatDateTime, formatGb, formatPercent } from '../model/explorerFormat'
import { DEFAULT_INTERVAL, INTERVAL_OPTIONS, intervalSpanSeconds, type IntervalPreset } from '../model/period'
import iconNetwork from '../assets/card-network.svg'
import iconUtilization from '../assets/card-utilization.svg'
import ExplorerTabs from './ExplorerTabs'
import MetricCard from './MetricCard'
import NodeServiceList from './NodeServiceList'
import NodeUsageTab from './NodeUsageTab'
import NodeVmListTab from './NodeVmListTab'
import SectionCard from './SectionCard'
import SeriesChart from './SeriesChart'
import { StaleBadge, WidgetError, WidgetMessage } from './WidgetStateNotice'

type HostSelection = Extract<ExplorerSelection, { kind: 'physicalHost' }>

const utilizationIcon = <img src={iconUtilization} alt="" className="size-5" />

const value = (text: string, pending: boolean): ReactNode => (pending ? <Skeleton width={96} height={39} borderRadius={4} /> : text)

/**
 * 개요 탭 — 주요 지표 카드 6 + 모니터링 요약 + 노드 정보 (Figma 10:44796).
 *
 * RESOURCE-EXPLORER-API-UI-DIFF-013: Network Traffic 값 GB ↔ `receiveBytesPerSec`(B/s, 전송률) → 자동 단위 + "(초당)" 캡션.
 *   CPU 카드 캡션 "코어 N", GPU 캡션 "GPU N", Memory/FS/VRAM 캡션 Free/Total(계약 필드).
 * RESOURCE-EXPLORER-API-UI-DIFF-014: 요약 드롭다운(표시만) → `interval` 6종(재조회), 차트 6 = 응답 metric(NETWORK 2계열).
 * RESOURCE-EXPLORER-API-UI-DIFF-015: 우측 배지 = `provider`·`platformType`(값 있을 때만).
 */
function OverviewTab({ selection }: { selection: HostSelection }) {
  const [interval, setInterval] = useState<IntervalPreset>(DEFAULT_INTERVAL)
  const summary = useWidgetQuery(useNodeSummaryQuery(selection.nodeId, true), explorerErrorMessage)
  const trends = useWidgetQuery(useNodeTrendsQuery(selection.nodeId, interval, true), explorerErrorMessage)
  const info = useWidgetQuery(useNodeInfoQuery(selection.nodeId, true), explorerErrorMessage)
  const m = summary.data
  const pending = summary.status.isPending
  const intervalOption = INTERVAL_OPTIONS.find((option) => option.value === interval) ?? null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <p className="text-[14px] font-semibold text-gray-900">주요 지표</p>
          <StaleBadge status={summary.status} />
        </div>
        <span className="text-[13px] font-medium text-gray-300">최근 업데이트: {formatDateTime(m?.lastUpdatedAt)}</span>
      </div>
      <WidgetError status={summary.status} />
      <div className="flex gap-3">
        <MetricCard icon={utilizationIcon} label="CPU Utilization" value={value(formatPercent(m?.cpuPercent), pending)} caption={m?.cpuCoreCount == null ? undefined : `코어 ${m.cpuCoreCount}개`} />
        <MetricCard
          icon={utilizationIcon}
          label="Memory Utilization"
          value={value(formatPercent(m?.memoryPercent), pending)}
          caption={`Free: ${formatGb(m?.memoryFreeGb)} / Total: ${formatGb(m?.memoryTotalGb)}`}
        />
        <MetricCard
          icon={utilizationIcon}
          label="File System Utilization"
          value={value(formatPercent(m?.fsPercent), pending)}
          caption={`Free: ${formatGb(m?.fsFreeGb)} / Total: ${formatGb(m?.fsTotalGb)}`}
        />
      </div>
      <div className="flex gap-3">
        <MetricCard
          icon={<img src={iconNetwork} alt="" className="size-5" />}
          label="Network Traffic"
          value={
            pending ? (
              <Skeleton width={200} height={39} borderRadius={4} />
            ) : (
              <span className="flex items-end gap-2.5">
                <span className="pb-[5px] text-[16px] font-medium text-gray-300">수신</span>
                <span className="text-[22px]">{formatBytesPerSec(m?.networkReceiveBytesPerSec)}</span>
                <span className="mx-1.5 h-6 w-px self-center bg-gray-50" />
                <span className="pb-[5px] text-[16px] font-medium text-gray-300">송신</span>
                <span className="text-[22px]">{formatBytesPerSec(m?.networkTransmitBytesPerSec)}</span>
              </span>
            )
          }
          caption="전송률 (초당)"
        />
        <MetricCard icon={utilizationIcon} label="GPU Utilization" value={value(formatPercent(m?.gpuPercent), pending)} caption={m?.gpuCount == null ? undefined : `GPU ${m.gpuCount}개`} />
        <MetricCard
          icon={utilizationIcon}
          label="VRAM Utilization"
          value={value(formatPercent(m?.vramPercent), pending)}
          caption={`Free: ${formatGb(m?.vramFreeGb)} / Total: ${formatGb(m?.vramTotalGb)}`}
        />
      </div>
      <SectionCard title="모니터링 요약" headerRight={<StaleBadge status={trends.status} />}>
        <div className="flex flex-col gap-4">
          <div className="flex justify-end">
            <Select
              options={INTERVAL_OPTIONS}
              value={intervalOption}
              onChange={(next) => {
                if (next !== null) setInterval(next.value)
              }}
              placeholder="기간"
              customSize={{ width: 180 }}
            />
          </div>
          {trends.status.isPending ? (
            <WidgetMessage>불러오는 중</WidgetMessage>
          ) : trends.data === undefined ? (
            <WidgetError status={trends.status} fill />
          ) : trends.data.length === 0 ? (
            <WidgetMessage>표시할 데이터가 없습니다</WidgetMessage>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {trends.data.map((series) => (
                <SeriesChart key={series.metric ?? series.name} series={series} spanSeconds={intervalSpanSeconds(interval)} />
              ))}
            </div>
          )}
        </div>
      </SectionCard>
      <SectionCard
        title="노드 정보"
        headerRight={
          <span className="ml-auto flex items-center gap-1.5">
            <StaleBadge status={info.status} />
            {info.data?.provider != null && <Badge color="neutral">{info.data.provider}</Badge>}
            {info.data?.platformType != null && <Badge color="normal">{info.data.platformType}</Badge>}
          </span>
        }
      >
        <div className="p-5">
          {info.status.isError && !info.status.hasData ? (
            <WidgetError status={info.status} />
          ) : (
            <KeyValueTable
              items={[
                { label: '이름', value: displayText(info.data?.name) },
                { label: 'ID', value: displayText(info.data?.nodeId) },
                { label: 'IP', value: displayText(info.data?.ip) },
                { label: '가동일수', value: info.data?.uptimeDays == null ? EMPTY_VALUE : `${info.data.uptimeDays}일` },
                { label: '유형', value: displayText(info.data?.type) },
                { label: '가상서버 수', value: displayNumber(info.data?.vmCount) },
                { label: 'CPU 할당', value: info.data?.cpuAllocatedCores == null ? EMPTY_VALUE : `${info.data.cpuAllocatedCores} Core` },
                { label: 'Memory 할당', value: formatGb(info.data?.memoryAllocatedGb) },
                { label: '스토리지', value: displayText(info.data?.storage) },
              ]}
            />
          )}
        </div>
      </SectionCard>
    </div>
  )
}

interface NodeOverviewProps {
  selection: HostSelection
  tab: ExplorerTab
  onChangeTab: (tab: ExplorerTab) => void
  /** 트리 노드 id — 위저드 복귀 URL */
  treeId: string
  onNavigate: (path: string) => void
  /** RESOURCE-EXPLORER-API-UI-DIFF-048: 가상머신 탭 이름 링크(트리 `vmId` 필드 대응) */
  treeItems: readonly ExplorerTreeItem[]
  onSelectTreeId: (treeId: string) => void
}

/**
 * 개별 노드 화면 (Figma 10:44796) — 탭 5종(FR-009).
 * RESOURCE-EXPLORER-API-UI-DIFF-016 → DESIGN-006·007: 가상머신 탭 = `node/{id}/vms` 서버 목록, 자원 사용 현황 탭 = `node/{id}/usage`(Phase 3, FR-024 개정).
 * RESOURCE-EXPLORER-API-UI-DIFF-017: 알람 탭 = 010 패널(`resourceType=node&resourceId=nodeId`).
 * RESOURCE-EXPLORER-API-UI-DIFF-018: "로그/트레이스" 탭 = 수집 서비스 목록 + 추가·편집·삭제(DESIGN-013).
 */
export default function NodeOverview({ selection, tab, onChangeTab, treeId, onNavigate, treeItems, onSelectTreeId }: NodeOverviewProps) {
  return (
    <ExplorerTabs
      tabs={['overview', 'vms', 'usage', 'alarm', 'logs']}
      value={tab}
      onChange={onChangeTab}
      render={(active) => {
        switch (active) {
          case 'overview':
            return <OverviewTab selection={selection} />
          case 'vms':
            return <NodeVmListTab nodeId={selection.nodeId} treeItems={treeItems} onSelectTreeId={onSelectTreeId} />
          case 'usage':
            return <NodeUsageTab nodeId={selection.nodeId} />
          case 'alarm':
            return (
              <div className="p-5">
                <AlarmHistoryPanel scope={{ roleName: selection.roleName, resourceType: 'node', resourceId: selection.nodeId }} />
              </div>
            )
          default:
            return <NodeServiceList nodeId={selection.nodeId} treeId={treeId} onNavigate={onNavigate} />
        }
      }}
    />
  )
}
