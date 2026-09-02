import { Badge, Tabs } from '@innogrid/ui'
import type { GpuInstanceDetailViewModel } from '../types/explorer'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import KeyValueTable from '../../../shared/components/KeyValueTable'
import iconFan from '../assets/card-fan.svg'
import iconPie from '../assets/card-pie.svg'
import iconPower from '../assets/card-power.svg'
import iconTemperature from '../assets/card-temperature.svg'
import iconUtilization from '../assets/card-utilization.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'

/** 개요 탭 — 카드 6종 + 할당 정보 + 기본 정보 (Figma 10:46948) */
function OverviewTab({ detail }: VmGpuInstanceDetailProps) {
  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard
          icon={<img src={iconUtilization} alt="" className="size-5" />}
          label="GPU Utilization"
          value={`${detail.utilizationPercent} %`}
        />
        <MetricCard
          icon={<img src={iconUtilization} alt="" className="size-5" />}
          label="GPU Memory Utilization"
          value={`${detail.memUtilPercent} %`}
        />
        <MetricCard
          icon={<img src={iconPie} alt="" className="size-5" />}
          label="RAM Used / Total"
          value={
            <span className="flex items-end gap-2">
              <span>{detail.ramUsedGb}</span>
              <span className="pb-[5px] text-[16px] font-medium text-gray-900">GB</span>
              <span>{detail.ramTotalGb}</span>
              <span className="pb-[5px] text-[16px] font-medium text-gray-900">GB</span>
            </span>
          }
        />
      </div>
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconPower} alt="" className="size-5" />} label="GPU Power Usage" value={`${detail.powerW} W`} />
        <MetricCard
          icon={<img src={iconTemperature} alt="" className="size-5" />}
          label="GPU Temperature"
          value={`${detail.temperatureC} ℃`}
        />
        <MetricCard icon={<img src={iconFan} alt="" className="size-5" />} label="Fan Speed" value={`${detail.fanSpeedPercent} %`} />
      </div>
      <SectionCard title="가상머신 할당 정보">
        <div className="p-5">
          <KeyValueTable
            items={[
              { label: '인스턴스', value: detail.allocation.instanceName },
              { label: '가상머신', value: <span className="text-status-positive">{detail.allocation.vmName}</span> },
              { label: '타입', value: detail.allocation.gpuType },
              { label: '매핑된 물리 GPU', value: detail.allocation.mappedPhysicalGpu },
              { label: 'VRAM 할당', value: `${detail.allocation.vramAllocGb} GB` },
              { label: 'VRAM 사용', value: detail.allocation.vramUsedText },
              { label: '라이선스 상태', value: <Badge color="important">{detail.allocation.licenseStatus}</Badge> },
            ]}
          />
        </div>
      </SectionCard>
      <SectionCard title="GPU 기본 정보">
        <div className="p-5">
          <KeyValueTable
            items={[
              { label: '모델', value: detail.info.model },
              { label: 'UUID', value: detail.info.uuid },
              { label: 'CUDA 버전', value: detail.info.cudaVersion },
              { label: 'NVIDIA Driver 버전', value: detail.info.driverVersion },
              { label: '수집 상태', value: <Badge color="important">{detail.info.collectStatus}</Badge> },
              { label: '마지막 수집', value: detail.info.lastCollectedAt },
            ]}
          />
        </div>
      </SectionCard>
    </div>
  )
}

interface VmGpuInstanceDetailProps {
  detail: GpuInstanceDetailViewModel
}

/** vm GPU 인스턴스 화면 (Figma 10:46948) — 탭 [개요·모니터링], 모니터링 미정의 → 빈 상태 */
export default function VmGpuInstanceDetail({ detail }: VmGpuInstanceDetailProps) {
  return (
    <Tabs
      labels={['개요', '모니터링']}
      components={[<OverviewTab key="overview" detail={detail} />, <EmptyTabContent key="monitoring" />]}
    />
  )
}
