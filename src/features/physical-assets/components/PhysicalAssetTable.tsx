import { useEffect, useMemo, useState } from 'react'
import {
  ExpandCellButton,
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type PaginationState,
  type RowSelection,
  type TableRow,
} from '@innogrid/ui'
import { PHYSICAL_ASSET_COLUMNS } from '../model/physicalAssetColumns'
import type { PhysicalAsset } from '../types/physicalAsset'
import PhysicalAssetSubTable from './PhysicalAssetSubTable'

interface PhysicalAssetTableProps {
  /** 검색이 적용된 top-level 목록(filterAssetTree 결과) */
  assets: PhysicalAsset[]
  /** top id → 펼침 시 표시할 하위(검색 시 일치 하위만 — FR-007) */
  visibleChildrenById: Map<string, PhysicalAsset[]>
  filterApplied: boolean
  pageResetKey: number
  rowSelection: RowSelection
  setRowSelection: React.Dispatch<React.SetStateAction<RowSelection>>
}

/**
 * 물리 자산 테이블 (Figma 13:165603 — specs/020 US2/US3).
 * 첫 컬럼은 설치 ExpandCellButton 확장 전용 컬럼이다 — 자식 없는 행은 자동
 * 미표시, 클릭은 stopPropagation이라 행 선택과 충돌하지 않는다(FR-005/008).
 * 단일 펼침(FR-005)은 customState.expanded로 확장을 완전 제어해 보장한다 —
 * 설치 Table에 expanded 제어 prop이 없고, row 참조 저장 방식은 렌더마다
 * 재생성되는 row가 stale이라 동작하지 않는다(브라우저 검증으로 확인).
 */
export default function PhysicalAssetTable({
  assets,
  visibleChildrenById,
  filterApplied,
  pageResetKey,
  rowSelection,
  setRowSelection,
}: PhysicalAssetTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })
  // 한 번에 하나의 상위 행만 펼친다 — expanded를 customState로 제어(FR-005)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  // 검색 조건 변경 시 펼침 초기화 — render 중 파생 리셋(you-might-not-need-an-effect 패턴)
  const [prevResetKey, setPrevResetKey] = useState(pageResetKey)
  if (prevResetKey !== pageResetKey) {
    setPrevResetKey(pageResetKey)
    setExpandedId(null)
  }

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  const columns = useMemo<ColDef<PhysicalAsset>[]>(
    () => [
      {
        id: 'expand',
        header: '',
        size: 48,
        enableSorting: false,
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<PhysicalAsset> }) => (
          <ExpandCellButton
            row={row}
            // 내부 toggleExpanded는 controlled expanded에 덮여 무효 — 여기서만 전환한다
            onClick={(clicked: TableRow<PhysicalAsset>) =>
              setExpandedId((prev) => (prev === clicked.id ? null : clicked.id))
            }
          />
        ),
      },
      ...PHYSICAL_ASSET_COLUMNS,
    ],
    [],
  )

  return (
    <Table
      columns={columns}
      data={assets}
      totalCount={assets.length}
      getRowId={(row) => row.id}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={setPagination}
      rowSelection={rowSelection}
      setRowSelection={setRowSelection}
      useExpand
      customState={{ expanded: expandedId === null ? {} : { [expandedId]: true } }}
      getRowCanExpand={(row) => (visibleChildrenById.get(row.original.id) ?? []).length > 0}
      renderSubComponent={(row) => (
        <PhysicalAssetSubTable assets={visibleChildrenById.get(row.original.id) ?? []} />
      )}
      emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '등록된 물리 자산이 없습니다.'}
    />
  )
}
