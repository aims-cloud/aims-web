import { useMemo } from 'react'
import type { ColDef } from '@innogrid/ui'
import type { OsServerActionLog } from '../../types/openstackServer'
import OpenstackServerTabTable from '../OpenstackServerTabTable'
import OpenstackServerTabToolbar from '../OpenstackServerTabToolbar'
import { useTabTableState } from './useTabTableState'

const pickRequestId = (row: OsServerActionLog) => row.requestId

/** 액션 로그 탭 (Figma 608:186793 — 검색 + 새로고침, 3컬럼, specs/028 US5-2). */
export default function ActionLogTab({ logs }: { logs: readonly OsServerActionLog[] }) {
  const state = useTabTableState(logs, pickRequestId)

  const columns = useMemo<ColDef<OsServerActionLog>[]>(
    () => [
      { id: 'requestId', header: '요청 ID', accessorKey: 'requestId' },
      { id: 'action', header: '액션', accessorKey: 'action' },
      { id: 'startedAt', header: '시작 일시', accessorKey: 'startedAt' },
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
