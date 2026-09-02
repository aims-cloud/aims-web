import { useMemo } from 'react'
import { Table, Tabs, useTablePagination, useTableSort, type ColDef } from '@innogrid/ui'
import type { GpuItemViewModel, GpuOverviewViewModel, HealthCardKind } from '../types/explorer'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import iconChip from '../assets/card-gpu-chip.svg'
import iconPie from '../assets/card-pie.svg'
import iconPower from '../assets/card-power.svg'
import iconTemperature from '../assets/card-temperature.svg'
import GpuHealthSummary from './GpuHealthSummary'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'

/** 개요 탭 — 카드 4종 + 상태 요약 + GPU 목록 (Figma 10:45444) */
function OverviewTab({ overview, onOpenPanel }: GpuOverviewProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<GpuItemViewModel>[]>(
    () => [
      { id: 'gpuId', header: 'GPU', accessorKey: 'gpuId' },
      { id: 'model', header: '모델', accessorKey: 'model' },
      {
        id: 'util',
        header: 'GPU Util (현재/평균)',
        accessorFn: (row: GpuItemViewModel) => `${row.utilCurrent}% / ${row.utilAvg}%`,
      },
      {
        id: 'vramUtil',
        header: 'VRAM Util (현재/평균)',
        accessorFn: (row: GpuItemViewModel) => `${row.vramUtilCurrent}% / ${row.vramUtilAvg}%`,
      },
      {
        id: 'vram',
        header: 'VRAM (사용/전체)',
        accessorFn: (row: GpuItemViewModel) => `${row.vramUsedGb} / ${row.vramTotalGb}GB`,
      },
      { id: 'temperature', header: '온도', accessorFn: (row: GpuItemViewModel) => `${row.temperatureC}°C` },
      { id: 'power', header: '전력', accessorFn: (row: GpuItemViewModel) => `${row.powerW}W` },
      { id: 'recentAlarmCount', header: '최근 알람 수', accessorKey: 'recentAlarmCount' },
    ],
    [],
  )

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard
          icon={<img src={iconChip} alt="" className="size-5" />}
          label="총 GPU 수"
          value={overview.totalCount}
          caption="설명 텍스트"
        />
        <MetricCard
          icon={<img src={iconPie} alt="" className="size-5" />}
          label="VRAM Utilization"
          value={`${overview.vramPercent} %`}
          caption={`${overview.vramUsedGb} / ${overview.vramTotalGb} GB`}
        />
        <MetricCard
          icon={<img src={iconPower} alt="" className="size-5" />}
          label="GPU Power Usage"
          value={`${overview.powerUsageW} W`}
          caption={`Peak: ${overview.powerPeakW} W`}
        />
        <MetricCard
          icon={<img src={iconTemperature} alt="" className="size-5" />}
          label="최대 GPU Temperature"
          value={`${overview.maxTemperatureC} ℃`}
          caption="설명 텍스트"
        />
      </div>
      <GpuHealthSummary health={overview.health} onOpenPanel={onOpenPanel} />
      <SectionCard title="GPU 목록">
        <div className="p-5">
          <div className="grid h-[604px]">
            <Table
              columns={columns}
              data={overview.items}
              totalCount={overview.items.length}
              getRowId={(row) => row.id}
              sorting={sorting}
              setSorting={setSorting}
              useClientPagination
              pagination={pagination}
              setPagination={setPagination}
              emptyMessage="GPU 정보가 없습니다."
            />
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

interface GpuOverviewProps {
  overview: GpuOverviewViewModel
  /** 상태 요약 카드 클릭 → 사이드패널 열기(009 FR-010) */
  onOpenPanel?: (kind: HealthCardKind) => void
}

/** GPU 카테고리 화면 (Figma 10:45444) — 탭 [개요·모니터링], 모니터링 미정의 → 빈 상태 */
export default function GpuOverview({ overview, onOpenPanel }: GpuOverviewProps) {
  return (
    <Tabs
      labels={['개요', '모니터링']}
      components={[
        <OverviewTab key="overview" overview={overview} onOpenPanel={onOpenPanel} />,
        <EmptyTabContent key="monitoring" />,
      ]}
    />
  )
}
