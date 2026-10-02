import { useMemo } from 'react'
import type { ColDef, TableRow } from '@innogrid/ui'
import { gb, percent } from '../../model/openstackServerPresentation'
import type { OsServerPartition } from '../../types/openstackServer'
import OpenstackServerTabTable from '../OpenstackServerTabTable'
import OpenstackServerTabToolbar from '../OpenstackServerTabToolbar'
import { useTabTableState } from './useTabTableState'

const pickMountPoint = (row: OsServerPartition) => row.mountPoint

/** 파티션 탭 (Figma 608:185518 — 검색 + 새로고침, 7컬럼, 데이터 행 미정의 → fixture [제안], specs/028 US5-1). */
export default function PartitionTab({ partitions }: { partitions: readonly OsServerPartition[] }) {
  const state = useTabTableState(partitions, pickMountPoint)

  const columns = useMemo<ColDef<OsServerPartition>[]>(
    () => [
      { id: 'mountPoint', header: '마운트 포인트', accessorKey: 'mountPoint' },
      { id: 'device', header: '디바이스', accessorKey: 'device' },
      { id: 'fileSystem', header: '파일시스템', accessorKey: 'fileSystem' },
      { id: 'totalGb', header: '전체', accessorKey: 'totalGb', cell: ({ row }: { row: TableRow<OsServerPartition> }) => gb(row.original.totalGb) },
      { id: 'usedGb', header: '사용량', accessorKey: 'usedGb', cell: ({ row }: { row: TableRow<OsServerPartition> }) => gb(row.original.usedGb) },
      { id: 'availableGb', header: '사용가능', accessorKey: 'availableGb', cell: ({ row }: { row: TableRow<OsServerPartition> }) => gb(row.original.availableGb) },
      { id: 'usagePercent', header: '사용률', accessorKey: 'usagePercent', cell: ({ row }: { row: TableRow<OsServerPartition> }) => percent(row.original.usagePercent) },
    ],
    [],
  )

  return (
    <div key={state.refreshKey} className="flex flex-col gap-4 pt-2">
      <OpenstackServerTabToolbar actions={[]} onSearch={state.onSearch} onRefresh={state.onRefresh} />
      <OpenstackServerTabTable
        columns={columns}
        rows={state.filtered}
        getRowId={(row) => row.id}
        searchApplied={state.searchApplied}
        pageResetKey={state.pageResetKey}
      />
    </div>
  )
}
