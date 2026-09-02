import { Select, Tabs } from '@innogrid/ui'
import type { NodeDetailViewModel } from '../types/explorer'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import iconNetwork from '../assets/card-network.svg'
import iconUtilization from '../assets/card-utilization.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import SeriesChart from './SeriesChart'

const utilizationIcon = <img src={iconUtilization} alt="" className="size-5" />

interface NodeOverviewProps {
  detail: NodeDetailViewModel
}

/** 개요 탭 — 주요 지표 카드 6종 + 모니터링 요약 + 노드 정보 (Figma 10:44796) */
function OverviewTab({ detail }: NodeOverviewProps) {
  const { metrics, info } = detail

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex items-center justify-between">
        <p className="text-[14px] font-semibold text-gray-900">주요 지표</p>
        <span className="text-[13px] font-medium text-gray-300">
          최근 업데이트: {detail.lastUpdatedAt}
        </span>
      </div>
      <div className="flex gap-3">
        <MetricCard icon={utilizationIcon} label="CPU Utilization" value={`${metrics.cpuPercent} %`} caption="설명 텍스트" />
        <MetricCard
          icon={utilizationIcon}
          label="Memory Utilization"
          value={`${metrics.memoryPercent} %`}
          caption={`Free: ${metrics.memoryFreeGb} GB / Total: ${metrics.memoryTotalGb} GB`}
        />
        <MetricCard
          icon={utilizationIcon}
          label="File System Utilization"
          value={`${metrics.fsPercent} %`}
          caption={`Free: ${metrics.fsFreeGb} GB / Total: ${metrics.fsTotalGb} GB`}
        />
      </div>
      <div className="flex gap-3">
        <MetricCard
          icon={<img src={iconNetwork} alt="" className="size-5" />}
          label="Network Traffic"
          value={
            <span className="flex items-end gap-2.5">
              <span className="pb-[5px] text-[16px] font-medium text-gray-300">수신</span>
              <span>{metrics.networkRxGb}</span>
              <span className="mx-1.5 h-6 w-px self-center bg-gray-50" />
              <span className="pb-[5px] text-[16px] font-medium text-gray-300">송신</span>
              <span>{metrics.networkTxGb}</span>
              <span className="pb-[5px] text-[16px] font-medium text-gray-900">GB</span>
            </span>
          }
          caption="설명 텍스트"
        />
        <MetricCard
          icon={utilizationIcon}
          label="GPU Utilization"
          value={`${metrics.gpuPercent} %`}
          caption={`Free: ${metrics.memoryFreeGb} GB / Total: ${metrics.memoryTotalGb} GB`}
        />
        <MetricCard
          icon={utilizationIcon}
          label="VRAM Utilization"
          value={`${metrics.vramPercent} %`}
          caption={`Free: ${metrics.memoryFreeGb} GB / Total: ${metrics.memoryTotalGb} GB`}
        />
      </div>
      <SectionCard title="모니터링 요약">
        <div className="flex flex-col gap-4 p-5">
          {/* 우측 드롭다운 — 옵션 미정의로 표시만(spec Assumptions) */}
          <div className="flex justify-end">
            <Select options={[]} value={null} onChange={() => {}} placeholder="선택해주세요." customSize={{ width: 180 }} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {detail.summarySeries.map((series) => (
              <SeriesChart key={series.name} series={series} />
            ))}
          </div>
        </div>
      </SectionCard>
      <SectionCard title="노드 정보">
        <div className="p-5">
          <KeyValueTable
            items={[
              { label: '이름', value: info.name },
              { label: 'ID', value: info.id },
              { label: 'IP', value: info.ip },
              { label: '가동일수', value: info.uptimeDays },
              { label: '유형', value: info.type },
              { label: '가상서버 수', value: info.vmCount },
              { label: 'CPU 할당', value: info.cpuAllocation },
              { label: 'Memory 할당', value: info.memoryAllocation },
              { label: '스토리지', value: info.storage },
            ]}
          />
        </div>
      </SectionCard>
    </div>
  )
}

/**
 * 개별 노드 화면 (Figma 10:44796) — 탭 5종(FR-009).
 * 개요 외 4개 탭은 콘텐츠가 Figma에 정의되지 않아 빈 상태를 표시한다(FR-024).
 */
export default function NodeOverview({ detail }: NodeOverviewProps) {
  return (
    <Tabs
      labels={['개요', '가상머신', '자원 사용 현황', '알람', '로그']}
      components={[
        <OverviewTab key="overview" detail={detail} />,
        <EmptyTabContent key="vm" />,
        <EmptyTabContent key="usage" />,
        <EmptyTabContent key="alarm" />,
        <EmptyTabContent key="log" />,
      ]}
    />
  )
}
