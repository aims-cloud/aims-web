import { useMemo, type ReactNode } from 'react'
import { Table, Tabs, useTablePagination, useTableSort, type ColDef } from '@innogrid/ui'
import type { CpuItemViewModel } from '../types/explorer'
import iconIoWait from '../assets/card-cpu-io-wait.svg'
import iconSteal from '../assets/card-cpu-steal.svg'
import iconSystem from '../assets/card-cpu-system.svg'
import iconUsed from '../assets/card-cpu-used.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'

/** 개요 탭 — 카드 4종 + CPU 목록 (Figma 10:44963) */
function OverviewTab({ items }: { items: CpuItemViewModel[] }) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const columns = useMemo<ColDef<CpuItemViewModel>[]>(
    () => [
      { id: 'cpuId', header: 'CPU ID', accessorKey: 'cpuId' },
      { id: 'socket', header: '소켓', accessorKey: 'socket' },
      { id: 'vendor', header: '벤더', accessorKey: 'vendor' },
      { id: 'model', header: '모델', accessorKey: 'model' },
      { id: 'coreCount', header: '코어 수', accessorKey: 'coreCount' },
      { id: 'threadCount', header: '스레드 수', accessorKey: 'threadCount' },
      { id: 'baseClock', header: '기본 클럭', accessorKey: 'baseClock' },
      { id: 'collectStatus', header: '수집 상태', accessorKey: 'collectStatus' },
      { id: 'lastCollectedAt', header: '마지막 수집', accessorKey: 'lastCollectedAt' },
    ],
    [],
  )

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconUsed} alt="" className="size-5" />} label="CPU Used" value="92 %" />
        <MetricCard icon={<img src={iconIoWait} alt="" className="size-5" />} label="CPU I/O Wait" value="65 %" />
        <MetricCard icon={<img src={iconSystem} alt="" className="size-5" />} label="CPU System" value="65 %" />
        <MetricCard icon={<img src={iconSteal} alt="" className="size-5" />} label="CPU Steal" value="65 %" />
      </div>
      <SectionCard title="CPU 목록">
        <div className="p-5">
          <div className="grid h-[604px]">
            <Table
              columns={columns}
              data={items}
              totalCount={items.length}
              getRowId={(row) => row.cpuId}
              sorting={sorting}
              setSorting={setSorting}
              useClientPagination
              pagination={pagination}
              setPagination={setPagination}
              emptyMessage="CPU 정보가 없습니다."
            />
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

interface CpuOverviewProps {
  items: CpuItemViewModel[]
  /** 모니터링 탭 콘텐츠 — US5(MonitoringTab)에서 주입한다. */
  monitoring: ReactNode
}

/** CPU 카테고리 화면 (Figma 10:44963) — 탭 [개요·모니터링](FR-009) */
export default function CpuOverview({ items, monitoring }: CpuOverviewProps) {
  return (
    <Tabs
      labels={['개요', '모니터링']}
      components={[<OverviewTab key="overview" items={items} />, <div key="monitoring">{monitoring}</div>]}
    />
  )
}
