import { useMemo } from 'react'
import {
  Table,
  Tabs,
  useTablePagination,
  useTableSort,
  type ColDef,
  type TableRow,
} from '@innogrid/ui'
import type { FileSystemItemViewModel } from '../types/explorer'
import EmptyTabContent from '../../../shared/components/EmptyTabContent'
import iconFree from '../assets/card-fs-free.svg'
import iconInode from '../assets/card-fs-inode.svg'
import iconMounts from '../assets/card-fs-mounts.svg'
import iconNearFull from '../assets/card-fs-near-full.svg'
import iconSize from '../assets/card-fs-size.svg'
import iconPie from '../assets/card-pie.svg'
import MetricCard from './MetricCard'
import SectionCard from './SectionCard'

/** 개요 탭 — 카드 8종 + File system 목록 (Figma 10:45214) */
function OverviewTab({ items, onSelectItem }: FileSystemOverviewProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })

  const maxUsed = items.reduce((max, item) => (item.usedPercent > max.usedPercent ? item : max), items[0])
  const totalSize = items.reduce((sum, item) => sum + item.totalGb, 0)
  const totalUsed = items.reduce((sum, item) => sum + item.usedGb, 0)
  const maxInode = items.reduce((max, item) => Math.max(max, item.inodePercent), 0)
  const nearFullCount = items.filter((item) => item.usedPercent >= 90).length

  const columns = useMemo<ColDef<FileSystemItemViewModel>[]>(
    () => [
      {
        id: 'mountPath',
        header: '마운트 경로',
        accessorKey: 'mountPath',
        // 링크 클릭 → 개별 File system 화면 전환(FR-020, 트리 선택 동기화)
        cell: ({ row }: { row: TableRow<FileSystemItemViewModel> }) => {
          const item: FileSystemItemViewModel = row.original
          return (
            <button
              type="button"
              className="cursor-pointer truncate text-status-positive"
              onClick={() => onSelectItem(item.id)}
            >
              {item.mountPath}
            </button>
          )
        },
      },
      { id: 'fsType', header: '타입', accessorKey: 'fsType' },
      { id: 'totalGb', header: 'Total (GB)', accessorKey: 'totalGb' },
      { id: 'usedPercent', header: 'Used (%)', accessorKey: 'usedPercent' },
      { id: 'usedGb', header: 'Used (GB)', accessorKey: 'usedGb' },
      { id: 'freeGb', header: 'Free (GB)', accessorKey: 'freeGb' },
      { id: 'inodePercent', header: 'Inode (%)', accessorKey: 'inodePercent' },
    ],
    [onSelectItem],
  )

  return (
    <div className="flex flex-col gap-4 p-5">
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconMounts} alt="" className="size-5" />} label="Total Mounts" value={items.length} />
        <MetricCard
          icon={<img src={iconNearFull} alt="" className="size-5" />}
          label="Near Full Count"
          value={nearFullCount}
        />
        <MetricCard
          icon={<img src={iconPie} alt="" className="size-5" />}
          label="Max Used (%)"
          value={`${maxUsed.usedPercent} %`}
          headerRight={maxUsed.mountPath}
        />
        <MetricCard
          icon={<img src={iconPie} alt="" className="size-5" />}
          label="Max Used (GB)"
          value={`${maxUsed.usedGb} GB`}
          headerRight={maxUsed.mountPath}
        />
      </div>
      <div className="flex gap-3">
        <MetricCard icon={<img src={iconSize} alt="" className="size-5" />} label="Total Size (GB)" value={`${totalSize} GB`} />
        <MetricCard icon={<img src={iconPie} alt="" className="size-5" />} label="Total Used (GB)" value={`${totalUsed} GB`} />
        <MetricCard
          icon={<img src={iconFree} alt="" className="size-5" />}
          label="Total Free (GB)"
          value={`${totalSize - totalUsed} GB`}
        />
        <MetricCard
          icon={<img src={iconInode} alt="" className="size-5" />}
          label="Max Inode Usage (%)"
          value={`${maxInode} %`}
        />
      </div>
      <SectionCard title="File system 목록">
        <div className="p-5">
          <div className="grid h-[604px]">
            <Table
              columns={columns}
              data={items}
              totalCount={items.length}
              getRowId={(row) => row.id}
              sorting={sorting}
              setSorting={setSorting}
              useClientPagination
              pagination={pagination}
              setPagination={setPagination}
              emptyMessage="File system 정보가 없습니다."
            />
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

interface FileSystemOverviewProps {
  items: FileSystemItemViewModel[]
  onSelectItem: (id: string) => void
}

/**
 * File system 카테고리 화면 (Figma 10:45214) — 탭 [개요·모니터링](FR-009).
 * 모니터링 콘텐츠는 Figma 미정의(CPU만 정의) — 빈 상태(analyze U1 노트).
 */
export default function FileSystemOverview({ items, onSelectItem }: FileSystemOverviewProps) {
  return (
    <Tabs
      labels={['개요', '모니터링']}
      components={[
        <OverviewTab key="overview" items={items} onSelectItem={onSelectItem} />,
        <EmptyTabContent key="monitoring" />,
      ]}
    />
  )
}
