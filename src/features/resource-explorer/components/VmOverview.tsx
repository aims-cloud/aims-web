import { Badge, Select, Tabs } from '@innogrid/ui'
import type { VmDetailViewModel } from '../types/explorer'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import iconNetwork from '../assets/card-network.svg'
import iconUtilization from '../assets/card-utilization.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'
import SeriesChart from './SeriesChart'

const utilizationIcon = <img src={iconUtilization} alt="" className="size-5" />

/** 개요 탭 — 주요 지표 카드 5종(VRAM 없음) + 모니터링 요약 + 가상머신 정보 (Figma 10:46612) */
function OverviewTab({ detail }: VmOverviewProps) {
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
      </div>
      <SectionCard title="모니터링 요약">
        <div className="flex flex-col gap-4 p-5">
          {/* 우측 드롭다운 — 옵션 미정의로 표시만(008 Assumptions 승계) */}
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
      {/* Figma(10:46612) 섹션 제목 "노드 정보"는 필드 구성이 가상머신 속성이라
          "가상머신 정보"로 교정한다(009 Clarifications Q3). */}
      <SectionCard title="가상머신 정보">
        <div className="p-5">
          <KeyValueTable
            items={[
              { label: 'ID', value: info.id },
              { label: '가상 시스템명', value: <span className="text-status-positive">{info.vmSystemName}</span> },
              { label: '배포영역', value: info.deploymentZone },
              { label: '프로젝트', value: info.project },
              { label: 'IP', value: info.ip },
              { label: '사양', value: info.specification },
              { label: '네트워크', value: info.network },
              { label: '노드명', value: info.nodeName },
              { label: '이미지', value: info.image },
              { label: '카탈로그', value: info.catalog },
              { label: '시스템 상태', value: <Badge color="neutral">{info.systemStatus}</Badge> },
            ]}
          />
        </div>
      </SectionCard>
    </div>
  )
}

interface VmOverviewProps {
  detail: VmDetailViewModel
}

/** 개별 가상머신 화면 (Figma 10:46612) — 탭 [개요·모니터링], 모니터링 미정의 → 빈 상태(FR-008) */
export default function VmOverview({ detail }: VmOverviewProps) {
  return (
    <Tabs
      labels={['개요', '모니터링']}
      components={[<OverviewTab key="overview" detail={detail} />, <EmptyTabContent key="monitoring" />]}
    />
  )
}
