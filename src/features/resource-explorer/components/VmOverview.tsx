import { useState, type ReactNode } from 'react'
import { Badge, Select, Skeleton } from '@innogrid/ui'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import { useWidgetQuery } from '../../../shared/hooks/useWidgetQuery'
import { explorerErrorMessage } from '../api/resourceExplorerQueries'
import { useVmInfoQuery, useVmSummaryQuery, useVmTrendsQuery } from '../hooks/useResourceExplorerQueries'
import type { ExplorerSelection } from '../model/explorerSelection'
import { EMPTY_VALUE, displayText, formatBytesPerSec, formatDateTime, formatGb, formatPercent } from '../model/explorerFormat'
import { DEFAULT_INTERVAL, INTERVAL_OPTIONS, intervalSpanSeconds, type IntervalPreset } from '../model/period'
import iconNetwork from '../assets/card-network.svg'
import iconUtilization from '../assets/card-utilization.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import SeriesChart from './SeriesChart'
import { StaleBadge, WidgetError, WidgetMessage } from './WidgetStateNotice'

type VmSelection = Extract<ExplorerSelection, { kind: 'vm' }>

const utilizationIcon = <img src={iconUtilization} alt="" className="size-5" />
const value = (text: string, pending: boolean): ReactNode => (pending ? <Skeleton width={96} height={39} borderRadius={4} /> : text)

interface VmOverviewProps {
  selection: VmSelection
}

/**
 * 가상머신 개요 탭 (Figma 10:46612 · RESOURCE-EXPLORER-UI-DESIGN-005) — `vm/summary`·`vm/metrics/trend?interval`·`vm/info`.
 * - 카드 5: CPU·Memory·File system·Network(수신/송신 B/s)·GPU(VRAM Free/Total 병기, 계약 `GpuVramCard`). VRAM 카드 없음(노드와 차이).
 * - 모니터링 요약: `interval` Select(6종) → 6차트(NETWORK 2계열). DateField 없음(VM은 interval 계약, DIFF-014 준용).
 * - 정보 표: `vm/info` 19필드 → 업무 요약 11항목 + CSP 자원 ID(009 Figma 11필드와 불일치 → 계약 필드로 재구성, DIFF-030 개정).
 * RESOURCE-EXPLORER-API-UI-DIFF-039 (DIFF-037 정정): `vm/cpu/summary`·`devices`는 빈 스키마가 아니라 실제 필드를 가진다 —
 *   VM 루트가 아니라 하위 **CPU 카테고리 개요 탭**에서 사용한다(`CpuOverview`, DESIGN-015).
 * RESOURCE-EXPLORER-UI-DESIGN-017 · DIFF-041: VM 탭은 [개요·모니터링·알람] — 알람은 010 패널(`resourceType=vm`)이 담당한다.
 */
export default function VmOverview({ selection }: VmOverviewProps) {
  const [interval, setInterval] = useState<IntervalPreset>(DEFAULT_INTERVAL)
  const summary = useWidgetQuery(useVmSummaryQuery(selection, true), explorerErrorMessage)
  const trends = useWidgetQuery(useVmTrendsQuery(selection, interval, true), explorerErrorMessage)
  const info = useWidgetQuery(useVmInfoQuery(selection, true), explorerErrorMessage)
  const m = summary.data
  const i = info.data
  const pending = summary.status.isPending
  const intervalOption = INTERVAL_OPTIONS.find((option) => option.value === interval) ?? null

  const specText =
    i === undefined
      ? EMPTY_VALUE
      : [
          i.specName,
          i.vCpu === null ? null : `vCPU ${i.vCpu}`,
          i.memoryGiB === null ? null : `${i.memoryGiB} GiB`,
          i.rootDiskGb === null ? null : `루트 디스크 ${i.rootDiskGb} GB${i.rootDiskType === null ? '' : ` (${i.rootDiskType})`}`,
        ]
          .filter((part): part is string => part !== null)
          .join(' · ') || EMPTY_VALUE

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
        <MetricCard
          icon={utilizationIcon}
          label="GPU Utilization"
          value={value(formatPercent(m?.gpuPercent), pending)}
          caption={`VRAM Free: ${formatGb(m?.vramFreeGb)} / Total: ${formatGb(m?.vramTotalGb)}`}
        />
      </div>
      <SectionCard title="모니터링 요약" headerRight={<StaleBadge status={trends.status} />}>
        <div className="flex flex-col gap-4">
          <div className="flex justify-end mt-4 mr-4">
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
            <div className="grid grid-cols-2 gap-3 p-4">
              {trends.data.map((series) => (
                <SeriesChart key={series.metric ?? series.name} series={series} spanSeconds={intervalSpanSeconds(interval)} />
              ))}
            </div>
          )}
        </div>
      </SectionCard>
      {/* Figma(10:46612) 섹션 제목 "노드 정보"는 필드 구성이 가상머신 속성이라 "가상머신 정보"로 교정(009 Clarifications Q3) */}
      <SectionCard
        title="가상머신 정보"
        headerRight={
          <span className="ml-auto flex items-center gap-1.5">
            <StaleBadge status={info.status} />
            {i?.provider != null && <Badge color="neutral">{i.provider}</Badge>}
            {i?.tumblebugStatus != null && <Badge color="normal">{i.tumblebugStatus}</Badge>}
          </span>
        }
      >
        <div className="p-5">
          {info.status.isError && !info.status.hasData ? (
            <WidgetError status={info.status} />
          ) : (
            <KeyValueTable
              fullWidthLastRow
              items={[
                { label: '이름', value: displayText(i?.name) },
                { label: 'ID', value: displayText(i?.vmId) },
                { label: 'Namespace', value: displayText(i?.nsId) },
                { label: 'Infra', value: displayText(i?.infraId) },
                { label: 'NodeGroup', value: displayText(i?.nodeGroupId) },
                { label: '상태 (Tumblebug)', value: displayText(i?.tumblebugStatus) },
                { label: '프로바이더 / Connection', value: [i?.provider, i?.connectionName].filter((part) => part != null).join(' / ') || EMPTY_VALUE },
                { label: 'Region / Zone', value: [i?.region, i?.zone].filter((part) => part != null).join(' / ') || EMPTY_VALUE },
                { label: 'IP', value: i === undefined || i.ipAddresses.length === 0 ? EMPTY_VALUE : i.ipAddresses.join(', ') },
                { label: '사양', value: specText },
                { label: 'OS', value: displayText(i?.osType) },
                { label: '생성 시각', value: formatDateTime(i?.createdTime) },
                { label: 'CSP 자원 ID', value: <span className="break-all">{displayText(i?.cspResourceId)}</span> },
              ]}
            />
          )}
        </div>
      </SectionCard>
    </div>
  )
}
