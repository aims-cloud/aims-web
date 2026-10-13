import { useMemo } from 'react'
import { Button, type ColDef, type TableRow } from '@innogrid/ui'
import { HISTORY_COLUMN_LABELS } from '../model/detailTabs'
import {
  DISABLED_TITLE_UNDEFINED,
  EMPTY_HISTORY_MESSAGE,
  EMPTY_SEARCH_MESSAGE,
  textOrDash,
} from '../model/openstackFloatingIpPresentation'
import type { OsFloatingIpHistory } from '../types/openstackFloatingIp'
import FloatingIpTabTable from './FloatingIpTabTable'
import FloatingIpTabToolbar from './FloatingIpTabToolbar'
import { useTabTableState } from './tabs/useTabTableState'

const pickUser = (row: OsFloatingIpHistory): readonly string[] => [row.user]
const [USER, CLIENT_IP, OPERATION, CONTENT, RESULT, DESCRIPTION, CREATED_AT, COMPLETED_AT, DETAIL] = HISTORY_COLUMN_LABELS

/**
 * 행위 이력 탭 (Figma 611:25903 / 611:26683 — 검색 260 + 새로고침, 9컬럼, 마지막 "상세보기" 셀 버튼,
 * specs/032 US3·FR-040~044). 하단 패널과 상세 페이지가 같은 컴포넌트를 쓴다.
 * 데이터는 선택 유동 IP를 targetId로 갖는 fixture 샘플 행(과거 기록 샘플)이다(FIP-DIFF-012) — 현재 화면에서
 * 할당·해제가 실행됐음을 뜻하는 배너·토스트는 없다. 검색 대상은 사용자 컬럼.
 * 상세보기 셀은 결과 화면이 Figma에 없어 비활성 + title(R-06). 체크박스 컬럼 없음(FIP-DIFF-006).
 */
export default function FloatingIpHistoryTab({ histories }: { histories: readonly OsFloatingIpHistory[] }) {
  const state = useTabTableState(histories, pickUser)

  const columns = useMemo<ColDef<OsFloatingIpHistory>[]>(
    () => [
      { id: 'user', header: USER, accessorKey: 'user' },
      { id: 'clientIp', header: CLIENT_IP, accessorKey: 'clientIp' },
      { id: 'operation', header: OPERATION, accessorKey: 'operation' },
      { id: 'content', header: CONTENT, accessorKey: 'content' },
      { id: 'result', header: RESULT, accessorKey: 'result' },
      { id: 'description', header: DESCRIPTION, accessorFn: (row: OsFloatingIpHistory) => textOrDash(row.description) },
      { id: 'createdAt', header: CREATED_AT, accessorKey: 'createdAt' },
      { id: 'completedAt', header: COMPLETED_AT, accessorFn: (row: OsFloatingIpHistory) => textOrDash(row.completedAt) },
      {
        id: 'detail',
        header: DETAIL,
        enableSorting: false,
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<OsFloatingIpHistory> }) => (
          <Button
            size="small"
            color="tertiary"
            disabled
            title={DISABLED_TITLE_UNDEFINED}
            aria-label={`${row.original.operation} 상세보기`}
          >
            상세보기
          </Button>
        ),
      },
    ],
    [],
  )

  return (
    <div key={state.refreshKey} className="flex flex-col gap-4 pt-2">
      <FloatingIpTabToolbar onSearch={state.onSearch} onRefresh={state.onRefresh} />
      <FloatingIpTabTable
        columns={columns}
        rows={state.filtered}
        getRowId={(row) => row.id}
        emptyMessage={state.searchApplied ? EMPTY_SEARCH_MESSAGE : EMPTY_HISTORY_MESSAGE}
        pageResetKey={state.pageResetKey}
      />
    </div>
  )
}
