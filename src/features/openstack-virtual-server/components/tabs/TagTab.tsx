import { useMemo } from 'react'
import type { ColDef } from '@innogrid/ui'
import { DISABLED_TITLE_UNDEFINED, textOrDash } from '../../model/openstackServerPresentation'
import type { OsServerTag } from '../../types/openstackServer'
import OpenstackServerTabTable from '../OpenstackServerTabTable'
import OpenstackServerTabToolbar from '../OpenstackServerTabToolbar'
import { useTabTableState } from './useTabTableState'

const pickName = (row: OsServerTag) => row.name

const ACTIONS = [
  { label: '할당', title: DISABLED_TITLE_UNDEFINED },
  { label: '해제', title: DISABLED_TITLE_UNDEFINED },
] as const

/** 가상서버 태그 탭 (Figma 608:190850 — 할당·해제 + 검색 + 새로고침, 2컬럼, specs/028 US5-4). */
export default function TagTab({ tags }: { tags: readonly OsServerTag[] }) {
  const state = useTabTableState(tags, pickName)

  const columns = useMemo<ColDef<OsServerTag>[]>(
    () => [
      { id: 'name', header: '태그 이름', accessorKey: 'name' },
      { id: 'description', header: '설명', accessorFn: (row: OsServerTag) => textOrDash(row.description) },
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
