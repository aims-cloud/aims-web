import { useMemo } from 'react'
import { Button, type ColDef, type TableRow } from '@innogrid/ui'
import { HISTORY_COLUMN_LABELS } from '../model/detailTabs'
import { DISABLED_TITLE_UNDEFINED, EMPTY_HISTORY_MESSAGE, textOrDash } from '../model/openstackFlavorPresentation'
import type { OsFlavorHistory } from '../types/openstackFlavor'
import OpenstackFlavorTabTable from './OpenstackFlavorTabTable'
import OpenstackFlavorTabToolbar from './OpenstackFlavorTabToolbar'
import { useTabTableState } from './tabs/useTabTableState'

const pickUser = (row: OsFlavorHistory) => row.user
const [USER, CLIENT_IP, OPERATION, CONTENT, RESULT, DESCRIPTION, CREATED_AT, COMPLETED_AT, DETAIL] = HISTORY_COLUMN_LABELS

/**
 * 행위 이력 탭 (Figma 609:13591 / 609:14960 — 검색 + 새로고침, 9컬럼, 마지막 "상세보기" 셀 버튼,
 * specs/029 US3·FR-040~043, research R-04).
 * 데이터는 이 단계에서 항상 0건이다(사용자 요구: 실제 기록처럼 생성하지 않음). 빈 결과 문구는
 * 검색어 유무와 무관하게 "행위 이력이 없습니다."다. 컬럼 정의는 API 연동 시 데이터만 연결한다.
 */
export default function FlavorHistoryTab({ histories }: { histories: readonly OsFlavorHistory[] }) {
  const state = useTabTableState(histories, pickUser)

  const columns = useMemo<ColDef<OsFlavorHistory>[]>(
    () => [
      { id: 'user', header: USER, accessorKey: 'user' },
      { id: 'clientIp', header: CLIENT_IP, accessorKey: 'clientIp' },
      { id: 'operation', header: OPERATION, accessorKey: 'operation' },
      { id: 'content', header: CONTENT, accessorKey: 'content' },
      { id: 'result', header: RESULT, accessorKey: 'result' },
      { id: 'description', header: DESCRIPTION, accessorFn: (row: OsFlavorHistory) => textOrDash(row.description) },
      { id: 'createdAt', header: CREATED_AT, accessorKey: 'createdAt' },
      { id: 'completedAt', header: COMPLETED_AT, accessorFn: (row: OsFlavorHistory) => textOrDash(row.completedAt) },
      {
        id: 'detail',
        header: DETAIL,
        enableSorting: false,
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<OsFlavorHistory> }) => (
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
      <OpenstackFlavorTabToolbar onSearch={state.onSearch} onRefresh={state.onRefresh} />
      <OpenstackFlavorTabTable
        columns={columns}
        rows={state.filtered}
        getRowId={(row) => row.id}
        emptyMessage={EMPTY_HISTORY_MESSAGE}
        pageResetKey={state.pageResetKey}
      />
    </div>
  )
}
