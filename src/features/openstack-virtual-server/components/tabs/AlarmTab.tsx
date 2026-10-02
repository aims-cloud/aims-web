import { useMemo } from 'react'
import {
  CellCheckbox,
  HeaderCheckbox,
  useTableSelection,
  type ColDef,
  type HeaderCheckboxProps,
  type TableRow,
} from '@innogrid/ui'
import { DISABLED_TITLE_UNDEFINED, yesNo } from '../../model/openstackServerPresentation'
import type { OsServerAlarmPolicy } from '../../types/openstackServer'
import OpenstackServerTabTable from '../OpenstackServerTabTable'
import OpenstackServerTabToolbar from '../OpenstackServerTabToolbar'
import { useTabTableState } from './useTabTableState'

const pickPolicyName = (row: OsServerAlarmPolicy) => row.policyName

const ACTIONS = [
  { label: '생성', title: DISABLED_TITLE_UNDEFINED },
  { label: '편집', title: DISABLED_TITLE_UNDEFINED },
  { label: '삭제', title: DISABLED_TITLE_UNDEFINED },
] as const

/**
 * 알람 탭 (Figma 608:189601 — 생성·편집·삭제 + 검색 + 새로고침, 헤더 체크박스 + 9컬럼, specs/028 US5-3).
 * 체크박스 선택은 가능하지만 어떤 동작과도 연결되지 않는다(FR-043, research R-07).
 */
export default function AlarmTab({ policies }: { policies: readonly OsServerAlarmPolicy[] }) {
  const state = useTabTableState(policies, pickPolicyName)
  const { rowSelection, setRowSelection } = useTableSelection()

  const columns = useMemo<ColDef<OsServerAlarmPolicy>[]>(
    () => [
      {
        id: 'select',
        enableSorting: false,
        meta: { enableTooltip: false },
        header: ({ table }: HeaderCheckboxProps<OsServerAlarmPolicy>) => <HeaderCheckbox table={table} />,
        cell: ({ row }: { row: TableRow<OsServerAlarmPolicy> }) => <CellCheckbox row={row} />,
      },
      { id: 'policyName', header: '정책명', accessorKey: 'policyName' },
      { id: 'role', header: '역할', accessorKey: 'role' },
      { id: 'deploymentZone', header: '배포영역', accessorKey: 'deploymentZone' },
      { id: 'targetResourceType', header: '대상 자원 유형', accessorKey: 'targetResourceType' },
      { id: 'criterion', header: '기준', accessorKey: 'criterion' },
      { id: 'level', header: '알람 레벨', accessorKey: 'level' },
      {
        id: 'notify',
        header: '알림 발송',
        accessorFn: (row: OsServerAlarmPolicy) => (row.notify ? 1 : 0),
        cell: ({ row }: { row: TableRow<OsServerAlarmPolicy> }) => yesNo(row.original.notify),
      },
      { id: 'createdBy', header: '생성자', accessorKey: 'createdBy' },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt' },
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
        useMultiSelect
        rowSelection={rowSelection}
        setRowSelection={setRowSelection}
      />
    </div>
  )
}
