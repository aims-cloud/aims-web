import { useMemo } from 'react'
import {
  Badge,
  Table,
  Tabs,
  useTablePagination,
  useTableSort,
  type BadgeProps,
  type ColDef,
  type TableRow,
} from '@innogrid/ui'
import type { GpuCollectHealth, GpuInstanceItemViewModel, VmGpuGroupViewModel } from '../types/explorer'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import iconChip from '../assets/card-gpu-chip.svg'
import iconPie from '../assets/card-pie.svg'
import iconUtilization from '../assets/card-utilization.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'

/** 수집 상태 칩 — healthy=정상(초록) 외 상태는 fixture 표시 문자열 기준 */
const COLLECT_LABELS: Record<GpuCollectHealth, string> = {
  healthy: '정상',
  failed: '실패',
  'no-data': 'NO DATA',
}
const COLLECT_COLORS: Record<GpuCollectHealth, BadgeProps['color']> = {
  healthy: 'important',
  failed: 'error',
  'no-data': 'neutral',
}

/** 개요 탭 — 집계 카드 6종 + GPU 인스턴스 목록 (Figma 10:46787) */
function OverviewTab({ group }: VmGpuGroupOverviewProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<GpuInstanceItemViewModel>[]>(
    () => [
      { id: 'instanceName', header: '인스턴스', accessorKey: 'instanceName' },
      { id: 'gpuType', header: '타입', accessorKey: 'gpuType' },
      {
        id: 'util',
        header: 'GPU util (현재/평균)',
        accessorFn: (row: GpuInstanceItemViewModel) => `${row.utilCurrent}% / ${row.utilAvg}%`,
      },
      {
        id: 'memUtil',
        header: 'GPU Mem util (현재/평균)',
        accessorFn: (row: GpuInstanceItemViewModel) => `${row.memUtilCurrent}% / ${row.memUtilAvg}%`,
      },
      {
        id: 'vram',
        header: 'VRAM (사용/할당)',
        accessorFn: (row: GpuInstanceItemViewModel) => `${row.vramUsedGb} / ${row.vramAllocGb}GB`,
      },
      {
        id: 'collectStatus',
        header: '수집 상태',
        accessorFn: (row: GpuInstanceItemViewModel) => row.collectStatus,
        cell: ({ row }: { row: TableRow<GpuInstanceItemViewModel> }) => {
          const item: GpuInstanceItemViewModel = row.original
          return <Badge color={COLLECT_COLORS[item.collectStatus]}>{COLLECT_LABELS[item.collectStatus]}</Badge>
        },
        size: 120,
        meta: { enableTooltip: false },
      },
      { id: 'recentAlarmCount', header: '최근 알람 수', accessorKey: 'recentAlarmCount', size: 120 },
    ],
    [],
  )

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconChip} alt="" className="size-5" />} label="총 GPU 수" value={group.totalCount} />
        <MetricCard
          icon={<img src={iconUtilization} alt="" className="size-5" />}
          label="최대 GPU Utilization"
          value={`${group.maxUtilPercent} %`}
        />
        <MetricCard
          icon={<img src={iconUtilization} alt="" className="size-5" />}
          label="평균 GPU Utilization"
          value={`${group.avgUtilPercent} %`}
        />
      </div>
      <div className="flex gap-3">
        <MetricCard
          icon={<img src={iconUtilization} alt="" className="size-5" />}
          label="평균 GPU Memory Utilization"
          value={group.avgMemUtil}
        />
        <MetricCard
          icon={<img src={iconUtilization} alt="" className="size-5" />}
          label="최대 GPU Memory Utilization"
          value={group.maxMemUtil}
        />
        <MetricCard icon={<img src={iconPie} alt="" className="size-5" />} label="최근 알람 수" value={group.recentAlarmCount} />
      </div>
      <SectionCard title="GPU 인스턴스 목록">
        <div className="p-5">
          <div className="grid h-[604px]">
            <Table
              columns={columns}
              data={group.items}
              totalCount={group.items.length}
              getRowId={(row) => row.id}
              sorting={sorting}
              setSorting={setSorting}
              useClientPagination
              pagination={pagination}
              setPagination={setPagination}
              emptyMessage="GPU 인스턴스가 없습니다."
            />
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

interface VmGpuGroupOverviewProps {
  group: VmGpuGroupViewModel
}

/** 가상머신 GPU 그룹 화면 (Figma 10:46787) — 탭 [개요·모니터링], 모니터링 미정의 → 빈 상태 */
export default function VmGpuGroupOverview({ group }: VmGpuGroupOverviewProps) {
  return (
    <Tabs
      labels={['개요', '모니터링']}
      components={[<OverviewTab key="overview" group={group} />, <EmptyTabContent key="monitoring" />]}
    />
  )
}
