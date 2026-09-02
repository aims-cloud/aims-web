import { Badge, Tabs } from '@innogrid/ui'
import type { GpuDetailViewModel, HealthCardKind } from '../types/explorer'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import iconFan from '../assets/card-fan.svg'
import iconPie from '../assets/card-pie.svg'
import iconPower from '../assets/card-power.svg'
import iconTemperature from '../assets/card-temperature.svg'
import iconUtilization from '../assets/card-utilization.svg'
import iconVram from '../assets/card-vram.svg'
import GpuHealthSummary from './GpuHealthSummary'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'

/** 개요 탭 — 카드 6종 + 상태 요약 + GPU 정보 (Figma 10:45695) */
function OverviewTab({ detail, onOpenPanel }: GpuDetailProps) {
  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard
          icon={<img src={iconUtilization} alt="" className="size-5" />}
          label="GPU Utilization"
          value={`${detail.utilizationPercent} %`}
        />
        <MetricCard
          icon={<img src={iconVram} alt="" className="size-5" />}
          label="VRAM Utilization"
          value={`${detail.vramPercent} %`}
        />
        <MetricCard
          icon={<img src={iconPie} alt="" className="size-5" />}
          label="VRAM Used / Total"
          value={
            <span className="flex items-end gap-2">
              <span>{detail.vramUsedGb}</span>
              <span className="pb-[5px] text-[16px] font-medium text-gray-900">GB</span>
              <span>{detail.vramTotalGb}</span>
              <span className="pb-[5px] text-[16px] font-medium text-gray-900">GB</span>
            </span>
          }
        />
      </div>
      <div className="flex gap-3">
        <MetricCard
          icon={<img src={iconPower} alt="" className="size-5" />}
          label="GPU Power Usage"
          value={`${detail.powerW} W`}
        />
        <MetricCard
          icon={<img src={iconTemperature} alt="" className="size-5" />}
          label="GPU Temperature"
          value={`${detail.temperatureC} ℃`}
        />
        <MetricCard
          icon={<img src={iconFan} alt="" className="size-5" />}
          label="Fan Speed"
          value={`${detail.fanSpeedPercent} %`}
        />
      </div>
      <GpuHealthSummary health={detail.health} onOpenPanel={onOpenPanel} />
      {/* Figma(10:45695)의 섹션 제목 "File system 정보"는 오기로 판단해
          "GPU 정보"로 표시한다(spec Assumptions). */}
      <SectionCard title="GPU 정보">
        <div className="p-5">
          <KeyValueTable
            items={[
              { label: 'GPU 모델', value: detail.info.model },
              { label: 'GPU UUID', value: detail.info.uuid },
              { label: 'PCI Bus ID', value: detail.info.pciBusId },
              { label: 'CUDA 버전', value: detail.info.cudaVersion },
              { label: 'NVIDIA 드라이버 버전', value: detail.info.driverVersion },
              { label: 'NVML 버전', value: detail.info.nvmlVersion },
              { label: 'VBIOS 버전', value: detail.info.vbiosVersion },
              { label: 'P-State', value: detail.info.pState },
              { label: '수집 상태', value: <Badge color="important">{detail.info.collectStatus}</Badge> },
              { label: '마지막 수집', value: detail.info.lastCollectedAt },
            ]}
          />
        </div>
      </SectionCard>
    </div>
  )
}

interface GpuDetailProps {
  detail: GpuDetailViewModel
  /** 상태 요약 카드 클릭 → 사이드패널 열기(인스턴스 스코프 — 009 FR-010·011) */
  onOpenPanel?: (kind: HealthCardKind) => void
}

/** 개별 GPU 화면 (Figma 10:45695) — 탭 [개요·모니터링], 모니터링 미정의 → 빈 상태 */
export default function GpuDetail({ detail, onOpenPanel }: GpuDetailProps) {
  return (
    <Tabs
      labels={['개요', '모니터링']}
      components={[
        <OverviewTab key="overview" detail={detail} onOpenPanel={onOpenPanel} />,
        <EmptyTabContent key="monitoring" />,
      ]}
    />
  )
}
