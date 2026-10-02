import { useMemo } from 'react'
import { Button, type ColDef, type TableRow } from '@innogrid/ui'
import { DISABLED_TITLE_UNDEFINED, textOrDash } from '../../model/openstackServerPresentation'
import type { OsServerHistory } from '../../types/openstackServer'
import OpenstackServerTabTable from '../OpenstackServerTabTable'
import OpenstackServerTabToolbar from '../OpenstackServerTabToolbar'
import { useTabTableState } from './useTabTableState'

const pickUser = (row: OsServerHistory) => row.user

/**
 * 행위 이력 탭 (Figma 608:192088 — 검색 + 새로고침, 9컬럼, 마지막 "상세보기" 셀 버튼, specs/028 US5-5).
 * 상세보기 결과 화면이 Figma에 없어 셀 버튼은 비활성(FR-042).
 */
export default function HistoryTab({ histories }: { histories: readonly OsServerHistory[] }) {
  const state = useTabTableState(histories, pickUser)

  const columns = useMemo<ColDef<OsServerHistory>[]>(
    () => [
      { id: 'user', header: '사용자', accessorKey: 'user' },
      { id: 'clientIp', header: '접속 IP', accessorKey: 'clientIp' },
      { id: 'operation', header: '작업', accessorKey: 'operation' },
      { id: 'content', header: '내용', accessorKey: 'content' },
      { id: 'result', header: '결과', accessorKey: 'result' },
      { id: 'description', header: '설명', accessorFn: (row: OsServerHistory) => textOrDash(row.description) },
      { id: 'createdAt', header: '생성 일시', accessorKey: 'createdAt' },
      { id: 'completedAt', header: '완료 일시', accessorFn: (row: OsServerHistory) => textOrDash(row.completedAt) },
      {
        id: 'detail',
        header: '상세보기',
        enableSorting: false,
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<OsServerHistory> }) => (
          <Button size="small" color="tertiary" disabled title={DISABLED_TITLE_UNDEFINED} aria-label={`${row.original.operation} 상세보기`}>
            상세보기
          </Button>
        ),
      },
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
