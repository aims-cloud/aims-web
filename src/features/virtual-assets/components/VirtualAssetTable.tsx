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
  /** 분류·검색이 적용된 호스트 목록(filterVirtualHosts 결과, 참조 고정 필수) */
  hosts: VirtualizationAsset[]
  /** 조건이 하나라도 적용되었는지 — empty 문구 분기(FR-013) */
  filterApplied: boolean
  /** 분류·검색 대상·검색어 변경 시 증가 → 1페이지 + 펼침 닫힘(FR-012) */
  pageResetKey: number
  /** VIRTUAL-ASSET-API-UI-DIFF-015: 호스트 목록 조회 상태 — 오류 시 이전 행을 남기지 않는다 */
  isLoading?: boolean
  isError?: boolean
  errorMessage?: string
}

/**
 * 가상화 자산 상위 테이블 (Figma 13:165808 — specs/021 US1/US3/US4).
 * 첫 컬럼은 ExpandCellButton 확장 전용 컬럼. 클릭은 stopPropagation이라 행 이벤트와 충돌하지 않는다(FR-016).
 * 단일 펼침(FR-015)은 customState.expanded로 확장을 완전 제어한다 — 설치 Table에 expanded 제어 prop이 없다(020 검증).
 *
 * VIRTUAL-ASSET-API-UI-DIFF-002: 행 키 = 서버 `hostId`.
 * VIRTUAL-ASSET-API-UI-DIFF-010: 하위 목록은 펼칠 때 별도 조회라 사전에 알 수 없고 vmCount=0도 정상 조회(200 + 빈 배열)되므로
 *   모든 호스트 행을 확장 가능하게 한다.
 * VIRTUAL-ASSET-API-UI-DIFF-012: 정렬·페이지는 클라이언트(서버 파라미터 없음) — 필터된 전체 결과 위에 적용.
 */
export default function VirtualAssetTable({
  hosts,
  filterApplied,
  pageResetKey,
  isLoading = false,
  isError = false,
  errorMessage,
}: VirtualAssetTableProps) {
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

  const data = isError ? [] : hosts

  return (
    <Table
      columns={columns}
      data={data}
      totalCount={data.length}
      getRowId={(row) => row.hostId}
      sorting={sorting}
      setSorting={setSorting}
      useClientPagination
      pagination={pagination}
      setPagination={handleSetPagination}
      useExpand
      customState={{ expanded: expandedId === null ? {} : { [expandedId]: true } }}
      getRowCanExpand={() => true}
      // VIRTUAL-ASSET-API-UI-DIFF-008: 펼친 호스트의 hostId로만 조회. key로 재마운트해 호스트 전환 시 이전 VM이 보이지 않는다
      renderSubComponent={(row) => <VirtualServerSubTable key={row.original.hostId} hostId={row.original.hostId} />}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      emptyMessage={filterApplied ? '검색 결과가 없습니다.' : '등록된 가상화 자산이 없습니다.'}
    />
  )
}
