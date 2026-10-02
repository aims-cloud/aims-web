import { useMemo } from 'react'
import { Badge, type ColDef, type TableRow } from '@innogrid/ui'
import {
  DISABLED_TITLE_UNDEFINED,
  gb,
  textOrDash,
  volumeStatusBadgeColor,
  yesNo,
} from '../../model/openstackServerPresentation'
import type { OsServerVolume } from '../../types/openstackServer'
import OpenstackServerTabTable from '../OpenstackServerTabTable'
import OpenstackServerTabToolbar from '../OpenstackServerTabToolbar'
import { useTabTableState } from './useTabTableState'

const pickName = (row: OsServerVolume) => row.name

const ACTIONS = [
  { label: '추가', title: DISABLED_TITLE_UNDEFINED },
  { label: '연결 해제', title: DISABLED_TITLE_UNDEFINED },
] as const

/**
 * 볼륨 탭 (Figma 608:182667 — 추가·연결 해제 + 검색 + 새로고침, 7컬럼, specs/028 US4).
 * 추가는 Figma에서 활성이지만 결과 화면이 없어 비활성(FR-042); 연결 해제는 Figma에서도 비활성.
 */
export default function VolumeTab({ volumes }: { volumes: readonly OsServerVolume[] }) {
  const state = useTabTableState(volumes, pickName)

  const columns = useMemo<ColDef<OsServerVolume>[]>(
    () => [
      { id: 'projectName', header: '프로젝트명', accessorKey: 'projectName' },
      { id: 'name', header: '볼륨명', accessorKey: 'name' },
      { id: 'description', header: '설명', accessorFn: (row: OsServerVolume) => textOrDash(row.description) },
      { id: 'sizeGb', header: '크기', accessorKey: 'sizeGb', cell: ({ row }: { row: TableRow<OsServerVolume> }) => gb(row.original.sizeGb) },
      {
        id: 'status',
        header: '상태',
        accessorKey: 'status',
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<OsServerVolume> }) => (
          <Badge color={volumeStatusBadgeColor(row.original.status)}>{row.original.status}</Badge>
        ),
      },
      { id: 'availabilityZone', header: '가용 구역', accessorKey: 'availabilityZone' },
      {
        id: 'bootable',
        header: '부팅 가능',
        accessorFn: (row: OsServerVolume) => (row.bootable ? 1 : 0),
        cell: ({ row }: { row: TableRow<OsServerVolume> }) => yesNo(row.original.bootable),
      },
    ],
    [],
  )

  return (
    <div key={state.refreshKey} className="flex flex-col gap-4 pt-2">
      <OpenstackServerTabToolbar actions={ACTIONS} onSearch={state.onSearch} onRefresh={state.onRefresh} />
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
