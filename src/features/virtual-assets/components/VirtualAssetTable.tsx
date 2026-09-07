import { useEffect, useMemo, useState } from 'react'
import {
  ExpandCellButton,
  Table,
  useTablePagination,
  useTableSort,
  type ColDef,
  type PaginationState,
  type TableRow,
} from '@innogrid/ui'
import { VIRTUAL_ASSET_COLUMNS } from '../model/virtualAssetColumns'
import type { VirtualizationAsset } from '../types/virtualAsset'
import VirtualServerSubTable from './VirtualServerSubTable'

interface VirtualAssetTableProps {
  /** 분류·검색이 적용된 상위 목록(filterVirtualAssets 결과, 참조 고정 필수) */
  assets: VirtualizationAsset[]
  /** 조건이 하나라도 적용되었는지 — empty 문구 분기(FR-013) */
  filterApplied: boolean
  /** 분류·검색 대상·검색어 변경 시 증가 → 1페이지 + 펼침 닫힘(FR-012) */
  pageResetKey: number
}

/**
 * 가상화 자산 상위 테이블 (Figma 13:165808 — specs/021 US1/US3/US4).
 * 첫 컬럼은 ExpandCellButton 확장 전용 컬럼 — 자식 없는 행은 자동 미표시(FR-014),
 * 클릭은 stopPropagation이라 행 이벤트와 충돌하지 않는다(FR-016).
 * 단일 펼침(FR-015)은 customState.expanded로 확장을 완전 제어한다 — 설치 Table에
 * expanded 제어 prop이 없고 row 참조 저장은 stale이라 동작하지 않는다(020 검증).
 */
export default function VirtualAssetTable({ assets, filterApplied, pageResetKey }: VirtualAssetTableProps) {
  const { sorting, setSorting } = useTableSort()
  const { pagination, setPagination } = useTablePagination({
    initialState: { pageIndex: 0, pageSize: 10 },
  })
  const [expandedId, setExpandedId] = useState<string | null>(null)

  // 조건 변경 시 펼침 초기화 — render 중 파생 리셋(020 패턴)
  const [prevResetKey, setPrevResetKey] = useState(pageResetKey)
  if (prevResetKey !== pageResetKey) {
    setPrevResetKey(pageResetKey)
    setExpandedId(null)
  }

  useEffect(() => {
    setPagination((prev: PaginationState) => ({ ...prev, pageIndex: 0 }))
  }, [pageResetKey, setPagination])

  // 페이지 이동 시에도 펼침을 닫는다(research D-10, spec US3-7)
  const handleSetPagination: typeof setPagination = (updater) => {
    setPagination((prev: PaginationState) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      if (next.pageIndex !== prev.pageIndex) setExpandedId(null)
      return next
    })
  }

  const columns = useMemo<ColDef<VirtualizationAsset>[]>(
    () => [
      {
        id: 'expand',
        header: '',
        size: 44,
        enableSorting: false,
        meta: { enableTooltip: false },
        cell: ({ row }: { row: TableRow<VirtualizationAsset> }) => (
          <ExpandCellButton
            row={row}
            // 내부 toggleExpanded는 controlled expanded에 덮여 무효 — 여기서만 전환한다
            onClick={(clicked: TableRow<VirtualizationAsset>) =>
              setExpandedId((prev) => (prev === clicked.id ? null : clicked.id))
            }
          />
        ),
      },
      ...VIRTUAL_ASSET_COLUMNS,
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
      setPagination={handleSetPagination}
      useExpand
      customState={{ expanded: expandedId === null ? {} : { [expandedId]: true } }}
      getRowCanExpand={(row) => row.original.virtualServers.length > 0}
      renderSubComponent={(row) => <VirtualServerSubTable servers={row.original.virtualServers} />}
      emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '등록된 가상화 자산이 없습니다.'}
    />
  )
}
